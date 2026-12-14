import { describe, expect, it } from 'vitest';
import { MAX_CARD_LEVEL, getDualFusionName } from '../config';
import { loadSaveData, recordRunResult } from '../storage';
import {
  addXp,
  applyUpgrade,
  chooseElement,
  countActiveJutsus,
  createInitialPlayerStats,
  createInitialSkillLevels,
  discoverNextElement,
  getMaxJutsuSlots,
  getPendingElementChoices,
  getRankForLevel,
  rollUpgradeOptions,
  xpForLevel,
} from '../upgrades';
import { createSeededRng } from '../events';

describe('upgrades & progression', () => {
  it('increases XP requirements smoothly per level', () => {
    expect(xpForLevel(1)).toBeGreaterThan(0);
    expect(xpForLevel(2)).toBeGreaterThan(xpForLevel(1));
    expect(xpForLevel(5)).toBeGreaterThan(xpForLevel(2));
  });

  it('levels up and carries overflow XP, including multi-level boss orbs', () => {
    const stats = createInitialPlayerStats();
    const threshold = stats.xpToNext;
    expect(addXp(stats, threshold - 5)).toBe(0);
    expect(stats.level).toBe(1);

    expect(addXp(stats, 12)).toBe(1);
    expect(stats.level).toBe(2);
    expect(stats.xp).toBe(7);

    // Boss orb (140 XP) at level 1 should grant multiple levels immediately
    const fresh = createInitialPlayerStats();
    const gained = addXp(fresh, 140);
    expect(gained).toBeGreaterThanOrEqual(2);
    expect(fresh.level).toBe(1 + gained);
    expect(fresh.xp).toBeLessThan(fresh.xpToNext);
  });

  it('maps levels to the full shinobi rank ladder and element choice milestones', () => {
    expect(getRankForLevel(1)).toBe('aprendiz');
    expect(getRankForLevel(7)).toBe('aprendiz');
    expect(getRankForLevel(8)).toBe('genin');
    expect(getRankForLevel(15)).toBe('chunin');
    expect(getRankForLevel(25)).toBe('jounin');
    expect(getRankForLevel(45)).toBe('anbu');
    expect(getRankForLevel(60)).toBe('anbu');
    expect(getRankForLevel(79)).toBe('anbu');
    expect(getRankForLevel(80)).toBe('kage');

    expect(getMaxJutsuSlots('aprendiz')).toBe(1);
    expect(getMaxJutsuSlots('genin')).toBe(2);
    expect(getMaxJutsuSlots('chunin')).toBe(4);
    expect(getMaxJutsuSlots('jounin')).toBe(5);
    expect(getMaxJutsuSlots('anbu')).toBe(6);
    expect(getMaxJutsuSlots('kage')).toBe(7);

    const stats = createInitialPlayerStats();
    stats.level = 8;
    stats.rank = 'genin';
    expect(getPendingElementChoices(stats)).toBe(1);

    stats.level = 25;
    stats.rank = 'jounin';
    expect(getPendingElementChoices(stats)).toBe(2);

    stats.level = 79;
    stats.rank = 'anbu';
    expect(getPendingElementChoices(stats)).toBe(2);

    stats.level = 80;
    stats.rank = 'kage';
    expect(getPendingElementChoices(stats)).toBe(3);
  });

  it('enforces jutsu slot limits per rank and caps skills at level 10', () => {
    const skills = createInitialSkillLevels();
    const stats = createInitialPlayerStats(); // aprendiz -> 1 jutsu slot

    // Pick first jutsu (fills the 1 aprendiz slot)
    applyUpgrade(skills, stats, 'taijutsu_kick');
    expect(countActiveJutsus(skills)).toBe(1);

    // Attempting to learn a second jutsu while aprendiz is blocked
    applyUpgrade(skills, stats, 'genjutsu_aura');
    expect(skills.genjutsu_aura).toBe(0);

    // Roll options must never offer locked level-0 jutsus when slots are full
    const options = rollUpgradeOptions(skills, stats, 10, () => 0);
    expect(options.some((o) => o.id === 'genjutsu_aura')).toBe(false);
    expect(options.some((o) => o.id === 'ninjutsu_clone')).toBe(false);
    expect(options.some((o) => o.id === 'taijutsu_kick')).toBe(true);

    // Promoting to Genin opens a 2nd jutsu slot
    stats.level = 8;
    stats.rank = 'genin';
    const geninOptions = rollUpgradeOptions(skills, stats, 10, () => 0);
    expect(geninOptions.some((o) => o.id === 'genjutsu_aura')).toBe(true);

    // Maxed skill at level 10 is excluded from future rolls
    skills.kunai = MAX_CARD_LEVEL;
    const afterMax = rollUpgradeOptions(skills, stats, 10, () => 0);
    expect(afterMax.some((o) => o.id === 'kunai')).toBe(false);
  });

  it('unlocks elemental signature jutsus, automatic seeded discovery, and blocks 3rd element before Kage Lv.80', () => {
    const skills = createInitialSkillLevels();
    const stats = createInitialPlayerStats();
    stats.level = 8;
    stats.rank = 'genin';

    // Fireball not available before discovering Fogo
    expect(rollUpgradeOptions(skills, stats, 20, () => 0).some((o) => o.id === 'ninjutsu_fireball')).toBe(false);

    // Deterministic seeded discovery at Genin (Lv.8) -> 1st element
    const rngA = createSeededRng(42);
    const first = discoverNextElement(skills, stats, rngA);
    expect(first).not.toBeNull();
    expect(stats.elements).toHaveLength(1);
    expect(discoverNextElement(skills, stats, rngA)).toBeNull(); // no extra before Jounin

    // Jounin (Lv.25) -> 2nd element
    stats.level = 25;
    stats.rank = 'jounin';
    const second = discoverNextElement(skills, stats, rngA);
    expect(second).not.toBeNull();
    expect(second!.id).not.toBe(first!.id);
    expect(stats.elements).toHaveLength(2);

    // 3rd element strictly blocked before Kage Lv.80 (even via direct chooseElement)
    stats.level = 79;
    stats.rank = 'anbu';
    const remaining = (['fogo', 'agua', 'terra', 'raio', 'vento'] as const).find(
      (e) => !stats.elements.includes(e)
    )!;
    expect(chooseElement(skills, stats, remaining)).toBe(false);
    expect(discoverNextElement(skills, stats, rngA)).toBeNull();

    // Kage (Lv.80) -> discovers 3rd element automatically
    stats.level = 80;
    stats.rank = 'kage';
    const third = discoverNextElement(skills, stats, rngA);
    expect(third).not.toBeNull();
    expect(stats.elements).toHaveLength(3);

    // Same seed reproduces identical element order
    const skillsB = createInitialSkillLevels();
    const statsB = createInitialPlayerStats();
    const rngB = createSeededRng(42);
    statsB.level = 80;
    statsB.rank = 'kage';
    const e1 = discoverNextElement(skillsB, statsB, rngB);
    const e2 = discoverNextElement(skillsB, statsB, rngB);
    const e3 = discoverNextElement(skillsB, statsB, rngB);
    expect([e1?.id, e2?.id, e3?.id]).toEqual(stats.elements);

    // Dual fusion lookup
    expect(getDualFusionName('agua', 'vento')).toBe('Gelo');
    expect(getDualFusionName('fogo', 'terra')).toBe('Lava');
    expect(getDualFusionName('terra', 'fogo')).toBe('Lava');
  });

  it('applies passive upgrades to player stats', () => {
    const skills = createInitialSkillLevels();
    const stats = createInitialPlayerStats();
    stats.hp = 60;

    applyUpgrade(skills, stats, 'passive_vitality');
    expect(stats.maxHp).toBe(125);
    expect(stats.hp).toBe(90);

    const prevSpeed = stats.moveSpeed;
    const prevCooldown = stats.dodgeCooldownMs;
    applyUpgrade(skills, stats, 'passive_shadow_step');
    expect(stats.moveSpeed).toBeGreaterThan(prevSpeed);
    expect(stats.dodgeCooldownMs).toBeLessThan(prevCooldown);

    const prevMagnet = stats.pickupRadius;
    applyUpgrade(skills, stats, 'passive_magnet');
    expect(stats.pickupRadius).toBeGreaterThan(prevMagnet);
  });
});

describe('localStorage save data', () => {
  it('stores and updates personal best records safely', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    expect(loadSaveData(fakeStorage).totalRuns).toBe(0);

    const first = recordRunResult({ timeSec: 42.9, kills: 35, level: 4 }, fakeStorage);
    expect(first).toEqual({ bestTimeSec: 42, bestKills: 35, bestLevel: 4, totalRuns: 1 });

    const second = recordRunResult({ timeSec: 20, kills: 50, level: 3 }, fakeStorage);
    expect(second).toEqual({ bestTimeSec: 42, bestKills: 50, bestLevel: 4, totalRuns: 2 });
  });
});
