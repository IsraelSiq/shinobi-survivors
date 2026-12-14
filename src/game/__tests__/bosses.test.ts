import { describe, expect, it } from 'vitest';
import {
  BOSS_SPECIAL_ATTACKS,
  BossStateMachine,
  isPointInBeam,
  isPointInCircle,
  isPointInCone,
  isPointInCrossBeams,
  isPointInRing,
  pickNextBossAttack,
} from '../bosses';

const baseCtx = {
  bossX: 500,
  bossY: 500,
  playerX: 650,
  playerY: 500,
  baseDamage: 40,
  difficultyTier: 3,
  worldSize: 3200,
  rng: () => 0,
};

describe('BossStateMachine — ciclo em 4 etapas e vulnerabilidade', () => {
  it('transita por Preparação -> Telegraph -> Execução -> Recuperação -> Idle', () => {
    const machine = new BossStateMachine('oni_boss', 1000);
    expect(machine.getPhase()).toBe('idle');
    expect(machine.isVulnerable(500)).toBe(false);
    expect(machine.getIncomingDamageMultiplier(500)).toBe(1);

    // 1. Preparação
    const evPrep = machine.update(1000, baseCtx);
    expect(evPrep.map((e) => e.type)).toEqual(['prepare_started']);
    expect(machine.getPhase()).toBe('prepare');
    const spec = machine.getCurrentAttack()!;
    expect(spec.bossId).toBe('oni_boss');
    expect(machine.isVulnerable(1050)).toBe(false);
    expect(machine.getMoveSpeedMultiplier(1050)).toBeLessThan(1);

    // 2. Telegraph
    const tTelegraph = 1000 + spec.prepareMs;
    const evTel = machine.update(tTelegraph, baseCtx);
    expect(evTel.map((e) => e.type)).toEqual(['telegraph_started']);
    expect(machine.getPhase()).toBe('telegraph');
    expect(machine.getCurrentAim()).not.toBeNull();
    expect(machine.getMoveSpeedMultiplier(tTelegraph + 10)).toBe(0);
    expect(machine.isVulnerable(tTelegraph + 10)).toBe(false);

    // 3. Execução
    const tExec = tTelegraph + spec.telegraphMs;
    const evExec = machine.update(tExec, baseCtx);
    expect(evExec.map((e) => e.type)).toEqual(['execute_triggered']);
    expect(machine.getPhase()).toBe('execute');
    expect(machine.isVulnerable(tExec + 10)).toBe(false);

    // 4. Recuperação (janela de vulnerabilidade)
    const tRec = tExec + spec.executeMs;
    const evRec = machine.update(tRec, baseCtx);
    expect(evRec.map((e) => e.type)).toEqual(['recovery_started']);
    expect(machine.getPhase()).toBe('recover');
    expect(machine.isVulnerable(tRec + 50)).toBe(true);
    expect(machine.getIncomingDamageMultiplier(tRec + 50)).toBe(spec.vulnerabilityMultiplier);
    expect(spec.vulnerabilityMultiplier).toBeGreaterThanOrEqual(1.3);

    // 5. Fim do ciclo -> Idle
    const tDone = tRec + spec.recoveryMs;
    const evDone = machine.update(tDone, baseCtx);
    expect(evDone.map((e) => e.type)).toEqual(['cycle_finished']);
    expect(machine.getPhase()).toBe('idle');
    expect(machine.isVulnerable(tDone)).toBe(false);
    expect(machine.getIncomingDamageMultiplier(tDone)).toBe(1);
  });

  it('preserva identidades distintas para Oni Samurai e Mestre do Genjutsu', () => {
    const oniPatterns = new Set(BOSS_SPECIAL_ATTACKS.oni_boss.map((a) => a.pattern));
    expect(oniPatterns).toEqual(
      new Set(['dash_corridor', 'circle_slam', 'cone_fan', 'ring_shockwave'])
    );

    const genjutsuPatterns = new Set(BOSS_SPECIAL_ATTACKS.rogue_cloak.map((a) => a.pattern));
    expect(genjutsuPatterns).toEqual(
      new Set(['radial_barrage', 'multi_zone', 'blink_burst', 'cross_beams'])
    );

    for (const bossId of ['oni_boss', 'rogue_cloak'] as const) {
      for (const spec of BOSS_SPECIAL_ATTACKS[bossId]) {
        expect(spec.prepareMs).toBeGreaterThan(0);
        expect(spec.telegraphMs).toBeGreaterThanOrEqual(600);
        expect(spec.executeMs).toBeGreaterThan(0);
        expect(spec.recoveryMs).toBeGreaterThanOrEqual(900);
        expect(spec.vulnerabilityMultiplier).toBeGreaterThan(1);
      }
      const first = BOSS_SPECIAL_ATTACKS[bossId][0];
      const second = pickNextBossAttack(bossId, first.id, () => 0);
      expect(second.id).not.toBe(first.id);
    }
  });

  it('valida geometria exata de dano (círculo, anel, cone, feixe e cruz)', () => {
    // Círculo
    expect(isPointInCircle(100, 0, 0, 0, 100, 0)).toBe(true);
    expect(isPointInCircle(120, 0, 0, 0, 100, 0)).toBe(false);

    // Anel (seguro no centro, acerta no anel, erra fora)
    expect(isPointInRing(20, 0, 0, 0, 100, 240, 10)).toBe(false);
    expect(isPointInRing(150, 0, 0, 0, 100, 240, 10)).toBe(true);
    expect(isPointInRing(280, 0, 0, 0, 100, 240, 10)).toBe(false);

    // Cone voltado para +X (ângulo 0, meio-ângulo 0.6 rad, alcance 250)
    expect(isPointInCone(180, 0, 0, 0, 0, 0.6, 250, 0)).toBe(true);
    expect(isPointInCone(180, 50, 0, 0, 0, 0.6, 250, 0)).toBe(true);
    expect(isPointInCone(-120, 0, 0, 0, 0, 0.6, 250, 0)).toBe(false);
    expect(isPointInCone(300, 0, 0, 0, 0, 0.6, 250, 0)).toBe(false);

    // Feixe e Cruz (Espelho Carmesim)
    expect(isPointInBeam(200, 10, 0, 0, 0, 400, 13, 0)).toBe(true);
    expect(isPointInBeam(200, 40, 0, 0, 0, 400, 13, 0)).toBe(false);
    expect(isPointInCrossBeams(0, 250, 0, 0, 0, 400, 13, 4, 0)).toBe(true);
    expect(isPointInCrossBeams(180, 180, 0, 0, 0, 400, 13, 4, 0)).toBe(false);
    expect(isPointInCrossBeams(180, 180, 0, 0, Math.PI / 4, 400, 13, 4, 0)).toBe(true);
  });
});
