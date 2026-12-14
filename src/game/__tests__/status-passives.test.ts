import { describe, expect, it } from 'vitest';
import { ELEMENT_DEFINITIONS } from '../config';
import {
  ELECTRIFY_CHAIN_RADIUS,
  MAX_ELECTRIFY_CHAIN_TARGETS,
  activatePassivesForSkill,
  applyOnHitPassiveEffects,
  resolveSkillPassiveTriggers,
  selectElectrifyChainTargets,
} from '../passives';
import { STATUS_EFFECT_SPECS, StatusContainer } from '../status';

describe('Fase 2 — Status centralizados e Passivas ativadas temporárias', () => {
  it('aplica, acumula respeitando teto, renova e expira efeitos no StatusContainer', () => {
    const status = new StatusContainer();
    const burnSpec = STATUS_EFFECT_SPECS.burn;

    // Acumula Queimadura além do limite — deve travar em maxStacks (5)
    for (let i = 0; i < 8; i++) {
      status.apply('burn', 1000 + i * 100);
    }
    expect(status.getStacks('burn', 1800)).toBe(burnSpec.maxStacks);

    // Gera ticks de DoT no intervalo esperado
    const ticks = status.update(1000 + burnSpec.tickIntervalMs * 2);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    expect(ticks[0].id).toBe('burn');
    expect(ticks[0].stacks).toBe(burnSpec.maxStacks);

    // Expira após defaultDurationMs desde a última renovação
    status.update(1700 + burnSpec.defaultDurationMs + 10);
    expect(status.has('burn', 1700 + burnSpec.defaultDurationMs + 10)).toBe(false);
  });

  it('respeita resistências e imunidades de chefes e inimigos especiais', () => {
    const bossStatus = new StatusContainer();

    // Chefes são imunes a freeze, confusion e stun
    expect(bossStatus.apply('freeze', 0, { resistance: { isBoss: true } })).toBeNull();
    expect(bossStatus.apply('confusion', 0, { resistance: { isBoss: true } })).toBeNull();
    expect(bossStatus.apply('stun', 0, { resistance: { isBoss: true } })).toBeNull();

    // Chefes ainda aceitam burn e slow, porém com duração reduzida
    const bossSlow = bossStatus.apply('slow', 0, { resistance: { isBoss: true } });
    expect(bossSlow).not.toBeNull();
    expect(bossSlow!.expiresAtMs).toBeLessThan(STATUS_EFFECT_SPECS.slow.defaultDurationMs);

    // Imunidade explícita funciona para qualquer alvo
    const immuneStatus = new StatusContainer();
    expect(immuneStatus.apply('burn', 0, { resistance: { immuneTo: ['burn'] } })).toBeNull();
  });

  it('ativa passivas temporárias apenas ao usar habilidade compatível e expira após a duração', () => {
    const playerStatus = new StatusContainer();

    // Água -> Regeneração temporária
    activatePassivesForSkill('ninjutsu_water_wave', playerStatus, ['agua'], 1000);
    expect(playerStatus.has('regen', 1500)).toBe(true);
    const regenTicks = playerStatus.update(2050);
    expect(regenTicks.some((t) => t.id === 'regen')).toBe(true);

    // Terra -> Defesa temporária
    activatePassivesForSkill('ninjutsu_earth_spikes', playerStatus, ['terra'], 1000);
    expect(playerStatus.getIncomingDamageMultiplier(1500)).toBeLessThan(1);

    // Vento -> Mobilidade temporária (velocidade e esquiva)
    activatePassivesForSkill('ninjutsu_wind_blade', playerStatus, ['vento'], 1000);
    expect(playerStatus.getMoveSpeedMultiplier(1500)).toBeGreaterThan(1);
    expect(playerStatus.getDodgeCooldownMultiplier(1500)).toBeLessThan(1);

    // Taijutsu (escola) -> Resistência física temporária
    activatePassivesForSkill('taijutsu_kick', playerStatus, [], 1000);
    expect(playerStatus.has('taijutsu_guard', 1500)).toBe(true);

    // Tudo expira quando o tempo passa
    playerStatus.update(10000);
    expect(playerStatus.getAllActive(10000)).toHaveLength(0);
    expect(playerStatus.getIncomingDamageMultiplier(10000)).toBe(1);
    expect(playerStatus.getMoveSpeedMultiplier(10000)).toBe(1);
  });

  it('dispara simultaneamente as passivas dos elementos de origem em fusões (incluindo Gelo sem virar 6º elemento)', () => {
    // Apenas os 5 elementos básicos existem no jogo
    expect(ELEMENT_DEFINITIONS.map((e) => e.id)).toEqual(['fogo', 'agua', 'terra', 'raio', 'vento']);

    // Gelo (Água + Vento): dispara Água (regen) + Vento (wind_mobility) + ice_chill (slow/freeze)
    const playerStatus = new StatusContainer();
    const iceTriggers = activatePassivesForSkill(
      'fusion_ice',
      playerStatus,
      ['agua', 'vento'],
      500
    );
    expect(iceTriggers.triggeredElements).toEqual(['agua', 'vento']);
    expect(playerStatus.has('regen', 600)).toBe(true);
    expect(playerStatus.has('wind_mobility', 600)).toBe(true);
    expect(iceTriggers.onHitEffects).toContain('ice_chill');

    // Aplica Gelo em inimigo comum (lentidão + congelamento com rng favorável)
    const enemyStatus = new StatusContainer();
    const iceRes = applyOnHitPassiveEffects(
      iceTriggers.onHitEffects,
      enemyStatus,
      600,
      { isBoss: false },
      () => 0.1
    );
    expect(enemyStatus.has('slow', 700)).toBe(true);
    expect(iceRes.froze).toBe(true);
    expect(enemyStatus.isImmobilized(700)).toBe(true);

    // Lava (Fogo + Terra): dispara Fogo (burn) + Terra (earth_defense) simultaneamente
    const lavaTriggers = resolveSkillPassiveTriggers('fusion_lava', ['fogo', 'terra']);
    expect(lavaTriggers.triggeredElements).toEqual(['fogo', 'terra']);
    expect(lavaTriggers.playerBuffs).toContain('earth_defense');
    expect(lavaTriggers.onHitEffects).toContain('burn');
  });

  it('limita propagação de Eletrificação (Raio) e aplica Confusão temporária por Genjutsu apenas em inimigos comuns', () => {
    const candidates = [
      { id: 1, x: 0, y: 0 },
      { id: 2, x: 40, y: 0 },
      { id: 3, x: 70, y: 0 },
      { id: 4, x: 95, y: 0 },
      { id: 5, x: ELECTRIFY_CHAIN_RADIUS + 40, y: 0 },
    ];
    const chained = selectElectrifyChainTargets(0, 0, 1, candidates);
    expect(chained).toHaveLength(MAX_ELECTRIFY_CHAIN_TARGETS);
    expect(chained.map((c) => c.id)).toEqual([2, 3]);

    // Genjutsu ativa Confusão em inimigo comum, mas não em chefe
    const genjutsuTriggers = resolveSkillPassiveTriggers('genjutsu_aura', []);
    expect(genjutsuTriggers.onHitEffects).toContain('confusion');

    const commonEnemy = new StatusContainer();
    const resCommon = applyOnHitPassiveEffects(genjutsuTriggers.onHitEffects, commonEnemy, 100, {
      isBoss: false,
    });
    expect(resCommon.confused).toBe(true);
    expect(commonEnemy.isConfused(200)).toBe(true);

    const bossEnemy = new StatusContainer();
    const resBoss = applyOnHitPassiveEffects(genjutsuTriggers.onHitEffects, bossEnemy, 100, {
      isBoss: true,
    });
    expect(resBoss.confused).toBe(false);
    expect(bossEnemy.isConfused(200)).toBe(false);
  });

  it('Fusão Lava aplica Queimadura tanto no impacto inicial quanto na zona persistente e Pilares de Selo processam status com segurança', () => {
    const playerStatus = new StatusContainer();
    const lavaTriggers = activatePassivesForSkill('fusion_lava', playerStatus, ['fogo', 'terra'], 1000);
    expect(playerStatus.has('earth_defense', 1100)).toBe(true);
    expect(lavaTriggers.onHitEffects).toContain('burn');

    const enemyStatus = new StatusContainer();
    // 1) Impacto inicial da Fusão Lava
    applyOnHitPassiveEffects(lavaTriggers.onHitEffects, enemyStatus, 1000, { isBoss: false });
    expect(enemyStatus.get('burn', 1050)?.stacks).toBe(1);

    // 2) Tick da zona persistente de Lava (550ms depois) acumula Queimadura e gera DoT
    applyOnHitPassiveEffects(lavaTriggers.onHitEffects, enemyStatus, 1550, { isBoss: false });
    expect(enemyStatus.get('burn', 1600)?.stacks).toBe(2);
    const ticks = enemyStatus.update(1700);
    expect(ticks.some((t) => t.id === 'burn' && t.amount > 0)).toBe(true);

    // 3) Pilar de Selo com StatusContainer inicializado processa update() sem erro
    const pillarStatus = new StatusContainer();
    expect(pillarStatus.update(1700)).toEqual([]);
    pillarStatus.apply('burn', 1700, { resistance: { isBoss: false } });
    expect(pillarStatus.has('burn', 1750)).toBe(true);
  });
});
