import { describe, expect, it } from 'vitest';
import {
  ABILITY_TIMING_SPECS,
  CastController,
  INTERRUPT_COOLDOWN_RATIO,
  MAX_CAST_TIME_REDUCTION,
  computeCastTimeReduction,
  computeEffectiveCastTimeMs,
  computeEffectiveCooldownMs,
  computeEffectiveRecoveryMs,
  getAbilityTimingSpec,
} from '../casting';
import {
  applyUpgrade,
  createInitialPlayerStats,
  createInitialSkillLevels,
} from '../upgrades';

describe('Casting System (Phase 1)', () => {
  it('assigns distinct cast, cooldown, and recovery times by ability nature', () => {
    const kunai = getAbilityTimingSpec('kunai');
    const fireball = getAbilityTimingSpec('ninjutsu_fireball');
    const reaper = getAbilityTimingSpec('forbidden_reaper_seal');
    const ultimate = getAbilityTimingSpec('ultimate');

    expect(kunai.castTimeMs).toBeGreaterThan(0);
    expect(kunai.castTimeMs).toBeLessThan(fireball.castTimeMs);
    expect(fireball.castTimeMs).toBeLessThan(reaper.castTimeMs);
    expect(ultimate.castTimeMs).toBeGreaterThan(kunai.castTimeMs);

    // Cast, cooldown, and recovery are tracked as distinct positive concepts
    expect(fireball.castTimeMs).not.toBe(fireball.cooldownMs);
    expect(fireball.recoveryMs).toBeGreaterThan(0);
    expect(fireball.recoveryMs).toBeLessThan(fireball.cooldownMs);
  });

  it('respects cast time before executing, then applies cooldown and recovery independently', () => {
    const ctrl = new CastController();
    const spec = getAbilityTimingSpec('kunai');

    expect(ctrl.tryStartCast('kunai', 1000)).toBe(true);
    expect(ctrl.isCasting()).toBe(true);
    expect(ctrl.update(1000 + spec.castTimeMs - 1)).toBeNull();

    // Completes exactly at castTimeMs
    const done = ctrl.update(1000 + spec.castTimeMs);
    expect(done?.abilityId).toBe('kunai');
    expect(ctrl.isCasting()).toBe(false);

    // Recovery blocks starting another cast immediately
    expect(ctrl.isInRecovery(1000 + spec.castTimeMs + 1)).toBe(true);
    expect(ctrl.canStartCast('ninjutsu_fireball', 1000 + spec.castTimeMs + 1)).toBe(false);

    // Once recovery ends, another ability can start even while kunai is still on cooldown
    const afterRecovery = 1000 + spec.castTimeMs + spec.recoveryMs;
    expect(ctrl.isInRecovery(afterRecovery)).toBe(false);
    expect(ctrl.isOnCooldown('kunai', afterRecovery)).toBe(true);
    expect(ctrl.canStartCast('kunai', afterRecovery)).toBe(false);
    expect(ctrl.canStartCast('ninjutsu_fireball', afterRecovery)).toBe(true);

    // Kunai becomes available again after its independent cooldown expires
    const afterCooldown = 1000 + spec.castTimeMs + spec.cooldownMs;
    expect(ctrl.isOnCooldown('kunai', afterCooldown)).toBe(false);
    expect(ctrl.canStartCast('kunai', afterCooldown)).toBe(true);
  });

  it('reduces cast time via passive_quick_seals card without altering cooldown and respects minimum floor', () => {
    const skills = createInitialSkillLevels();
    const stats = createInitialPlayerStats();
    const fireball = getAbilityTimingSpec('ninjutsu_fireball');

    expect(stats.castTimeReduction).toBe(0);

    // Apply 3 levels -> 15% reduction
    applyUpgrade(skills, stats, 'passive_quick_seals');
    applyUpgrade(skills, stats, 'passive_quick_seals');
    applyUpgrade(skills, stats, 'passive_quick_seals');
    expect(stats.castTimeReduction).toBeCloseTo(0.15, 4);

    const reducedCast = computeEffectiveCastTimeMs(fireball, {
      castTimeReduction: stats.castTimeReduction,
    });
    expect(reducedCast).toBe(Math.round(fireball.castTimeMs * 0.85));

    // Cooldown is NOT reduced by castTimeReduction
    expect(
      computeEffectiveCooldownMs(fireball.cooldownMs, {
        castTimeReduction: stats.castTimeReduction,
      })
    ).toBe(fireball.cooldownMs);

    // Even with extreme reduction beyond cap, never becomes instant and respects minCastTimeMs
    const floored = computeEffectiveCastTimeMs(fireball, { castTimeReduction: 0.99 });
    expect(floored).toBeGreaterThanOrEqual(fireball.minCastTimeMs);
    expect(floored).toBeGreaterThan(0);

    // Stacking cap across levels never exceeds MAX_CAST_TIME_REDUCTION
    skills.passive_quick_seals = 20;
    expect(computeCastTimeReduction(skills)).toBe(MAX_CAST_TIME_REDUCTION);

    // Recovery multiplier remains extensible
    expect(
      computeEffectiveRecoveryMs(fireball, { castTimeReduction: 0, recoveryMultiplier: 0.8 })
    ).toBe(Math.round(fireball.recoveryMs * 0.8));
  });

  it('applies selective interruption rules (damage, control, dodge) and protects ultimates/basic attacks', () => {
    const ctrl = new CastController();

    // Basic kunai: immune to chip damage, but cancelable by dodge or control
    expect(ctrl.tryStartCast('kunai', 0)).toBe(true);
    expect(ctrl.interrupt('damage', 20).interrupted).toBe(false);
    expect(ctrl.isCasting()).toBe(true);
    expect(ctrl.interrupt('dodge', 30)).toEqual({
      interrupted: true,
      abilityId: 'kunai',
      reason: 'dodge',
    });
    expect(ctrl.isCasting()).toBe(false);

    // Heavy offensive jutsu (fireball): interrupted by damage and gets partial cooldown
    const fbSpec = ABILITY_TIMING_SPECS.ninjutsu_fireball!;
    expect(ctrl.tryStartCast('ninjutsu_fireball', 1000)).toBe(true);
    const dmgInterrupt = ctrl.interrupt('damage', 1100);
    expect(dmgInterrupt.interrupted).toBe(true);
    expect(ctrl.getCooldownRemainingMs('ninjutsu_fireball', 1100)).toBe(
      Math.round(fbSpec.cooldownMs * INTERRUPT_COOLDOWN_RATIO)
    );

    // Ultimate: cannot be interrupted by damage, control, or dodge
    expect(ctrl.tryStartCast('ultimate', 5000, { castTimeReduction: 0 }, { allowOverride: true })).toBe(true);
    expect(ctrl.interrupt('damage', 5050).interrupted).toBe(false);
    expect(ctrl.interrupt('control', 5080).interrupted).toBe(false);
    expect(ctrl.interrupt('dodge', 5100).interrupted).toBe(false);
    expect(ctrl.isCasting()).toBe(true);

    const ultDone = ctrl.update(5000 + getAbilityTimingSpec('ultimate').castTimeMs);
    expect(ultDone?.abilityId).toBe('ultimate');
  });

  it('reports normalized cast progress [0..1] for visual preparation indicators', () => {
    const ctrl = new CastController();
    const spec = getAbilityTimingSpec('ninjutsu_earth_spikes');

    expect(ctrl.getCastProgress(0)).toBeNull();
    ctrl.tryStartCast('ninjutsu_earth_spikes', 2000);

    const mid = ctrl.getCastProgress(2000 + spec.castTimeMs / 2);
    expect(mid).not.toBeNull();
    expect(mid!.abilityId).toBe('ninjutsu_earth_spikes');
    expect(mid!.progress).toBeCloseTo(0.5, 2);
    expect(mid!.remainingMs).toBe(spec.castTimeMs / 2);
  });
});
