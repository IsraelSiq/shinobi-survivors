import type { EnemyArchetypeId } from './types';

export const CROW_MARK_DURATION_MS = 5500;
export const CROW_MARK_AFFECT_RADIUS = 420;
export const CROW_MARK_CHASE_SPEED_MULT = 1.22;

export const ARCHER_IDEAL_MIN_DIST = 175;
export const ARCHER_IDEAL_MAX_DIST = 310;
export const ARCHER_TELEGRAPH_MS = 520;
export const ARCHER_COOLDOWN_MS = 2300;
export const ARCHER_ARROW_SPEED = 330;

export const MONK_SLAM_TRIGGER_DIST = 96;
export const MONK_SLAM_RADIUS = 92;
export const MONK_SLAM_TELEGRAPH_MS = 580;
export const MONK_SLAM_COOLDOWN_MS = 2800;
export const MONK_SLAM_DAMAGE_MULT = 1.35;

export const GHOST_AMBUSH_MIN_DIST = 130;
export const GHOST_AMBUSH_MAX_DIST = 340;
export const GHOST_PHASE_MS = 460;
export const GHOST_COOLDOWN_MS = 3600;
export const GHOST_BLINK_OFFSET = 88;

export const CROW_ORBIT_MIN_DIST = 145;
export const CROW_ORBIT_MAX_DIST = 235;
export const CROW_MARK_TRIGGER_DIST = 270;
export const CROW_MARK_TELEGRAPH_MS = 420;
export const CROW_MARK_COOLDOWN_MS = 5200;

/**
 * Tracks the temporary mark applied by Corvo Espião on the player.
 * Nearby enemies gain improved pursuit pressure while the mark is active.
 */
export class CrowMarkTracker {
  private expiresAtMs = 0;

  clear(): void {
    this.expiresAtMs = 0;
  }

  applyMark(nowMs: number, durationMs = CROW_MARK_DURATION_MS): void {
    this.expiresAtMs = Math.max(this.expiresAtMs, nowMs + durationMs);
  }

  isMarked(nowMs: number): boolean {
    return nowMs < this.expiresAtMs;
  }

  getRemainingMs(nowMs: number): number {
    return Math.max(0, this.expiresAtMs - nowMs);
  }

  getEnemyChaseSpeedMultiplier(nowMs: number, distanceToPlayer: number): number {
    if (!this.isMarked(nowMs)) return 1;
    return distanceToPlayer <= CROW_MARK_AFFECT_RADIUS ? CROW_MARK_CHASE_SPEED_MULT : 1;
  }
}

export type EnemyActionSubstate = 'normal' | 'telegraph' | 'phasing';

export interface EnemyBehaviorState {
  archetypeId: EnemyArchetypeId;
  substate: EnemyActionSubstate;
  nextActionAtMs: number;
  substateEndsAtMs: number;
  lockedAngle: number;
  lockedTargetX: number;
  lockedTargetY: number;
  orbitSign: 1 | -1;
}

export function createEnemyBehaviorState(
  archetypeId: EnemyArchetypeId,
  nowMs: number,
  rng: () => number = Math.random
): EnemyBehaviorState {
  const initialDelay =
    archetypeId === 'archer'
      ? 900 + Math.round(rng() * 500)
      : archetypeId === 'stone_fist_monk'
        ? 600
        : archetypeId === 'ghost'
          ? 1400 + Math.round(rng() * 600)
          : archetypeId === 'crow'
            ? 1200 + Math.round(rng() * 500)
            : 0;

  return {
    archetypeId,
    substate: 'normal',
    nextActionAtMs: nowMs + initialDelay,
    substateEndsAtMs: 0,
    lockedAngle: 0,
    lockedTargetX: 0,
    lockedTargetY: 0,
    orbitSign: rng() < 0.5 ? 1 : -1,
  };
}

export interface EnemyStepInput {
  nowMs: number;
  uid: number;
  enemyX: number;
  enemyY: number;
  playerX: number;
  playerY: number;
  worldSize: number;
}

export type EnemyActionEvent =
  | { type: 'archer_telegraph'; angle: number; durationMs: number }
  | { type: 'archer_fire'; angle: number; speed: number }
  | { type: 'monk_telegraph'; x: number; y: number; radius: number; durationMs: number }
  | { type: 'monk_slam'; x: number; y: number; radius: number; damageMultiplier: number }
  | { type: 'ghost_vanish'; destX: number; destY: number; durationMs: number }
  | { type: 'ghost_reappear'; destX: number; destY: number }
  | { type: 'crow_telegraph'; durationMs: number }
  | { type: 'crow_apply_mark'; durationMs: number };

export interface EnemyStepResult {
  moveAngle: number;
  speedMultiplier: number;
  alpha: number;
  animState: 'walk' | 'idle' | 'attack' | 'special';
  events: EnemyActionEvent[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function stepEnemyBehavior(
  state: EnemyBehaviorState,
  input: EnemyStepInput
): EnemyStepResult {
  const { nowMs, uid, enemyX, enemyY, playerX, playerY, worldSize } = input;
  const dx = playerX - enemyX;
  const dy = playerY - enemyY;
  const dist = Math.hypot(dx, dy);
  const angleToPlayer = Math.atan2(dy, dx);
  const events: EnemyActionEvent[] = [];

  switch (state.archetypeId) {
    case 'archer': {
      if (state.substate === 'telegraph') {
        if (nowMs >= state.substateEndsAtMs) {
          state.substate = 'normal';
          state.nextActionAtMs = nowMs + ARCHER_COOLDOWN_MS;
          events.push({
            type: 'archer_fire',
            angle: state.lockedAngle,
            speed: ARCHER_ARROW_SPEED,
          });
          return {
            moveAngle: angleToPlayer,
            speedMultiplier: 0,
            alpha: 1,
            animState: 'attack',
            events,
          };
        }
        return {
          moveAngle: state.lockedAngle,
          speedMultiplier: 0,
          alpha: 1,
          animState: 'attack',
          events,
        };
      }

      if (
        dist >= ARCHER_IDEAL_MIN_DIST * 0.85 &&
        dist <= ARCHER_IDEAL_MAX_DIST + 45 &&
        nowMs >= state.nextActionAtMs
      ) {
        state.substate = 'telegraph';
        state.substateEndsAtMs = nowMs + ARCHER_TELEGRAPH_MS;
        state.lockedAngle = angleToPlayer;
        events.push({
          type: 'archer_telegraph',
          angle: angleToPlayer,
          durationMs: ARCHER_TELEGRAPH_MS,
        });
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 0,
          alpha: 1,
          animState: 'attack',
          events,
        };
      }

      if (dist < ARCHER_IDEAL_MIN_DIST) {
        return {
          moveAngle: angleToPlayer + Math.PI,
          speedMultiplier: 0.78,
          alpha: 1,
          animState: 'walk',
          events,
        };
      }
      if (dist > ARCHER_IDEAL_MAX_DIST) {
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 1,
          alpha: 1,
          animState: 'walk',
          events,
        };
      }
      // Strafe inside ideal band
      return {
        moveAngle: angleToPlayer + state.orbitSign * (Math.PI / 2),
        speedMultiplier: 0.45,
        alpha: 1,
        animState: 'walk',
        events,
      };
    }

    case 'stone_fist_monk': {
      if (state.substate === 'telegraph') {
        if (nowMs >= state.substateEndsAtMs) {
          state.substate = 'normal';
          state.nextActionAtMs = nowMs + MONK_SLAM_COOLDOWN_MS;
          events.push({
            type: 'monk_slam',
            x: state.lockedTargetX,
            y: state.lockedTargetY,
            radius: MONK_SLAM_RADIUS,
            damageMultiplier: MONK_SLAM_DAMAGE_MULT,
          });
          return {
            moveAngle: angleToPlayer,
            speedMultiplier: 0,
            alpha: 1,
            animState: 'attack',
            events,
          };
        }
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 0,
          alpha: 1,
          animState: 'attack',
          events,
        };
      }

      if (dist <= MONK_SLAM_TRIGGER_DIST && nowMs >= state.nextActionAtMs) {
        state.substate = 'telegraph';
        state.substateEndsAtMs = nowMs + MONK_SLAM_TELEGRAPH_MS;
        state.lockedTargetX = enemyX;
        state.lockedTargetY = enemyY;
        events.push({
          type: 'monk_telegraph',
          x: enemyX,
          y: enemyY,
          radius: MONK_SLAM_RADIUS,
          durationMs: MONK_SLAM_TELEGRAPH_MS,
        });
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 0,
          alpha: 1,
          animState: 'attack',
          events,
        };
      }

      return {
        moveAngle: angleToPlayer,
        speedMultiplier: 1,
        alpha: 1,
        animState: 'walk',
        events,
      };
    }

    case 'ghost': {
      if (state.substate === 'phasing') {
        if (nowMs >= state.substateEndsAtMs) {
          state.substate = 'normal';
          state.nextActionAtMs = nowMs + GHOST_COOLDOWN_MS;
          events.push({
            type: 'ghost_reappear',
            destX: state.lockedTargetX,
            destY: state.lockedTargetY,
          });
          return {
            moveAngle: angleToPlayer,
            speedMultiplier: 1.25,
            alpha: 1,
            animState: 'attack',
            events,
          };
        }
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 0.2,
          alpha: 0.25,
          animState: 'idle',
          events,
        };
      }

      if (
        dist >= GHOST_AMBUSH_MIN_DIST &&
        dist <= GHOST_AMBUSH_MAX_DIST &&
        nowMs >= state.nextActionAtMs
      ) {
        const pad = 50;
        const maxCoord = Math.max(pad + 1, worldSize - pad);
        const flankAngle = angleToPlayer + Math.PI + state.orbitSign * 0.45;
        const destX = clamp(playerX + Math.cos(flankAngle) * GHOST_BLINK_OFFSET, pad, maxCoord);
        const destY = clamp(playerY + Math.sin(flankAngle) * GHOST_BLINK_OFFSET, pad, maxCoord);
        state.substate = 'phasing';
        state.substateEndsAtMs = nowMs + GHOST_PHASE_MS;
        state.lockedTargetX = destX;
        state.lockedTargetY = destY;
        events.push({
          type: 'ghost_vanish',
          destX,
          destY,
          durationMs: GHOST_PHASE_MS,
        });
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 0.2,
          alpha: 0.25,
          animState: 'idle',
          events,
        };
      }

      // Spectral sinusoidal drift
      const driftAngle = angleToPlayer + Math.sin(nowMs * 0.0045 + uid) * 0.55;
      return {
        moveAngle: driftAngle,
        speedMultiplier: 1,
        alpha: 0.88,
        animState: 'walk',
        events,
      };
    }

    case 'crow': {
      if (state.substate === 'telegraph') {
        if (nowMs >= state.substateEndsAtMs) {
          state.substate = 'normal';
          state.nextActionAtMs = nowMs + CROW_MARK_COOLDOWN_MS;
          events.push({
            type: 'crow_apply_mark',
            durationMs: CROW_MARK_DURATION_MS,
          });
          return {
            moveAngle: angleToPlayer + state.orbitSign * (Math.PI / 2),
            speedMultiplier: 0.8,
            alpha: 1,
            animState: 'special',
            events,
          };
        }
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 0.2,
          alpha: 1,
          animState: 'special',
          events,
        };
      }

      if (dist <= CROW_MARK_TRIGGER_DIST && nowMs >= state.nextActionAtMs) {
        state.substate = 'telegraph';
        state.substateEndsAtMs = nowMs + CROW_MARK_TELEGRAPH_MS;
        events.push({
          type: 'crow_telegraph',
          durationMs: CROW_MARK_TELEGRAPH_MS,
        });
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 0.2,
          alpha: 1,
          animState: 'special',
          events,
        };
      }

      if (dist > CROW_ORBIT_MAX_DIST) {
        return {
          moveAngle: angleToPlayer,
          speedMultiplier: 1,
          alpha: 1,
          animState: 'walk',
          events,
        };
      }
      if (dist < CROW_ORBIT_MIN_DIST) {
        return {
          moveAngle: angleToPlayer + Math.PI * 0.75 * state.orbitSign,
          speedMultiplier: 0.9,
          alpha: 1,
          animState: 'walk',
          events,
        };
      }
      return {
        moveAngle: angleToPlayer + state.orbitSign * (Math.PI / 2),
        speedMultiplier: 0.9,
        alpha: 1,
        animState: 'walk',
        events,
      };
    }

    default: {
      return {
        moveAngle: angleToPlayer,
        speedMultiplier: 1,
        alpha: 1,
        animState: 'walk',
        events,
      };
    }
  }
}
