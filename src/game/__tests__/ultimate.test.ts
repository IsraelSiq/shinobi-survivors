import { describe, expect, it } from 'vitest';
import { ENEMY_ARCHETYPES, FUSION_SKILL_IDS, SKILL_BY_ID } from '../config';
import type { ElementId } from '../types';
import {
  ULTIMATE_MAX_CHARGE,
  addUltimateCharge,
  addUltimateChargeFromDamage,
  addUltimateChargeFromKill,
  getFusionSynergyMultiplier,
  getPrimaryElement,
  getUltimateDefinition,
  isDualFusionUnlocked,
} from '../ultimate';
import {
  applyUpgrade,
  chooseElement,
  countActiveJutsus,
  createInitialPlayerStats,
  createInitialSkillLevels,
  rollUpgradeOptions,
} from '../upgrades';

const ELEMENT_SIGNATURE_SKILL: Record<ElementId, keyof ReturnType<typeof createInitialSkillLevels>> = {
  fogo: 'ninjutsu_fireball',
  agua: 'ninjutsu_water_wave',
  terra: 'ninjutsu_earth_spikes',
  raio: 'ninjutsu_lightning',
  vento: 'ninjutsu_wind_blade',
};

describe('Phase 4 — Dual Fusions & Charged Ultimate', () => {
  it('defines all 10 dual fusions and enforces Jounin + elements + source lvl 5+ unlock rules', () => {
    expect(FUSION_SKILL_IDS).toHaveLength(10);

    for (const fusionId of FUSION_SKILL_IDS) {
      const def = SKILL_BY_ID[fusionId];
      expect(def.school).toBe('fusao');
      expect(def.consumesJutsuSlot).toBe(true);
      expect(def.requiredElements).toBeDefined();
      const [elA, elB] = def.requiredElements!;

      const stats = createInitialPlayerStats();
      const skills = createInitialSkillLevels();

      // Below level 25 -> locked even with elements and lvl 5 jutsus
      stats.level = 24;
      stats.rank = 'chunin';
      chooseElement(skills, stats, elA);
      chooseElement(skills, stats, elB);
      skills[ELEMENT_SIGNATURE_SKILL[elA]] = 5;
      skills[ELEMENT_SIGNATURE_SKILL[elB]] = 5;
      expect(isDualFusionUnlocked([elA, elB], skills, stats)).toBe(false);

      // Level 25 (Jounin) + both elements + lvl 5 source jutsus -> unlocked
      stats.level = 25;
      stats.rank = 'jounin';
      expect(isDualFusionUnlocked([elA, elB], skills, stats)).toBe(true);

      // Missing one source jutsu at lvl 5 -> locked
      skills[ELEMENT_SIGNATURE_SKILL[elB]] = 4;
      expect(isDualFusionUnlocked([elA, elB], skills, stats)).toBe(false);
    }
  });

  it('offers fusion card in rollUpgradeOptions only when unlocked, consumes a slot, and keeps source jutsus', () => {
    const stats = createInitialPlayerStats();
    const skills = createInitialSkillLevels();
    stats.level = 25;
    stats.rank = 'jounin';
    chooseElement(skills, stats, 'agua');
    chooseElement(skills, stats, 'terra');
    skills.ninjutsu_water_wave = 4;
    skills.ninjutsu_earth_spikes = 5;

    // Locked while water_wave is lvl 4
    const before = rollUpgradeOptions(skills, stats, 30, () => 0.5);
    expect(before.some((o) => o.id === 'fusion_wood')).toBe(false);

    // Unlocked once both are >= 5
    skills.ninjutsu_water_wave = 5;
    const after = rollUpgradeOptions(skills, stats, 30, () => 0.5);
    expect(after.some((o) => o.id === 'fusion_wood')).toBe(true);

    const slotsBefore = countActiveJutsus(skills);
    applyUpgrade(skills, stats, 'fusion_wood');
    expect(skills.fusion_wood).toBe(1);
    expect(countActiveJutsus(skills)).toBe(slotsBefore + 1);
    // Source jutsus remain equipped
    expect(skills.ninjutsu_water_wave).toBe(5);
    expect(skills.ninjutsu_earth_spikes).toBe(5);
  });

  it('computes fusion synergy bonus (+10% per source element at level 10)', () => {
    const skills = createInitialSkillLevels();
    skills.ninjutsu_fireball = 5;
    skills.ninjutsu_earth_spikes = 5;
    expect(getFusionSynergyMultiplier('fusion_lava', skills)).toBeCloseTo(1.0);

    skills.ninjutsu_fireball = 10;
    expect(getFusionSynergyMultiplier('fusion_lava', skills)).toBeCloseTo(1.1);

    skills.ninjutsu_earth_spikes = 10;
    expect(getFusionSynergyMultiplier('fusion_lava', skills)).toBeCloseTo(1.2);
  });

  it('selects primary element by highest summed skill levels and breaks ties by first chosen element', () => {
    const stats = createInitialPlayerStats();
    const skills = createInitialSkillLevels();
    expect(getPrimaryElement(skills, stats)).toBeNull();

    chooseElement(skills, stats, 'raio');
    chooseElement(skills, stats, 'vento');
    skills.ninjutsu_lightning = 5;
    skills.ninjutsu_wind_blade = 5;
    // Tie -> first selected element ('raio')
    expect(getPrimaryElement(skills, stats)).toBe('raio');

    skills.ninjutsu_wind_blade = 7;
    expect(getPrimaryElement(skills, stats)).toBe('vento');
  });

  it('resolves all 6 base Ultimates and enhances Ultimate (+50% dmg) with a max-level dual fusion', () => {
    const stats = createInitialPlayerStats();
    const skills = createInitialSkillLevels();

    // Neutral
    const neutral = getUltimateDefinition(skills, stats);
    expect(neutral.element).toBeNull();
    expect(neutral.name).toBe('Tempestade de Kunais');
    expect(neutral.damageMultiplier).toBe(1);
    expect(neutral.isFused).toBe(false);

    // Each elemental Ultimate
    const expectedNames: Record<ElementId, string> = {
      fogo: 'Inferno do Dragão Rubro',
      agua: 'Maré do Abismo',
      terra: 'Queda da Montanha',
      raio: 'Mil Trovões',
      vento: 'Lâmina do Horizonte',
    };
    for (const el of Object.keys(expectedNames) as ElementId[]) {
      const s = createInitialPlayerStats();
      const sk = createInitialSkillLevels();
      chooseElement(sk, s, el);
      const u = getUltimateDefinition(sk, s);
      expect(u.element).toBe(el);
      expect(u.name).toBe(expectedNames[el]);
      expect(u.isFused).toBe(false);
    }

    // Fused Ultimate at fusion level 10
    chooseElement(skills, stats, 'fogo');
    chooseElement(skills, stats, 'terra');
    skills.fusion_lava = 10;
    const fused = getUltimateDefinition(skills, stats);
    expect(fused.isFused).toBe(true);
    expect(fused.fusionId).toBe('fusion_lava');
    expect(fused.damageMultiplier).toBe(1.5);
  });

  it('charges Ultimate from kills (+1/+8/+25) and damage (+1 per 200) and clamps at 100', () => {
    const stats = createInitialPlayerStats();

    addUltimateChargeFromKill(stats, ENEMY_ARCHETYPES.bandit);
    expect(stats.ultimateCharge).toBe(1);

    addUltimateChargeFromKill(stats, ENEMY_ARCHETYPES.samurai);
    expect(stats.ultimateCharge).toBe(9);

    addUltimateChargeFromKill(stats, ENEMY_ARCHETYPES.oni_boss);
    expect(stats.ultimateCharge).toBe(34);

    // Damage buffer: 150 dmg -> 0 charge, 150 buffered; +100 dmg -> 1 charge, 50 buffered
    addUltimateChargeFromDamage(stats, 150);
    expect(stats.ultimateCharge).toBe(34);
    expect(stats.ultimateDamageBuffer).toBe(150);

    addUltimateChargeFromDamage(stats, 100);
    expect(stats.ultimateCharge).toBe(35);
    expect(stats.ultimateDamageBuffer).toBe(50);

    // Clamping at 100
    addUltimateCharge(stats, 999);
    expect(stats.ultimateCharge).toBe(ULTIMATE_MAX_CHARGE);
  });
});
