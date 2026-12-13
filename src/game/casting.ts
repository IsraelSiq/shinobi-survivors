import type { SkillId, SkillLevels } from './types';

export type AbilityCategory =
  | 'basic'
  | 'offensive'
  | 'defensive'
  | 'summon'
  | 'special'
  | 'ultimate';

export type InterruptReason = 'damage' | 'control' | 'dodge';

export interface InterruptRules {
  onDamage: boolean;
  onControl: boolean;
  onDodge: boolean;
}

export type CastableAbilityId = SkillId | 'ultimate' | 'dodge';

export interface AbilityTimingSpec {
  id: CastableAbilityId;
  category: AbilityCategory;
  /** Time (ms) between starting the cast and executing the ability. */
  castTimeMs: number;
  /** Minimum cast time (ms) after all reductions — prevents instant casts. */
  minCastTimeMs: number;
  /** Base cooldown (ms), tracked independently from cast time. */
  cooldownMs: number;
  /** Post-execution recovery lock (ms) before another incompatible cast begins. */
  recoveryMs: number;
  /** Selective interruption rules while preparing the cast. */
  interruptRules: InterruptRules;
  /** Visual tint for the cast preparation indicator. */
  accentColor: number;
}

export interface TemporalModifiers {
  /** Additive cast-time reduction ratio in [0, MAX_CAST_TIME_REDUCTION]. */
  castTimeReduction: number;
  /** Optional cooldown multiplier (default 1); independent from castTimeReduction. */
  cooldownMultiplier?: number;
  /** Optional recovery multiplier (default 1); extensible for future cards. */
  recoveryMultiplier?: number;
}

export interface ActiveCast<TPayload = unknown> {
  abilityId: CastableAbilityId;
  category: AbilityCategory;
  startedAtMs: number;
  completesAtMs: number;
  durationMs: number;
  cooldownMs: number;
  recoveryMs: number;
  accentColor: number;
  interruptRules: InterruptRules;
  payload?: TPayload;
}

export interface CastCompletion<TPayload = unknown> {
  abilityId: CastableAbilityId;
  category: AbilityCategory;
  completedAtMs: number;
  payload?: TPayload;
}

export interface InterruptResult {
  interrupted: boolean;
  abilityId?: CastableAbilityId;
  reason?: InterruptReason;
}

export interface CastProgress {
  abilityId: CastableAbilityId;
  category: AbilityCategory;
  /** Clamped [0, 1] progress of the current cast. */
  progress: number;
  accentColor: number;
  remainingMs: number;
}

/** Global hard cap for cumulative cast-time reduction (65%). */
export const MAX_CAST_TIME_REDUCTION = 0.65;

/** Cast-time reduction per level of `passive_quick_seals` (5% per level, 50% at Lv.10). */
export const QUICK_SEALS_REDUCTION_PER_LEVEL = 0.05;

/** Partial cooldown ratio applied when an active cast is interrupted. */
export const INTERRUPT_COOLDOWN_RATIO = 0.3;

const DEFAULT_OFFENSIVE_INTERRUPT: InterruptRules = {
  onDamage: true,
  onControl: true,
  onDodge: true,
};

const BASIC_INTERRUPT: InterruptRules = {
  onDamage: false,
  onControl: true,
  onDodge: true,
};

const HEAVY_UNINTERRUPTABLE_DAMAGE: InterruptRules = {
  onDamage: false,
  onControl: true,
  onDodge: true,
};

const DEFENSIVE_INTERRUPT: InterruptRules = {
  onDamage: false,
  onControl: false,
  onDodge: false,
};

const ULTIMATE_INTERRUPT: InterruptRules = {
  onDamage: false,
  onControl: false,
  onDodge: false,
};

export const ABILITY_TIMING_SPECS: Partial<Record<CastableAbilityId, AbilityTimingSpec>> = {
  // Basic attack: fast throw, short recovery, never interrupted by chip damage
  kunai: {
    id: 'kunai',
    category: 'basic',
    castTimeMs: 90,
    minCastTimeMs: 45,
    cooldownMs: 880,
    recoveryMs: 50,
    interruptRules: BASIC_INTERRUPT,
    accentColor: 0xe2e8f0,
  },

  // Defensive action (instantaneous)
  dodge: {
    id: 'dodge',
    category: 'defensive',
    castTimeMs: 0,
    minCastTimeMs: 0,
    cooldownMs: 3800,
    recoveryMs: 0,
    interruptRules: DEFENSIVE_INTERRUPT,
    accentColor: 0x38bdf8,
  },

  // Core schools
  taijutsu_kick: {
    id: 'taijutsu_kick',
    category: 'offensive',
    castTimeMs: 130,
    minCastTimeMs: 65,
    cooldownMs: 1950,
    recoveryMs: 85,
    interruptRules: HEAVY_UNINTERRUPTABLE_DAMAGE,
    accentColor: 0x22c55e,
  },
  ninjutsu_fireball: {
    id: 'ninjutsu_fireball',
    category: 'offensive',
    castTimeMs: 260,
    minCastTimeMs: 110,
    cooldownMs: 2450,
    recoveryMs: 110,
    interruptRules: DEFAULT_OFFENSIVE_INTERRUPT,
    accentColor: 0xf97316,
  },
  ninjutsu_water_wave: {
    id: 'ninjutsu_water_wave',
    category: 'offensive',
    castTimeMs: 220,
    minCastTimeMs: 95,
    cooldownMs: 2250,
    recoveryMs: 100,
    interruptRules: DEFAULT_OFFENSIVE_INTERRUPT,
    accentColor: 0x0ea5e9,
  },
  ninjutsu_earth_spikes: {
    id: 'ninjutsu_earth_spikes',
    category: 'offensive',
    castTimeMs: 300,
    minCastTimeMs: 130,
    cooldownMs: 2500,
    recoveryMs: 120,
    interruptRules: HEAVY_UNINTERRUPTABLE_DAMAGE,
    accentColor: 0xd97706,
  },
  ninjutsu_lightning: {
    id: 'ninjutsu_lightning',
    category: 'offensive',
    castTimeMs: 180,
    minCastTimeMs: 80,
    cooldownMs: 2350,
    recoveryMs: 90,
    interruptRules: DEFAULT_OFFENSIVE_INTERRUPT,
    accentColor: 0x38bdf8,
  },
  ninjutsu_wind_blade: {
    id: 'ninjutsu_wind_blade',
    category: 'offensive',
    castTimeMs: 150,
    minCastTimeMs: 70,
    cooldownMs: 1700,
    recoveryMs: 75,
    interruptRules: BASIC_INTERRUPT,
    accentColor: 0x2dd4bf,
  },

  // Summons
  summon_toad: {
    id: 'summon_toad',
    category: 'summon',
    castTimeMs: 340,
    minCastTimeMs: 150,
    cooldownMs: 3400,
    recoveryMs: 130,
    interruptRules: DEFAULT_OFFENSIVE_INTERRUPT,
    accentColor: 0x10b981,
  },
  summon_serpent: {
    id: 'summon_serpent',
    category: 'summon',
    castTimeMs: 320,
    minCastTimeMs: 140,
    cooldownMs: 3200,
    recoveryMs: 120,
    interruptRules: DEFAULT_OFFENSIVE_INTERRUPT,
    accentColor: 0x10b981,
  },

  // Special / Ocular / Forbidden
  eye_astral: {
    id: 'eye_astral',
    category: 'special',
    castTimeMs: 240,
    minCastTimeMs: 105,
    cooldownMs: 3400,
    recoveryMs: 110,
    interruptRules: HEAVY_UNINTERRUPTABLE_DAMAGE,
    accentColor: 0xe11d48,
  },
  forbidden_reaper_seal: {
    id: 'forbidden_reaper_seal',
    category: 'special',
    castTimeMs: 420,
    minCastTimeMs: 185,
    cooldownMs: 4500,
    recoveryMs: 160,
    interruptRules: DEFAULT_OFFENSIVE_INTERRUPT,
    accentColor: 0xf59e0b,
  },

  // Ultimate: uninterruptible dramatic preparation
  ultimate: {
    id: 'ultimate',
    category: 'ultimate',
    castTimeMs: 360,
    minCastTimeMs: 180,
    cooldownMs: 0,
    recoveryMs: 180,
    interruptRules: ULTIMATE_INTERRUPT,
    accentColor: 0xfacc15,
  },
};

const FALLBACK_SPEC: AbilityTimingSpec = {
  id: 'kunai',
  category: 'offensive',
  castTimeMs: 240,
  minCastTimeMs: 100,
  cooldownMs: 2200,
  recoveryMs: 100,
  interruptRules: DEFAULT_OFFENSIVE_INTERRUPT,
  accentColor: 0xe879f9,
};

export function getAbilityTimingSpec(abilityId: CastableAbilityId): AbilityTimingSpec {
  const existing = ABILITY_TIMING_SPECS[abilityId];
  if (existing) return existing;

  // Data-driven defaults by prefix for Anbu, Dual Fusion, and Triple Fusion skills
  if (abilityId.startsWith('triple_')) {
    return {
      id: abilityId,
      category: 'special',
      castTimeMs: 440,
      minCastTimeMs: 200,
      cooldownMs: 5200,
      recoveryMs: 180,
      interruptRules: HEAVY_UNINTERRUPTABLE_DAMAGE,
      accentColor: 0xfacc15,
    };
  }
  if (abilityId.startsWith('fusion_')) {
    return {
      id: abilityId,
      category: 'offensive',
      castTimeMs: 320,
      minCastTimeMs: 140,
      cooldownMs: 3400,
      recoveryMs: 130,
      interruptRules: DEFAULT_OFFENSIVE_INTERRUPT,
      accentColor: 0xe879f9,
    };
  }
  return { ...FALLBACK_SPEC, id: abilityId };
}

/**
 * Computes total cast-time reduction from the player's cards.
 * Stacking rule: additive per level of `passive_quick_seals` (5%/lvl),
 * capped at `MAX_CAST_TIME_REDUCTION` (65%). Does NOT alter cooldowns.
 */
export function computeCastTimeReduction(skills: Pick<SkillLevels, 'passive_quick_seals'>): number {
  const raw = Math.max(0, skills.passive_quick_seals) * QUICK_SEALS_REDUCTION_PER_LEVEL;
  return Number(Math.min(MAX_CAST_TIME_REDUCTION, raw).toFixed(4));
}

export function computeEffectiveCastTimeMs(
  spec: Pick<AbilityTimingSpec, 'castTimeMs' | 'minCastTimeMs'>,
  modifiers: TemporalModifiers = { castTimeReduction: 0 }
): number {
  if (spec.castTimeMs <= 0) return 0;
  const clampedReduction = Math.max(
    0,
    Math.min(MAX_CAST_TIME_REDUCTION, modifiers.castTimeReduction)
  );
  const reduced = Math.round(spec.castTimeMs * (1 - clampedReduction));
  return Math.max(spec.minCastTimeMs, reduced);
}

export function computeEffectiveRecoveryMs(
  spec: Pick<AbilityTimingSpec, 'recoveryMs'>,
  modifiers: TemporalModifiers = { castTimeReduction: 0 }
): number {
  if (spec.recoveryMs <= 0) return 0;
  const mult = modifiers.recoveryMultiplier ?? 1;
  return Math.max(25, Math.round(spec.recoveryMs * Math.max(0.35, mult)));
}

export function computeEffectiveCooldownMs(
  baseCooldownMs: number,
  modifiers: TemporalModifiers = { castTimeReduction: 0 }
): number {
  if (baseCooldownMs <= 0) return 0;
  const mult = modifiers.cooldownMultiplier ?? 1;
  return Math.max(0, Math.round(baseCooldownMs * Math.max(0.1, mult)));
}

export class CastController {
  private activeCast: ActiveCast | null = null;
  private recoveryUntilMs = 0;
  private cooldowns = new Map<CastableAbilityId, number>();

  public reset(): void {
    this.activeCast = null;
    this.recoveryUntilMs = 0;
    this.cooldowns.clear();
  }

  public getActiveCast(): ActiveCast | null {
    return this.activeCast;
  }

  public isCasting(): boolean {
    return this.activeCast !== null;
  }

  public isInRecovery(nowMs: number): boolean {
    return nowMs < this.recoveryUntilMs;
  }

  public getRecoveryRemainingMs(nowMs: number): number {
    return Math.max(0, this.recoveryUntilMs - nowMs);
  }

  public getCooldownRemainingMs(abilityId: CastableAbilityId, nowMs: number): number {
    const readyAt = this.cooldowns.get(abilityId) ?? 0;
    return Math.max(0, readyAt - nowMs);
  }

  public isOnCooldown(abilityId: CastableAbilityId, nowMs: number): boolean {
    return this.getCooldownRemainingMs(abilityId, nowMs) > 0;
  }

  public canStartCast(
    abilityId: CastableAbilityId,
    nowMs: number,
    opts: { allowOverride?: boolean } = {}
  ): boolean {
    if (this.isOnCooldown(abilityId, nowMs)) return false;
    if (!opts.allowOverride) {
      if (this.activeCast !== null) return false;
      if (nowMs < this.recoveryUntilMs) return false;
    } else if (this.activeCast && this.activeCast.category === 'ultimate') {
      // Never override an active ultimate cast
      return false;
    }
    return true;
  }

  public tryStartCast<TPayload = unknown>(
    abilityId: CastableAbilityId,
    nowMs: number,
    modifiers: TemporalModifiers = { castTimeReduction: 0 },
    opts: {
      cooldownMsOverride?: number;
      payload?: TPayload;
      allowOverride?: boolean;
    } = {}
  ): boolean {
    if (!this.canStartCast(abilityId, nowMs, { allowOverride: opts.allowOverride })) {
      return false;
    }
    const spec = getAbilityTimingSpec(abilityId);
    const durationMs = computeEffectiveCastTimeMs(spec, modifiers);
    const baseCooldown = opts.cooldownMsOverride ?? spec.cooldownMs;
    const cooldownMs = computeEffectiveCooldownMs(baseCooldown, modifiers);
    const recoveryMs = computeEffectiveRecoveryMs(spec, modifiers);

    this.activeCast = {
      abilityId,
      category: spec.category,
      startedAtMs: nowMs,
      completesAtMs: nowMs + durationMs,
      durationMs,
      cooldownMs,
      recoveryMs,
      accentColor: spec.accentColor,
      interruptRules: spec.interruptRules,
      payload: opts.payload,
    };
    return true;
  }

  public update<TPayload = unknown>(nowMs: number): CastCompletion<TPayload> | null {
    if (!this.activeCast) return null;
    if (nowMs < this.activeCast.completesAtMs) return null;

    const finished = this.activeCast;
    this.activeCast = null;

    if (finished.cooldownMs > 0) {
      this.cooldowns.set(finished.abilityId, nowMs + finished.cooldownMs);
    }
    if (finished.recoveryMs > 0) {
      this.recoveryUntilMs = Math.max(this.recoveryUntilMs, nowMs + finished.recoveryMs);
    }

    return {
      abilityId: finished.abilityId,
      category: finished.category,
      completedAtMs: nowMs,
      payload: finished.payload as TPayload | undefined,
    };
  }

  public interrupt(reason: InterruptReason, nowMs: number): InterruptResult {
    if (!this.activeCast) return { interrupted: false };

    const rules = this.activeCast.interruptRules;
    const allowed =
      (reason === 'damage' && rules.onDamage) ||
      (reason === 'control' && rules.onControl) ||
      (reason === 'dodge' && rules.onDodge);

    if (!allowed) {
      return { interrupted: false };
    }

    const cancelled = this.activeCast;
    this.activeCast = null;

    if (cancelled.cooldownMs > 0) {
      const partialCd = Math.round(cancelled.cooldownMs * INTERRUPT_COOLDOWN_RATIO);
      this.cooldowns.set(cancelled.abilityId, nowMs + partialCd);
    }

    return {
      interrupted: true,
      abilityId: cancelled.abilityId,
      reason,
    };
  }

  public getCastProgress(nowMs: number): CastProgress | null {
    if (!this.activeCast) return null;
    const { abilityId, category, startedAtMs, completesAtMs, durationMs, accentColor } =
      this.activeCast;
    const remainingMs = Math.max(0, completesAtMs - nowMs);
    const progress =
      durationMs <= 0 ? 1 : Math.max(0, Math.min(1, (nowMs - startedAtMs) / durationMs));
    return {
      abilityId,
      category,
      progress,
      accentColor,
      remainingMs,
    };
  }
}
