import type { BossArchetypeId, BossAttackId } from './types';

export type BossActionPhase = 'idle' | 'prepare' | 'telegraph' | 'execute' | 'recover';

export type BossTelegraphPattern =
  | 'dash_corridor'
  | 'circle_slam'
  | 'cone_fan'
  | 'ring_shockwave'
  | 'radial_barrage'
  | 'multi_zone'
  | 'blink_burst'
  | 'cross_beams';

export interface BossAttackGeometry {
  radius?: number;
  innerRadius?: number;
  outerRadius?: number;
  length?: number;
  width?: number;
  coneHalfAngle?: number;
  projectileCount?: number;
  projectileSpeed?: number;
  zoneCount?: number;
  spreadDist?: number;
  blinkOffset?: number;
  armCount?: number;
  dashSpeed?: number;
  dashMs?: number;
}

export interface BossAttackSpec {
  id: BossAttackId;
  bossId: BossArchetypeId;
  name: string;
  pattern: BossTelegraphPattern;
  prepareMs: number;
  telegraphMs: number;
  executeMs: number;
  recoveryMs: number;
  vulnerabilityMultiplier: number;
  cooldownMs: number;
  damageMultiplier: number;
  accentColor: number;
  accentHex: string;
  animKind: 'attack' | 'special';
  geometry: BossAttackGeometry;
}

export const BOSS_SPECIAL_ATTACKS: Record<BossArchetypeId, readonly BossAttackSpec[]> = {
  oni_boss: [
    {
      id: 'oni_crimson_dash',
      bossId: 'oni_boss',
      name: 'Investida Carmesim',
      pattern: 'dash_corridor',
      prepareMs: 240,
      telegraphMs: 650,
      executeMs: 560,
      recoveryMs: 1050,
      vulnerabilityMultiplier: 1.35,
      cooldownMs: 3400,
      damageMultiplier: 1.25,
      accentColor: 0xef4444,
      accentHex: '#ef4444',
      animKind: 'attack',
      geometry: { length: 300, width: 38, dashSpeed: 500, dashMs: 560 },
    },
    {
      id: 'oni_seismic_slam',
      bossId: 'oni_boss',
      name: 'Impacto Sísmico',
      pattern: 'circle_slam',
      prepareMs: 280,
      telegraphMs: 850,
      executeMs: 320,
      recoveryMs: 1250,
      vulnerabilityMultiplier: 1.4,
      cooldownMs: 3800,
      damageMultiplier: 1.35,
      accentColor: 0xf97316,
      accentHex: '#f97316',
      animKind: 'special',
      geometry: { radius: 175 },
    },
    {
      id: 'oni_blade_fan',
      bossId: 'oni_boss',
      name: 'Leque de Lâminas',
      pattern: 'cone_fan',
      prepareMs: 220,
      telegraphMs: 620,
      executeMs: 280,
      recoveryMs: 950,
      vulnerabilityMultiplier: 1.3,
      cooldownMs: 3200,
      damageMultiplier: 0.9,
      accentColor: 0xfbbf24,
      accentHex: '#fbbf24',
      animKind: 'attack',
      geometry: {
        coneHalfAngle: 0.6,
        length: 250,
        projectileCount: 7,
        projectileSpeed: 320,
      },
    },
    {
      id: 'oni_war_call',
      bossId: 'oni_boss',
      name: 'Grito de Guerra',
      pattern: 'ring_shockwave',
      prepareMs: 300,
      telegraphMs: 800,
      executeMs: 340,
      recoveryMs: 1200,
      vulnerabilityMultiplier: 1.35,
      cooldownMs: 4600,
      damageMultiplier: 1.15,
      accentColor: 0xdc2626,
      accentHex: '#dc2626',
      animKind: 'special',
      geometry: { innerRadius: 100, outerRadius: 240 },
    },
  ],
  rogue_cloak: [
    {
      id: 'genjutsu_orb_barrage',
      bossId: 'rogue_cloak',
      name: 'Barragem Ilusória',
      pattern: 'radial_barrage',
      prepareMs: 220,
      telegraphMs: 620,
      executeMs: 280,
      recoveryMs: 950,
      vulnerabilityMultiplier: 1.3,
      cooldownMs: 3100,
      damageMultiplier: 0.85,
      accentColor: 0xa855f7,
      accentHex: '#a855f7',
      animKind: 'attack',
      geometry: { radius: 68, length: 220, projectileCount: 10, projectileSpeed: 275 },
    },
    {
      id: 'genjutsu_nightmare_zones',
      bossId: 'rogue_cloak',
      name: 'Zonas de Pesadelo',
      pattern: 'multi_zone',
      prepareMs: 280,
      telegraphMs: 900,
      executeMs: 300,
      recoveryMs: 1200,
      vulnerabilityMultiplier: 1.4,
      cooldownMs: 3700,
      damageMultiplier: 1.25,
      accentColor: 0xc084fc,
      accentHex: '#c084fc',
      animKind: 'special',
      geometry: { radius: 84, zoneCount: 3, spreadDist: 125 },
    },
    {
      id: 'genjutsu_shadow_blink',
      bossId: 'rogue_cloak',
      name: 'Teleporte Sombrio',
      pattern: 'blink_burst',
      prepareMs: 240,
      telegraphMs: 700,
      executeMs: 300,
      recoveryMs: 1150,
      vulnerabilityMultiplier: 1.4,
      cooldownMs: 3500,
      damageMultiplier: 1.15,
      accentColor: 0xe11d48,
      accentHex: '#e11d48',
      animKind: 'special',
      geometry: { blinkOffset: 76, radius: 120 },
    },
    {
      id: 'genjutsu_mirror_beam',
      bossId: 'rogue_cloak',
      name: 'Espelho Carmesim',
      pattern: 'cross_beams',
      prepareMs: 260,
      telegraphMs: 850,
      executeMs: 340,
      recoveryMs: 1300,
      vulnerabilityMultiplier: 1.45,
      cooldownMs: 4000,
      damageMultiplier: 1.2,
      accentColor: 0xf43f5e,
      accentHex: '#f43f5e',
      animKind: 'attack',
      geometry: { length: 400, width: 26, armCount: 4, projectileSpeed: 360 },
    },
  ],
};

export function pickNextBossAttack(
  bossId: BossArchetypeId,
  lastAttackId: BossAttackId | null,
  rng: () => number = Math.random
): BossAttackSpec {
  const list = BOSS_SPECIAL_ATTACKS[bossId];
  const candidates =
    lastAttackId && list.length > 1
      ? list.filter((a) => a.id !== lastAttackId)
      : list;
  const idx = Math.floor(Math.min(0.999999, Math.max(0, rng())) * candidates.length);
  return candidates[idx];
}

export interface BossAimSnapshot {
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  angle: number;
  damage: number;
  extraPoints?: Array<{ x: number; y: number }>;
  crossBaseAngle?: number;
}

export type BossStateEvent =
  | { type: 'prepare_started'; spec: BossAttackSpec }
  | { type: 'telegraph_started'; spec: BossAttackSpec; aim: BossAimSnapshot }
  | { type: 'execute_triggered'; spec: BossAttackSpec; aim: BossAimSnapshot }
  | { type: 'recovery_started'; spec: BossAttackSpec; vulnerabilityMultiplier: number }
  | { type: 'cycle_finished'; spec: BossAttackSpec };

export interface BossUpdateContext {
  bossX: number;
  bossY: number;
  playerX: number;
  playerY: number;
  baseDamage: number;
  difficultyTier: number;
  worldSize: number;
  rng?: () => number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildAimSnapshot(spec: BossAttackSpec, ctx: BossUpdateContext): BossAimSnapshot {
  const rng = ctx.rng ?? Math.random;
  const angle = Math.atan2(ctx.playerY - ctx.bossY, ctx.playerX - ctx.bossX);
  const damage = Math.max(10, Math.round(ctx.baseDamage * spec.damageMultiplier));
  const pad = 60;
  const maxCoord = Math.max(pad + 1, ctx.worldSize - pad);

  let extraPoints: Array<{ x: number; y: number }> | undefined;
  let crossBaseAngle: number | undefined;

  if (spec.pattern === 'multi_zone') {
    const spread = spec.geometry.spreadDist ?? 125;
    extraPoints = [
      { x: clamp(ctx.playerX, pad, maxCoord), y: clamp(ctx.playerY, pad, maxCoord) },
      {
        x: clamp(ctx.playerX + Math.cos(angle + 1.4) * spread, pad, maxCoord),
        y: clamp(ctx.playerY + Math.sin(angle + 1.4) * spread, pad, maxCoord),
      },
      {
        x: clamp(ctx.playerX + Math.cos(angle - 1.4) * spread, pad, maxCoord),
        y: clamp(ctx.playerY + Math.sin(angle - 1.4) * spread, pad, maxCoord),
      },
    ];
  } else if (spec.pattern === 'blink_burst') {
    const offset = spec.geometry.blinkOffset ?? 76;
    extraPoints = [
      {
        x: clamp(ctx.playerX - Math.cos(angle) * offset, pad, maxCoord),
        y: clamp(ctx.playerY - Math.sin(angle) * offset, pad, maxCoord),
      },
    ];
  } else if (spec.pattern === 'cross_beams') {
    crossBaseAngle = rng() < 0.5 ? 0 : Math.PI / 4;
  }

  return {
    originX: ctx.bossX,
    originY: ctx.bossY,
    targetX: ctx.playerX,
    targetY: ctx.playerY,
    angle,
    damage,
    extraPoints,
    crossBaseAngle,
  };
}

/**
 * Explicit 4-stage boss special attack state machine:
 * idle -> prepare -> telegraph -> execute -> recover (vulnerability window) -> idle
 */
export class BossStateMachine {
  readonly bossId: BossArchetypeId;
  private phase: BossActionPhase = 'idle';
  private currentAttack: BossAttackSpec | null = null;
  private aim: BossAimSnapshot | null = null;
  private phaseStartedAtMs = 0;
  private phaseEndsAtMs = 0;
  private nextAttackReadyAtMs = 0;
  private lastAttackId: BossAttackId | null = null;

  constructor(bossId: BossArchetypeId, initialReadyAtMs = 2400) {
    this.bossId = bossId;
    this.nextAttackReadyAtMs = initialReadyAtMs;
  }

  getPhase(): BossActionPhase {
    return this.phase;
  }

  getCurrentAttack(): BossAttackSpec | null {
    return this.currentAttack;
  }

  getCurrentAim(): BossAimSnapshot | null {
    return this.aim;
  }

  getLastAttackId(): BossAttackId | null {
    return this.lastAttackId;
  }

  getPhaseProgress(nowMs: number): number {
    if (this.phase === 'idle') return 0;
    const dur = Math.max(1, this.phaseEndsAtMs - this.phaseStartedAtMs);
    return clamp((nowMs - this.phaseStartedAtMs) / dur, 0, 1);
  }

  isVulnerable(nowMs: number): boolean {
    return this.phase === 'recover' && nowMs < this.phaseEndsAtMs && this.currentAttack !== null;
  }

  getIncomingDamageMultiplier(nowMs: number): number {
    if (!this.isVulnerable(nowMs) || !this.currentAttack) return 1;
    return this.currentAttack.vulnerabilityMultiplier;
  }

  getMoveSpeedMultiplier(nowMs: number): number {
    if (this.phase === 'idle') return 1;
    if (nowMs >= this.phaseEndsAtMs) return 1;
    switch (this.phase) {
      case 'prepare':
        return 0.25;
      case 'telegraph':
        return 0;
      case 'execute':
        return 0;
      case 'recover':
        return 0.15;
    }
  }

  update(nowMs: number, ctx: BossUpdateContext): BossStateEvent[] {
    const events: BossStateEvent[] = [];
    const rng = ctx.rng ?? Math.random;

    if (this.phase === 'idle') {
      if (nowMs >= this.nextAttackReadyAtMs) {
        const spec = pickNextBossAttack(this.bossId, this.lastAttackId, rng);
        this.lastAttackId = spec.id;
        this.currentAttack = spec;
        this.aim = null;
        this.phase = 'prepare';
        this.phaseStartedAtMs = nowMs;
        this.phaseEndsAtMs = nowMs + spec.prepareMs;
        events.push({ type: 'prepare_started', spec });
      }
      return events;
    }

    // Advance through phases if timestamps are reached
    let safety = 0;
    while (this.phase !== 'idle' && nowMs >= this.phaseEndsAtMs && safety < 5) {
      safety += 1;
      const spec = this.currentAttack!;
      if (this.phase === 'prepare') {
        const snapshot = buildAimSnapshot(spec, ctx);
        this.aim = snapshot;
        this.phase = 'telegraph';
        this.phaseStartedAtMs = this.phaseEndsAtMs;
        this.phaseEndsAtMs = this.phaseStartedAtMs + spec.telegraphMs;
        events.push({ type: 'telegraph_started', spec, aim: snapshot });
      } else if (this.phase === 'telegraph') {
        const snapshot = this.aim ?? buildAimSnapshot(spec, ctx);
        this.aim = snapshot;
        this.phase = 'execute';
        this.phaseStartedAtMs = this.phaseEndsAtMs;
        this.phaseEndsAtMs = this.phaseStartedAtMs + spec.executeMs;
        events.push({ type: 'execute_triggered', spec, aim: snapshot });
      } else if (this.phase === 'execute') {
        this.phase = 'recover';
        this.phaseStartedAtMs = this.phaseEndsAtMs;
        this.phaseEndsAtMs = this.phaseStartedAtMs + spec.recoveryMs;
        events.push({
          type: 'recovery_started',
          spec,
          vulnerabilityMultiplier: spec.vulnerabilityMultiplier,
        });
      } else if (this.phase === 'recover') {
        const cdScale = Math.max(0.68, 1 - (Math.max(1, ctx.difficultyTier) - 1) * 0.035);
        this.nextAttackReadyAtMs = this.phaseEndsAtMs + Math.round(spec.cooldownMs * cdScale);
        this.phase = 'idle';
        this.currentAttack = null;
        this.aim = null;
        this.phaseStartedAtMs = 0;
        this.phaseEndsAtMs = 0;
        events.push({ type: 'cycle_finished', spec });
      }
    }

    return events;
  }
}

// --- Exact geometric hit-test helpers (shared between telegraph & damage) ---

export function isPointInCircle(
  px: number,
  py: number,
  cx: number,
  cy: number,
  radius: number,
  targetRadius = 0
): boolean {
  const dist = Math.hypot(px - cx, py - cy);
  return dist <= radius + targetRadius;
}

export function isPointInRing(
  px: number,
  py: number,
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  targetRadius = 0
): boolean {
  const dist = Math.hypot(px - cx, py - cy);
  return dist + targetRadius >= innerRadius && dist - targetRadius <= outerRadius;
}

export function normalizeAngleDiff(a: number, b: number): number {
  let diff = (a - b) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

export function isPointInCone(
  px: number,
  py: number,
  ox: number,
  oy: number,
  aimAngle: number,
  halfAngle: number,
  range: number,
  targetRadius = 0
): boolean {
  const dx = px - ox;
  const dy = py - oy;
  const dist = Math.hypot(dx, dy);
  if (dist > range + targetRadius) return false;
  if (dist <= targetRadius) return true;
  const angleToPoint = Math.atan2(dy, dx);
  return normalizeAngleDiff(angleToPoint, aimAngle) <= halfAngle;
}

export function isPointInBeam(
  px: number,
  py: number,
  ox: number,
  oy: number,
  angle: number,
  length: number,
  halfWidth: number,
  targetRadius = 0
): boolean {
  const dx = px - ox;
  const dy = py - oy;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const along = dx * cos + dy * sin;
  const perp = Math.abs(-dx * sin + dy * cos);
  return along >= -targetRadius && along <= length + targetRadius && perp <= halfWidth + targetRadius;
}

export function isPointInCrossBeams(
  px: number,
  py: number,
  ox: number,
  oy: number,
  baseAngle: number,
  length: number,
  halfWidth: number,
  armCount = 4,
  targetRadius = 0
): boolean {
  for (let k = 0; k < armCount; k++) {
    const a = baseAngle + (k * Math.PI * 2) / armCount;
    if (isPointInBeam(px, py, ox, oy, a, length, halfWidth, targetRadius)) {
      return true;
    }
  }
  return false;
}
