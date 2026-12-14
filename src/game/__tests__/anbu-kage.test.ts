import { describe, expect, it } from 'vitest';
import {
  ANBU_SKILL_IDS,
  ELEMENT_BY_ID,
  FUSION_SKILL_IDS,
  SKILL_BY_ID,
  TRIPLE_FUSION_SKILL_IDS,
} from '../config';
import {
  getAnbuFusionBonusMultiplier,
  getFusionSynergyMultiplier,
  getTripleFusionSynergyMultiplier,
  getUltimateDefinition,
  hasAnyTripleFusion,
  isTripleFusionUnlocked,
} from '../ultimate';
import {
  applyUpgrade,
  chooseElement,
  createInitialPlayerStats,
  createInitialSkillLevels,
  rollUpgradeOptions,
} from '../upgrades';

describe('Fase 5 — Patente Anbu (Nv. 45), Kage (Nv. 80) e Fusões Triplas', () => {
  it('bloqueia técnicas Anbu antes do Nv. 45 e oferece card Anbu garantido no Nv. 45+', () => {
    const stats = createInitialPlayerStats();
    const skills = createInitialSkillLevels();
    stats.level = 44;
    stats.rank = 'jounin';
    chooseElement(skills, stats, 'fogo');
    chooseElement(skills, stats, 'agua');

    const beforeAnbu = rollUpgradeOptions(skills, stats, 20, () => 0);
    expect(beforeAnbu.some((o) => ANBU_SKILL_IDS.includes(o.id as (typeof ANBU_SKILL_IDS)[number]))).toBe(false);

    stats.level = 45;
    stats.rank = 'anbu';
    const atAnbu = rollUpgradeOptions(skills, stats, 3, () => 0, { guaranteeAnbuTier: true });
    expect(ANBU_SKILL_IDS.includes(atAnbu[0].id as (typeof ANBU_SKILL_IDS)[number])).toBe(true);
  });

  it('aplica bônus Anbu de +25% nas Fusões Duplas a partir do Nv. 45', () => {
    const stats = createInitialPlayerStats();
    const skills = createInitialSkillLevels();
    stats.level = 44;
    stats.rank = 'jounin';
    expect(getAnbuFusionBonusMultiplier(stats)).toBe(1);
    expect(getFusionSynergyMultiplier('fusion_lava', skills, stats)).toBe(1);

    stats.level = 45;
    stats.rank = 'anbu';
    expect(getAnbuFusionBonusMultiplier(stats)).toBe(1.25);
    expect(getFusionSynergyMultiplier('fusion_lava', skills, stats)).toBe(1.25);

    skills.ninjutsu_fireball = 10;
    skills.ninjutsu_earth_spikes = 10;
    // (1 + 0.2) * 1.25 = 1.5
    expect(getFusionSynergyMultiplier('fusion_lava', skills, stats)).toBe(1.5);
  });

  it('valida desbloqueio das 10 Fusões Triplas no Kage (Nv. 80+, 3 elementos, Fusão Dupla Nv.5+ e 3º elemento Nv.5+)', () => {
    expect(TRIPLE_FUSION_SKILL_IDS).toHaveLength(10);

    for (const tripleId of TRIPLE_FUSION_SKILL_IDS) {
      const def = SKILL_BY_ID[tripleId];
      const req = def.requiredTripleElements!;
      expect(req).toHaveLength(3);

      const stats = createInitialPlayerStats();
      const skills = createInitialSkillLevels();
      stats.level = 79;
      stats.rank = 'anbu';
      // Antes do Nv. 80 só pode ter até 2 elementos (3º elemento é exclusivo do Kage Nv. 80)
      expect(chooseElement(skills, stats, req[0])).toBe(true);
      expect(chooseElement(skills, stats, req[1])).toBe(true);
      expect(chooseElement(skills, stats, req[2])).toBe(false);

      // Encontra uma Fusão Dupla formada por 2 dos 3 elementos
      const dualId = FUSION_SKILL_IDS.find((fid) => {
        const pair = SKILL_BY_ID[fid].requiredElements!;
        return req.includes(pair[0]) && req.includes(pair[1]);
      })!;
      const pair = SKILL_BY_ID[dualId].requiredElements!;
      const thirdEl = req.find((e) => !pair.includes(e))!;

      skills[dualId] = 5;
      skills[ELEMENT_BY_ID[thirdEl].signatureSkill] = 5;

      // Antes do Nv. 80 não libera
      expect(isTripleFusionUnlocked(req, skills, stats)).toBe(false);

      // No Nv. 80 (Kage) libera o 3º elemento, mas sem o 3º elemento no Nv. 5 ainda não libera fusão tripla
      stats.level = 80;
      stats.rank = 'kage';
      expect(chooseElement(skills, stats, req[2])).toBe(true);
      skills[ELEMENT_BY_ID[thirdEl].signatureSkill] = 4;
      expect(isTripleFusionUnlocked(req, skills, stats)).toBe(false);

      // Com Fusão Dupla Nv. 5 + 3º elemento Nv. 5 libera
      skills[ELEMENT_BY_ID[thirdEl].signatureSkill] = 5;
      expect(isTripleFusionUnlocked(req, skills, stats)).toBe(true);
    }
  });

  it('permite no máximo 1 Fusão Tripla por run e ativa Ultimate Suprema (+80%) no Nv. 10', () => {
    const stats = createInitialPlayerStats();
    const skills = createInitialSkillLevels();
    stats.level = 80;
    stats.rank = 'kage';
    chooseElement(skills, stats, 'fogo');
    chooseElement(skills, stats, 'terra');
    chooseElement(skills, stats, 'vento');
    skills.fusion_lava = 5;
    skills.ninjutsu_wind_blade = 5;

    expect(hasAnyTripleFusion(skills)).toBe(false);
    applyUpgrade(skills, stats, 'triple_dust');
    expect(skills.triple_dust).toBe(1);
    expect(hasAnyTripleFusion(skills)).toBe(true);

    // Não libera nem permite uma segunda Fusão Tripla
    expect(isTripleFusionUnlocked(['fogo', 'terra', 'vento'], skills, stats)).toBe(false);
    applyUpgrade(skills, stats, 'triple_iron_tempest');
    expect(skills.triple_iron_tempest).toBe(0);

    // No Nv. 10 da Fusão Tripla, ativa Ultimate Suprema (+80% dano, cor dourada)
    skills.triple_dust = 10;
    const ult = getUltimateDefinition(skills, stats);
    expect(ult.isFused).toBe(true);
    expect(ult.isSupreme).toBe(true);
    expect(ult.damageMultiplier).toBe(1.8);
    expect(ult.hex).toBe('#facc15');
    expect(getTripleFusionSynergyMultiplier('triple_dust', skills, stats)).toBeGreaterThanOrEqual(1.25);
  });

  it('reserva o 7º slot do Kage exclusivamente para Fusão Tripla', () => {
    const stats = createInitialPlayerStats();
    const skills = createInitialSkillLevels();
    stats.level = 80;
    stats.rank = 'kage';
    chooseElement(skills, stats, 'fogo');
    chooseElement(skills, stats, 'terra');
    chooseElement(skills, stats, 'vento');

    // Equipa 6 jutsus não-triplos
    skills.taijutsu_kick = 5;
    skills.genjutsu_aura = 5;
    skills.ninjutsu_fireball = 5;
    skills.ninjutsu_earth_spikes = 5;
    skills.ninjutsu_wind_blade = 5;
    skills.fusion_lava = 5;

    // 7º jutsu comum NÃO pode entrar no slot reservado
    applyUpgrade(skills, stats, 'ninjutsu_clone');
    expect(skills.ninjutsu_clone).toBe(0);

    // Mas a Fusão Tripla PODE entrar no 7º slot reservado e é garantida quando solicitado
    const rolled = rollUpgradeOptions(skills, stats, 3, () => 0, { guaranteeTripleFusion: true });
    expect(rolled[0].id).toBe('triple_dust');
    applyUpgrade(skills, stats, 'triple_dust');
    expect(skills.triple_dust).toBe(1);
  });

  it('garante card de Fusão Dupla no sorteio quando guaranteeDualFusion=true', () => {
    const stats = createInitialPlayerStats();
    const skills = createInitialSkillLevels();
    stats.level = 25;
    stats.rank = 'jounin';
    chooseElement(skills, stats, 'fogo');
    chooseElement(skills, stats, 'terra');
    skills.ninjutsu_fireball = 5;
    skills.ninjutsu_earth_spikes = 5;

    const rolled = rollUpgradeOptions(skills, stats, 3, () => 0, { guaranteeDualFusion: true });
    expect(rolled.some((opt) => opt.id === 'fusion_lava')).toBe(true);
  });
});
