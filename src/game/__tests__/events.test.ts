import { describe, expect, it } from 'vitest';
import {
  createInitialRunConditions,
  createSeededRng,
  getEligibleOcularIds,
  getOcularDropChance,
  pickNextDynamicEvent,
  rollSpecialCardOptions,
} from '../events';
import {
  applyUpgrade,
  createInitialPlayerStats,
  createInitialSkillLevels,
  rollUpgradeOptions,
} from '../upgrades';

describe('dynamic events & seeded RNG', () => {
  it('produces identical sequences for the same seed', () => {
    const a = createSeededRng(12345);
    const b = createSeededRng(12345);
    const seqA = [a(), a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b(), b()];
    expect(seqA).toEqual(seqB);
  });

  it('picks eligible dynamic events and avoids repeating the last one', () => {
    const rng = createSeededRng(42);
    const first = pickNextDynamicEvent(35, null, rng);
    expect(first.minElapsedSec).toBeLessThanOrEqual(35);

    const second = pickNextDynamicEvent(90, first.id, rng);
    expect(second.id).not.toBe(first.id);
  });
});

describe('special cards & rare ocular condition engine', () => {
  it('locks level-0 special cards out of normal level-up rolls until unlocked', () => {
    const skills = createInitialSkillLevels();
    const stats = createInitialPlayerStats();
    const normal = rollUpgradeOptions(skills, stats, 30, () => 0);
    expect(normal.some((o) => o.specialCategory !== undefined)).toBe(false);

    // Once unlocked via Sealed Scroll, evolutions (Lv.1 -> Lv.2+) can appear in normal rolls
    applyUpgrade(skills, stats, 'summon_toad');
    const afterUnlock = rollUpgradeOptions(skills, stats, 30, () => 0);
    expect(afterUnlock.some((o) => o.id === 'summon_toad' && o.nextLevel === 2)).toBe(true);
  });

  it('evaluates rare ocular conditions and caps drop chance at 35%', () => {
    const stats = createInitialPlayerStats();
    const cond = createInitialRunConditions();
    expect(getEligibleOcularIds(stats, cond)).toEqual([]);

    cond.survivedLowHp = true;
    expect(getEligibleOcularIds(stats, cond)).toContain('eye_crimson');

    cond.maxNoDamageStreakSec = 25;
    expect(getEligibleOcularIds(stats, cond)).toContain('eye_mist');

    cond.eventsCompleted = 2;
    expect(getEligibleOcularIds(stats, cond)).toContain('eye_astral');

    expect(getOcularDropChance(cond)).toBeCloseTo(0.14);
    cond.ocularMissStreak = 2;
    expect(getOcularDropChance(cond)).toBeCloseTo(0.2);
    cond.ocularMissStreak = 20;
    expect(getOcularDropChance(cond)).toBeCloseTo(0.35);
  });

  it('tracks ocularMissStreak on miss and resets on hit', () => {
    const skills = createInitialSkillLevels();
    const stats = createInitialPlayerStats();
    const cond = createInitialRunConditions();
    cond.survivedLowHp = true;

    // Force a miss (rng = 0.99 > 0.14)
    const missed = rollSpecialCardOptions(skills, stats, cond, 3, () => 0.99);
    expect(missed).toHaveLength(3);
    expect(missed.some((o) => o.specialCategory === 'ocular')).toBe(false);
    expect(cond.ocularMissStreak).toBe(1);

    // Force a hit (rng = 0.0 < 0.17)
    const hit = rollSpecialCardOptions(skills, stats, cond, 3, () => 0.0);
    expect(hit.some((o) => o.id === 'eye_crimson')).toBe(true);
    expect(cond.ocularMissStreak).toBe(0);
  });

  it('applies Sage Mode at Lv.10 summons and Forbidden Jutsu trade-offs', () => {
    const skills = createInitialSkillLevels();
    const stats = createInitialPlayerStats();

    // Level summon_toad to 10 (Modo Sábio dos Sapos)
    skills.summon_toad = 9;
    applyUpgrade(skills, stats, 'summon_toad');
    expect(skills.summon_toad).toBe(10);
    expect(stats.damageMultiplier).toBeGreaterThanOrEqual(1.35);

    // Forbidden Eight Gates costs 15% current HP and boosts damage + speed
    const hpBefore = stats.hp;
    const dmgBefore = stats.damageMultiplier;
    applyUpgrade(skills, stats, 'forbidden_eight_gates');
    expect(stats.hp).toBeLessThan(hpBefore);
    expect(stats.hp).toBeGreaterThanOrEqual(1);
    expect(stats.damageMultiplier).toBeGreaterThan(dmgBefore);

    // Forbidden Reaper Seal reduces maxHp
    const maxHpBefore = stats.maxHp;
    applyUpgrade(skills, stats, 'forbidden_reaper_seal');
    expect(stats.maxHp).toBe(maxHpBefore - 10);
  });
});
