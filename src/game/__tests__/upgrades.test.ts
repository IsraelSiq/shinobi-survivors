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
  getMaxJutsuSlots,
  getPendingElementChoices,
  getRankForLevel,
  rollUpgradeOptions,
  xpForLevel,
} from '../upgrades';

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
    expect(getRankForLevel(60)).toBe('kage');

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

    stats.level = 60;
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

  it('unlocks elemental signature jutsus, passives, and dual fusion names', () => {
    const skills = createInitialSkillLevels();
    const stats = createInitialPlayerStats();
    stats.level = 8;
    stats.rank = 'genin';

    // Fireball not available before choosing Fogo
    expect(rollUpgradeOptions(skills, stats, 20, () => 0).some((o) => o.id === 'ninjutsu_fireball')).toBe(false);

    expect(chooseElement(skills, stats, 'fogo')).toBe(true);
    expect(chooseElement(skills, stats, 'fogo')).toBe(false); // no duplicates
    expect(rollUpgradeOptions(skills, stats, 20, () => 0).some((o) => o.id === 'ninjutsu_fireball')).toBe(true);

    // Terra activates rock shield
    expect(chooseElement(skills, stats, 'terra')).toBe(true);
    expect(stats.maxShield).toBeGreaterThan(0);
    expect(stats.shield).toBe(stats.maxShield);

    // Vento boosts moveSpeed and Água reduces dodgeCooldownMs
    const beforeWind = stats.moveSpeed;
    chooseElement(skills, stats, 'vento');
    expect(stats.moveSpeed).toBeGreaterThan(beforeWind);

    const beforeWater = stats.dodgeCooldownMs;
    chooseElement(skills, stats, 'agua');
    expect(stats.dodgeCooldownMs).toBeLessThan(beforeWater);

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
