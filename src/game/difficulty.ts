import type { BossArchetypeId, BossAttackId } from './types';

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

export interface BossAttackSpec {
  id: BossAttackId;
  bossId: BossArchetypeId;
  name: string;
  telegraphMs: number;
  cooldownMs: number;
  damageMultiplier: number;
  accentColor: number;
  accentHex: string;
}

export const BOSS_SPECIAL_ATTACKS: Record<BossArchetypeId, readonly BossAttackSpec[]> = {
  oni_boss: [
    {
      id: 'oni_crimson_dash',
      bossId: 'oni_boss',
      name: 'Investida Carmesim',
      telegraphMs: 650,
      cooldownMs: 3600,
      damageMultiplier: 1.25,
      accentColor: 0xef4444,
      accentHex: '#ef4444',
    },
    {
      id: 'oni_seismic_slam',
      bossId: 'oni_boss',
      name: 'Impacto Sísmico',
      telegraphMs: 850,
      cooldownMs: 4000,
      damageMultiplier: 1.35,
      accentColor: 0xf97316,
      accentHex: '#f97316',
    },
    {
      id: 'oni_blade_fan',
      bossId: 'oni_boss',
      name: 'Leque de Lâminas',
      telegraphMs: 600,
      cooldownMs: 3400,
      damageMultiplier: 0.9,
      accentColor: 0xfbbf24,
      accentHex: '#fbbf24',
    },
    {
      id: 'oni_war_call',
      bossId: 'oni_boss',
      name: 'Grito de Guerra',
      telegraphMs: 800,
      cooldownMs: 4800,
      damageMultiplier: 1.15,
      accentColor: 0xdc2626,
      accentHex: '#dc2626',
    },
  ],
  rogue_cloak: [
    {
      id: 'genjutsu_orb_barrage',
      bossId: 'rogue_cloak',
      name: 'Barragem Ilusória',
      telegraphMs: 600,
      cooldownMs: 3300,
      damageMultiplier: 0.85,
      accentColor: 0xa855f7,
      accentHex: '#a855f7',
    },
    {
      id: 'genjutsu_nightmare_zones',
      bossId: 'rogue_cloak',
      name: 'Zonas de Pesadelo',
      telegraphMs: 900,
      cooldownMs: 3900,
      damageMultiplier: 1.25,
      accentColor: 0xc084fc,
      accentHex: '#c084fc',
    },
    {
      id: 'genjutsu_shadow_blink',
      bossId: 'rogue_cloak',
      name: 'Teleporte Sombrio',
      telegraphMs: 700,
      cooldownMs: 3700,
      damageMultiplier: 1.15,
      accentColor: 0xe11d48,
      accentHex: '#e11d48',
    },
    {
      id: 'genjutsu_mirror_beam',
      bossId: 'rogue_cloak',
      name: 'Espelho Carmesim',
      telegraphMs: 850,
      cooldownMs: 4200,
      damageMultiplier: 1.2,
      accentColor: 0xf43f5e,
      accentHex: '#f43f5e',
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
  const idx = Math.floor(rng() * candidates.length) % candidates.length;
  return candidates[idx];
}
