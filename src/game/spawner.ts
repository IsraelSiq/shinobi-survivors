import type { DifficultyState } from './difficulty';
import type { EnemyArchetypeId } from './types';

export type CommonEnemyArchetypeId = Exclude<EnemyArchetypeId, 'oni_boss' | 'rogue_cloak'>;

export type SpawnCategory = 'basic' | 'ranged' | 'tank' | 'ambusher' | 'support';

export type SpawnStage = 1 | 2 | 3 | 4 | 5 | 6;

export interface SpawnArchetypeSpec {
  id: CommonEnemyArchetypeId;
  category: SpawnCategory;
  cost: number;
  unlockStage: SpawnStage;
  /** Relative selection weight when unlocked. */
  baseWeight: number;
  /** Weight boost in Stage 6 combined formations. */
  stage6Weight: number;
}

export interface CategoryCapSpec {
  /** Base simultaneous cap when first unlocked. */
  baseSimultaneous: number;
  /** Baseline difficulty tier when this category first unlocks. */
  unlockTier: number;
  /** Extra simultaneous cap gained every `tierStep` difficulty tiers after unlockTier. */
  tierStep: number;
  /** Hard ceiling for simultaneous active enemies of this category. */
  maxSimultaneousCeiling: number;
  /** Maximum spawns of this category in a single wave tick. */
  maxPerWave: number;
  /** Optional higher per-wave cap at late tiers (>= 7). */
  lateMaxPerWave?: number;
}

export interface SpawnStageDefinition {
  stage: SpawnStage;
  label: string;
  minElapsedSec: number;
  /** Newly introduced archetype at this stage (if any). */
  introduced?: CommonEnemyArchetypeId;
}

/**
 * 6-stage gradual enemy introduction timeline.
 * Basic shinobis remain active across all stages as the wave backbone.
 */
export const SPAWN_STAGE_DEFINITIONS: readonly SpawnStageDefinition[] = [
  { stage: 1, label: 'Shinobis Básicos', minElapsedSec: 0 },
  { stage: 2, label: 'Arqueiros em Posição', minElapsedSec: 45, introduced: 'archer' },
  { stage: 3, label: 'Muralha de Pedra', minElapsedSec: 90, introduced: 'stone_fist_monk' },
  { stage: 4, label: 'Emboscada Espectral', minElapsedSec: 135, introduced: 'ghost' },
  { stage: 5, label: 'Olhos do Corvo', minElapsedSec: 180, introduced: 'crow' },
  { stage: 6, label: 'Formações Combinadas', minElapsedSec: 225 },
];

/**
 * Configurable spawn budget costs and weights per common enemy archetype.
 */
export const SPAWN_ARCHETYPE_SPECS: Record<CommonEnemyArchetypeId, SpawnArchetypeSpec> = {
  bandit: {
    id: 'bandit',
    category: 'basic',
    cost: 1,
    unlockStage: 1,
    baseWeight: 42,
    stage6Weight: 30,
  },
  kunoichi: {
    id: 'kunoichi',
    category: 'basic',
    cost: 1,
    unlockStage: 1,
    baseWeight: 26,
    stage6Weight: 22,
  },
  samurai: {
    id: 'samurai',
    category: 'basic',
    cost: 2,
    unlockStage: 1,
    baseWeight: 16,
    stage6Weight: 16,
  },
  archer: {
    id: 'archer',
    category: 'ranged',
    cost: 2,
    unlockStage: 2,
    baseWeight: 14,
    stage6Weight: 14,
  },
  stone_fist_monk: {
    id: 'stone_fist_monk',
    category: 'tank',
    cost: 3,
    unlockStage: 3,
    baseWeight: 10,
    stage6Weight: 11,
  },
  ghost: {
    id: 'ghost',
    category: 'ambusher',
    cost: 4,
    unlockStage: 4,
    baseWeight: 9,
    stage6Weight: 10,
  },
  crow: {
    id: 'crow',
    category: 'support',
    cost: 3,
    unlockStage: 5,
    baseWeight: 8,
    stage6Weight: 9,
  },
};

/**
 * Simultaneous and per-wave category caps to prevent unfair specialist spam.
 */
export const SPAWN_CATEGORY_CAPS: Record<Exclude<SpawnCategory, 'basic'>, CategoryCapSpec> = {
  ranged: {
    baseSimultaneous: 2,
    unlockTier: 2,
    tierStep: 2,
    maxSimultaneousCeiling: 6,
    maxPerWave: 1,
    lateMaxPerWave: 2,
  },
  tank: {
    baseSimultaneous: 1,
    unlockTier: 3,
    tierStep: 3,
    maxSimultaneousCeiling: 4,
    maxPerWave: 1,
  },
  ambusher: {
    baseSimultaneous: 1,
    unlockTier: 4,
    tierStep: 2,
    maxSimultaneousCeiling: 4,
    maxPerWave: 1,
  },
  support: {
    baseSimultaneous: 1,
    unlockTier: 5,
    tierStep: 2,
    maxSimultaneousCeiling: 3,
    maxPerWave: 1,
  },
};

export function getSpawnStage(elapsedSec: number): SpawnStage {
  const sec = Math.max(0, elapsedSec);
  let stage: SpawnStage = 1;
  for (const def of SPAWN_STAGE_DEFINITIONS) {
    if (sec >= def.minElapsedSec) {
      stage = def.stage;
    }
  }
  return stage;
}

export function getUnlockedArchetypes(elapsedSec: number): CommonEnemyArchetypeId[] {
  const stage = getSpawnStage(elapsedSec);
  return (Object.keys(SPAWN_ARCHETYPE_SPECS) as CommonEnemyArchetypeId[]).filter(
    (id) => SPAWN_ARCHETYPE_SPECS[id].unlockStage <= stage
  );
}

export function getCategorySimultaneousCap(
  category: Exclude<SpawnCategory, 'basic'>,
  difficultyTier: number
): number {
  const cap = SPAWN_CATEGORY_CAPS[category];
  const bonus = Math.floor(Math.max(0, difficultyTier - cap.unlockTier) / cap.tierStep);
  return Math.min(cap.maxSimultaneousCeiling, cap.baseSimultaneous + bonus);
}

export function getCategoryPerWaveCap(
  category: Exclude<SpawnCategory, 'basic'>,
  difficultyTier: number
): number {
  const cap = SPAWN_CATEGORY_CAPS[category];
  if (cap.lateMaxPerWave !== undefined && difficultyTier >= 7) {
    return cap.lateMaxPerWave;
  }
  return cap.maxPerWave;
}

export function countActiveByCategory(
  activeArchetypes: readonly EnemyArchetypeId[]
): Record<SpawnCategory, number> {
  const counts: Record<SpawnCategory, number> = {
    basic: 0,
    ranged: 0,
    tank: 0,
    ambusher: 0,
    support: 0,
  };
  for (const id of activeArchetypes) {
    if (id === 'oni_boss' || id === 'rogue_cloak') continue;
    const spec = SPAWN_ARCHETYPE_SPECS[id];
    if (spec) counts[spec.category] += 1;
  }
  return counts;
}

export interface WavePlanInput {
  elapsedSec: number;
  difficulty: DifficultyState;
  activeCount: number;
  activeByCategory: Partial<Record<SpawnCategory, number>>;
  rng: () => number;
  /** Optional budget override for testing or custom wave modifiers. */
  budgetOverride?: number;
}

export interface WavePlanResult {
  stage: SpawnStage;
  budgetTotal: number;
  budgetSpent: number;
  spawns: CommonEnemyArchetypeId[];
}

function getEffectiveWeight(
  spec: SpawnArchetypeSpec,
  stage: SpawnStage,
  elapsedSec: number,
  difficulty: DifficultyState
): number {
  if (spec.id === 'kunoichi' && difficulty.kunoichiChance <= 0 && elapsedSec < 12) {
    return 0;
  }
  if (spec.id === 'samurai' && difficulty.samuraiChance <= 0 && elapsedSec < 30) {
    return 0;
  }
  const base = stage === 6 ? spec.stage6Weight : spec.baseWeight;
  // Slightly highlight the newly introduced archetype during its introduction stage
  const stageDef = SPAWN_STAGE_DEFINITIONS[stage - 1];
  if (stageDef.introduced === spec.id) {
    return Math.round(base * 1.35);
  }
  return base;
}

/**
 * Plans a single wave tick using gradual introduction, spawn budget, and per-category caps.
 * Basic shinobis are always preserved as the wave backbone and safe fallback.
 */
export function planWaveSpawns(input: WavePlanInput): WavePlanResult {
  const { elapsedSec, difficulty, activeCount, activeByCategory, rng } = input;
  const stage = getSpawnStage(elapsedSec);
  const budgetTotal = Math.max(1, input.budgetOverride ?? difficulty.waveBudget);
  const availableSlots = Math.max(0, difficulty.maxEnemies - activeCount);

  if (availableSlots <= 0) {
    return { stage, budgetTotal, budgetSpent: 0, spawns: [] };
  }

  const unlocked = getUnlockedArchetypes(elapsedSec);
  const runningCategoryCounts: Record<SpawnCategory, number> = {
    basic: activeByCategory.basic ?? 0,
    ranged: activeByCategory.ranged ?? 0,
    tank: activeByCategory.tank ?? 0,
    ambusher: activeByCategory.ambusher ?? 0,
    support: activeByCategory.support ?? 0,
  };
  const waveCategoryCounts: Record<SpawnCategory, number> = {
    basic: 0,
    ranged: 0,
    tank: 0,
    ambusher: 0,
    support: 0,
  };

  const spawns: CommonEnemyArchetypeId[] = [];
  let remainingBudget = budgetTotal;
  const maxSpawnsThisWave = Math.min(availableSlots, Math.max(1, difficulty.packSize + 1));

  while (spawns.length < maxSpawnsThisWave && remainingBudget > 0) {
    // Keep basic shinobis as the backbone: first spawn in multi-enemy waves can be basic if budget is tight,
    // and whenever specialists reach their caps/budget, basics fill the remaining budget.
    const candidates: Array<{ spec: SpawnArchetypeSpec; weight: number }> = [];
    let totalWeight = 0;

    for (const id of unlocked) {
      const spec = SPAWN_ARCHETYPE_SPECS[id];
      if (spec.cost > remainingBudget) continue;

      if (spec.category !== 'basic') {
        const simCap = getCategorySimultaneousCap(spec.category, difficulty.tier);
        const waveCap = getCategoryPerWaveCap(spec.category, difficulty.tier);
        if (runningCategoryCounts[spec.category] >= simCap) continue;
        if (waveCategoryCounts[spec.category] >= waveCap) continue;
        // Preserve basic shinobi backbone: in multi-unit waves, never let specialists exhaust the wave
        // without at least 1 basic shinobi, and keep specialists <= basics once 2+ enemies are planned.
        const specialistsSoFar = spawns.length - waveCategoryCounts.basic;
        const wouldFinishWaveWithoutBasic =
          spawns.length >= 1 &&
          waveCategoryCounts.basic === 0 &&
          maxSpawnsThisWave >= 2 &&
          (spawns.length + 1 >= maxSpawnsThisWave || remainingBudget - spec.cost < 1);
        if (wouldFinishWaveWithoutBasic) continue;
        if (spawns.length >= 1 && specialistsSoFar >= Math.max(1, waveCategoryCounts.basic)) {
          continue;
        }
      }

      const weight = getEffectiveWeight(spec, stage, elapsedSec, difficulty);
      if (weight <= 0) continue;
      candidates.push({ spec, weight });
      totalWeight += weight;
    }

    if (candidates.length === 0 || totalWeight <= 0) break;

    let roll = rng() * totalWeight;
    let picked = candidates[candidates.length - 1].spec;
    for (const c of candidates) {
      roll -= c.weight;
      if (roll <= 0) {
        picked = c.spec;
        break;
      }
    }

    spawns.push(picked.id);
    remainingBudget -= picked.cost;
    runningCategoryCounts[picked.category] += 1;
    waveCategoryCounts[picked.category] += 1;
  }

  return {
    stage,
    budgetTotal,
    budgetSpent: budgetTotal - remainingBudget,
    spawns,
  };
}
