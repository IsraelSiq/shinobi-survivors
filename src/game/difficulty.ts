export interface DifficultyState {
  /** Progressive difficulty tier (1..10). */
  tier: number;
  /** Human-readable tier label for HUD. */
  tierLabel: string;
  /** Multiplier applied to enemy base HP. */
  hpScale: number;
  /** Multiplier applied to enemy base damage. */
  damageScale: number;
  /** Multiplier applied to enemy base movement speed. */
  speedScale: number;
  /** Additional defense ratio gained by enemies/bosses in later waves. */
  defenseBonus: number;
  /** Maximum simultaneous active enemies on the arena. */
  maxEnemies: number;
  /** Delay in milliseconds between wave spawns. */
  spawnIntervalMs: number;
  /** Number of enemies spawned per wave tick. */
  packSize: number;
  /** Spawn budget available per wave tick (consumed by archetype costs). */
  waveBudget: number;
  /** Probability weight for Samurai spawns once unlocked. */
  samuraiChance: number;
  /** Probability weight for Kunoichi spawns once unlocked. */
  kunoichiChance: number;
}

const TIER_LABELS = [
  'Patrulha',
  'Emboscada',
  'Cerco',
  'Invasão',
  'Guerra',
  'Assalto Elite',
  'Fúria Shinobi',
  'Caos Elemental',
  'Calamidade',
  'Apocalipse',
] as const;

export function computeDifficultyState(elapsedSec: number, playerLevel: number): DifficultyState {
  const sec = Math.max(0, elapsedSec);
  const lvl = Math.max(1, playerLevel);

  const tier = Math.min(10, 1 + Math.floor(sec / 45) + Math.floor((lvl - 1) / 15));
  const tierLabel = TIER_LABELS[Math.min(TIER_LABELS.length - 1, tier - 1)];

  // Smooth progressive non-linear HP curve so late-game waves stay threatening
  const hpScale = Number(
    (1 + sec / 55 + Math.pow(sec / 160, 1.55) + (lvl - 1) * 0.045).toFixed(3)
  );
  const damageScale = Number(
    (1 + sec / 140 + (lvl - 1) * 0.018).toFixed(3)
  );
  const speedScale = Number(
    Math.min(1.55, 1 + sec / 300 + (lvl - 1) * 0.004).toFixed(3)
  );
  const defenseBonus = Number(
    Math.min(0.22, Math.floor(sec / 75) * 0.04).toFixed(3)
  );

  const maxEnemies = Math.min(165, 28 + Math.floor(sec * 1.25));
  const spawnIntervalMs = Math.max(170, Math.round(960 - sec * 6.6));
  const packSize =
    sec >= 180 ? 5 : sec >= 110 ? 4 : sec >= 60 ? 3 : sec >= 25 ? 2 : 1;
  const waveBudget = Math.max(1, packSize + Math.floor((tier - 1) * 0.85));

  const samuraiChance = sec > 30 ? Math.min(0.36, 0.16 + (sec - 30) / 420) : 0;
  const kunoichiChance = sec > 12 ? Math.min(0.42, 0.24 + (sec - 12) / 500) : 0;

  return {
    tier,
    tierLabel,
    hpScale,
    damageScale,
    speedScale,
    defenseBonus,
    maxEnemies,
    spawnIntervalMs,
    packSize,
    waveBudget,
    samuraiChance,
    kunoichiChance,
  };
}

/**
 * Applies enemy defense damage reduction, clamped to [0, 0.75], ensuring at least 1 damage.
 */
export function applyEnemyDefense(rawDamage: number, defense: number): number {
  const clamped = Math.max(0, Math.min(0.75, defense));
  return Math.max(1, Math.round(rawDamage * (1 - clamped)));
}

export {
  BOSS_SPECIAL_ATTACKS,
  pickNextBossAttack,
  type BossAttackSpec,
} from './bosses';
