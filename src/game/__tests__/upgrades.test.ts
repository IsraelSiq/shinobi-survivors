import { describe, expect, it } from 'vitest';
import { loadSaveData, recordRunResult } from '../storage';
import {
  addXp,
  applyUpgrade,
  createInitialPlayerStats,
  createInitialSkillLevels,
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

  it('rolls distinct upgrade options and excludes maxed skills', () => {
    const skills = createInitialSkillLevels();
    skills.kunai = 6; // maxed
    const options = rollUpgradeOptions(skills, 3, () => 0);
    expect(options).toHaveLength(3);
    expect(options.some((o) => o.id === 'kunai')).toBe(false);
    const uniqueIds = new Set(options.map((o) => o.id));
    expect(uniqueIds.size).toBe(3);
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
