export type StatusEffectId =
  | 'burn'
  | 'electrified'
  | 'slow'
  | 'freeze'
  | 'confusion'
  | 'poison'
  | 'stun'
  | 'regen'
  | 'earth_defense'
  | 'wind_mobility'
  | 'taijutsu_guard';

export type StatusRefreshMode = 'refresh' | 'max' | 'extend';

export interface StatusEffectSpec {
  id: StatusEffectId;
  label: string;
  maxStacks: number;
  defaultDurationMs: number;
  tickIntervalMs: number;
  baseIntensity: number;
  refreshMode: StatusRefreshMode;
  blockedOnBoss: boolean;
  isCrowdControl: boolean;
  color: number;
}

export interface StatusTargetResistance {
  isBoss?: boolean;
  isElite?: boolean;
  immuneTo?: StatusEffectId[];
  durationMultiplier?: number;
}

export interface ActiveStatusEffect {
  id: StatusEffectId;
  stacks: number;
  intensity: number;
  startedAtMs: number;
  expiresAtMs: number;
  nextTickMs: number;
}

export interface StatusTickEvent {
  id: StatusEffectId;
  stacks: number;
  intensity: number;
  amount: number;
  nowMs: number;
}

export interface ApplyStatusOptions {
  stacks?: number;
  durationMs?: number;
  intensity?: number;
  resistance?: StatusTargetResistance;
}

export const STATUS_EFFECT_SPECS: Record<StatusEffectId, StatusEffectSpec> = {
  burn: {
    id: 'burn',
    label: 'Queimadura',
    maxStacks: 5,
    defaultDurationMs: 3200,
    tickIntervalMs: 500,
    baseIntensity: 5,
    refreshMode: 'refresh',
    blockedOnBoss: false,
    isCrowdControl: false,
    color: 0xf97316,
  },
  electrified: {
    id: 'electrified',
    label: 'Eletrificado',
    maxStacks: 3,
    defaultDurationMs: 2600,
    tickIntervalMs: 650,
    baseIntensity: 4,
    refreshMode: 'refresh',
    blockedOnBoss: false,
    isCrowdControl: false,
    color: 0x38bdf8,
  },
  slow: {
    id: 'slow',
    label: 'Lentidão',
    maxStacks: 3,
    defaultDurationMs: 2400,
    tickIntervalMs: 0,
    baseIntensity: 0.18,
    refreshMode: 'max',
    blockedOnBoss: false,
    isCrowdControl: true,
    color: 0x7dd3fc,
  },
  freeze: {
    id: 'freeze',
    label: 'Congelado',
    maxStacks: 1,
    defaultDurationMs: 1200,
    tickIntervalMs: 0,
    baseIntensity: 1,
    refreshMode: 'max',
    blockedOnBoss: true,
    isCrowdControl: true,
    color: 0xbae6fd,
  },
  confusion: {
    id: 'confusion',
    label: 'Confusão',
    maxStacks: 1,
    defaultDurationMs: 2200,
    tickIntervalMs: 0,
    baseIntensity: 1,
    refreshMode: 'refresh',
    blockedOnBoss: true,
    isCrowdControl: true,
    color: 0xc084fc,
  },
  poison: {
    id: 'poison',
    label: 'Veneno',
    maxStacks: 4,
    defaultDurationMs: 3600,
    tickIntervalMs: 600,
    baseIntensity: 4,
    refreshMode: 'refresh',
    blockedOnBoss: false,
    isCrowdControl: false,
    color: 0x4ade80,
  },
  stun: {
    id: 'stun',
    label: 'Atordoado',
    maxStacks: 1,
    defaultDurationMs: 550,
    tickIntervalMs: 0,
    baseIntensity: 1,
    refreshMode: 'max',
    blockedOnBoss: true,
    isCrowdControl: true,
    color: 0xfef08a,
  },
  regen: {
    id: 'regen',
    label: 'Fluxo Vital',
    maxStacks: 3,
    defaultDurationMs: 4500,
    tickIntervalMs: 1000,
    baseIntensity: 2.5,
    refreshMode: 'refresh',
    blockedOnBoss: false,
    isCrowdControl: false,
    color: 0x0ea5e9,
  },
  earth_defense: {
    id: 'earth_defense',
    label: 'Pele de Rocha',
    maxStacks: 3,
    defaultDurationMs: 5000,
    tickIntervalMs: 0,
    baseIntensity: 0.08,
    refreshMode: 'refresh',
    blockedOnBoss: false,
    isCrowdControl: false,
    color: 0xd97706,
  },
  wind_mobility: {
    id: 'wind_mobility',
    label: 'Brisa Cortante',
    maxStacks: 3,
    defaultDurationMs: 4500,
    tickIntervalMs: 0,
    baseIntensity: 0.08,
    refreshMode: 'refresh',
    blockedOnBoss: false,
    isCrowdControl: false,
    color: 0x2dd4bf,
  },
  taijutsu_guard: {
    id: 'taijutsu_guard',
    label: 'Corpo Férreo',
    maxStacks: 3,
    defaultDurationMs: 4500,
    tickIntervalMs: 0,
    baseIntensity: 0.07,
    refreshMode: 'refresh',
    blockedOnBoss: false,
    isCrowdControl: false,
    color: 0xf43f5e,
  },
};

export function computeEffectiveStatusDurationMs(
  spec: StatusEffectSpec,
  baseDurationMs: number,
  resistance?: StatusTargetResistance
): number {
  let mult = resistance?.durationMultiplier ?? 1;
  if (resistance?.isBoss) {
    mult *= spec.isCrowdControl ? 0.45 : 0.65;
  } else if (resistance?.isElite && spec.isCrowdControl) {
    mult *= 0.75;
  }
  return Math.max(150, Math.round(baseDurationMs * Math.max(0.1, mult)));
}

export class StatusContainer {
  private effects = new Map<StatusEffectId, ActiveStatusEffect>();

  clear(): void {
    this.effects.clear();
  }

  apply(
    id: StatusEffectId,
    nowMs: number,
    opts: ApplyStatusOptions = {}
  ): ActiveStatusEffect | null {
    const spec = STATUS_EFFECT_SPECS[id];
    const resistance = opts.resistance;

    if (resistance?.immuneTo?.includes(id)) return null;
    if (resistance?.isBoss && spec.blockedOnBoss) return null;

    const addStacks = Math.max(1, Math.floor(opts.stacks ?? 1));
    const baseDuration = opts.durationMs ?? spec.defaultDurationMs;
    const effectiveDuration = computeEffectiveStatusDurationMs(spec, baseDuration, resistance);
    const intensity = opts.intensity ?? spec.baseIntensity;

    const existing = this.effects.get(id);
    if (existing && nowMs < existing.expiresAtMs) {
      const nextStacks = Math.min(spec.maxStacks, existing.stacks + addStacks);
      let nextExpiresAt = nowMs + effectiveDuration;
      if (spec.refreshMode === 'max') {
        nextExpiresAt = Math.max(existing.expiresAtMs, nowMs + effectiveDuration);
      } else if (spec.refreshMode === 'extend') {
        nextExpiresAt = Math.min(
          nowMs + effectiveDuration * 2,
          existing.expiresAtMs + Math.round(effectiveDuration * 0.5)
        );
      }
      existing.stacks = nextStacks;
      existing.intensity = Math.max(existing.intensity, intensity);
      existing.expiresAtMs = nextExpiresAt;
      return existing;
    }

    const created: ActiveStatusEffect = {
      id,
      stacks: Math.min(spec.maxStacks, addStacks),
      intensity,
      startedAtMs: nowMs,
      expiresAtMs: nowMs + effectiveDuration,
      nextTickMs: spec.tickIntervalMs > 0 ? nowMs + spec.tickIntervalMs : Infinity,
    };
    this.effects.set(id, created);
    return created;
  }

  update(nowMs: number): StatusTickEvent[] {
    const ticks: StatusTickEvent[] = [];
    for (const [id, eff] of this.effects.entries()) {
      const spec = STATUS_EFFECT_SPECS[id];
      if (spec.tickIntervalMs > 0) {
        while (eff.nextTickMs <= nowMs && eff.nextTickMs <= eff.expiresAtMs) {
          ticks.push({
            id,
            stacks: eff.stacks,
            intensity: eff.intensity,
            amount: Math.round(eff.intensity * eff.stacks),
            nowMs: eff.nextTickMs,
          });
          eff.nextTickMs += spec.tickIntervalMs;
        }
      }
      if (nowMs >= eff.expiresAtMs) {
        this.effects.delete(id);
      }
    }
    return ticks;
  }

  remove(id: StatusEffectId): void {
    this.effects.delete(id);
  }

  get(id: StatusEffectId, nowMs: number): ActiveStatusEffect | null {
    const eff = this.effects.get(id);
    if (!eff || nowMs >= eff.expiresAtMs) return null;
    return eff;
  }

  has(id: StatusEffectId, nowMs: number): boolean {
    return this.get(id, nowMs) !== null;
  }

  getStacks(id: StatusEffectId, nowMs: number): number {
    return this.get(id, nowMs)?.stacks ?? 0;
  }

  getAllActive(nowMs: number): ActiveStatusEffect[] {
    const active: ActiveStatusEffect[] = [];
    for (const eff of this.effects.values()) {
      if (nowMs < eff.expiresAtMs) active.push(eff);
    }
    return active;
  }

  isImmobilized(nowMs: number): boolean {
    return this.has('freeze', nowMs) || this.has('stun', nowMs);
  }

  isConfused(nowMs: number): boolean {
    return this.has('confusion', nowMs);
  }

  getMoveSpeedMultiplier(nowMs: number): number {
    if (this.isImmobilized(nowMs)) return 0;
    let mult = 1;
    const slow = this.get('slow', nowMs);
    if (slow) {
      mult *= Math.max(0.4, 1 - slow.stacks * slow.intensity);
    }
    const wind = this.get('wind_mobility', nowMs);
    if (wind) {
      mult *= 1 + wind.stacks * wind.intensity;
    }
    return Number(mult.toFixed(3));
  }

  getIncomingDamageMultiplier(nowMs: number): number {
    let reduction = 0;
    const earth = this.get('earth_defense', nowMs);
    if (earth) {
      reduction += earth.stacks * earth.intensity;
    }
    const taijutsu = this.get('taijutsu_guard', nowMs);
    if (taijutsu) {
      reduction += taijutsu.stacks * taijutsu.intensity;
    }
    return Number(Math.max(0.55, 1 - Math.min(0.45, reduction)).toFixed(3));
  }

  getDodgeCooldownMultiplier(nowMs: number): number {
    const wind = this.get('wind_mobility', nowMs);
    if (!wind) return 1;
    return Number(Math.max(0.72, 1 - wind.stacks * 0.07).toFixed(3));
  }
}
