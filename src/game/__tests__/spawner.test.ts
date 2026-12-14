import { describe, expect, it } from 'vitest';
import { computeDifficultyState } from '../difficulty';
import { createSeededRng } from '../events';
import {
  SPAWN_ARCHETYPE_SPECS,
  SPAWN_STAGE_DEFINITIONS,
  countActiveByCategory,
  getCategoryPerWaveCap,
  getCategorySimultaneousCap,
  getSpawnStage,
  getUnlockedArchetypes,
  planWaveSpawns,
  type CommonEnemyArchetypeId,
} from '../spawner';

describe('Fase 5 — Introdução Gradual e Orçamento de Spawn (spawner.ts)', () => {
  it('avança pelas 6 etapas de introdução gradual sem liberar arquétipos avançados antes da hora', () => {
    expect(SPAWN_STAGE_DEFINITIONS).toHaveLength(6);

    expect(getSpawnStage(0)).toBe(1);
    expect(getUnlockedArchetypes(20)).toEqual(['bandit', 'kunoichi', 'samurai']);

    expect(getSpawnStage(45)).toBe(2);
    expect(getUnlockedArchetypes(50)).toContain('archer');
    expect(getUnlockedArchetypes(50)).not.toContain('stone_fist_monk');

    // Archer can debut between 45s and 60s even when waveBudget === 2
    const rngDebut = createSeededRng(4545);
    const diffDebut = computeDifficultyState(48, 5);
    let sawArcherAtDebut = false;
    for (let i = 0; i < 60; i++) {
      const plan = planWaveSpawns({
        elapsedSec: 48,
        difficulty: diffDebut,
        activeCount: 6,
        activeByCategory: {},
        rng: rngDebut,
      });
      if (plan.spawns.includes('archer')) {
        sawArcherAtDebut = true;
        break;
      }
    }
    expect(sawArcherAtDebut).toBe(true);

    expect(getSpawnStage(90)).toBe(3);
    expect(getUnlockedArchetypes(100)).toContain('stone_fist_monk');
    expect(getUnlockedArchetypes(100)).not.toContain('ghost');

    expect(getSpawnStage(135)).toBe(4);
    expect(getUnlockedArchetypes(150)).toContain('ghost');
    expect(getUnlockedArchetypes(150)).not.toContain('crow');

    expect(getSpawnStage(180)).toBe(5);
    expect(getUnlockedArchetypes(190)).toContain('crow');

    expect(getSpawnStage(225)).toBe(6);
    expect(getUnlockedArchetypes(240)).toHaveLength(7);
  });

  it('nunca gera arquétipos avançados na Etapa 1 e preserva shinobis básicos em todas as etapas', () => {
    const rng = createSeededRng(1001);
    const diff1 = computeDifficultyState(20, 3);
    for (let i = 0; i < 60; i++) {
      const plan = planWaveSpawns({
        elapsedSec: 20,
        difficulty: diff1,
        activeCount: 5,
        activeByCategory: {},
        rng,
      });
      expect(plan.stage).toBe(1);
      for (const id of plan.spawns) {
        expect(SPAWN_ARCHETYPE_SPECS[id].unlockStage).toBe(1);
      }
    }

    // Stage 6 combined compositions still keep basic shinobis as the backbone
    const rng6 = createSeededRng(1006);
    const diff6 = computeDifficultyState(260, 40);
    let basicCount = 0;
    let totalCount = 0;
    const seen = new Set<CommonEnemyArchetypeId>();
    for (let i = 0; i < 120; i++) {
      const plan = planWaveSpawns({
        elapsedSec: 260,
        difficulty: diff6,
        activeCount: 20,
        activeByCategory: {},
        rng: rng6,
      });
      for (const id of plan.spawns) {
        seen.add(id);
        totalCount += 1;
        if (SPAWN_ARCHETYPE_SPECS[id].category === 'basic') basicCount += 1;
      }
    }
    expect(basicCount / totalCount).toBeGreaterThan(0.5);
    expect(seen.has('archer')).toBe(true);
    expect(seen.has('stone_fist_monk')).toBe(true);
    expect(seen.has('ghost')).toBe(true);
    expect(seen.has('crow')).toBe(true);

    // Multi-unit waves never consist solely of specialists
    const rngNoAllSpec = createSeededRng(4001);
    for (let i = 0; i < 60; i++) {
      const plan = planWaveSpawns({
        elapsedSec: 240,
        difficulty: diff6,
        activeCount: 10,
        activeByCategory: {},
        rng: rngNoAllSpec,
        budgetOverride: 5,
      });
      if (plan.spawns.length >= 2) {
        const hasBasic = plan.spawns.some((id) => SPAWN_ARCHETYPE_SPECS[id].category === 'basic');
        expect(hasBasic).toBe(true);
      }
    }
  });

  it('respeita rigorosamente o orçamento de spawn (custo total <= budgetTotal)', () => {
    const rng = createSeededRng(2001);
    const diff = computeDifficultyState(240, 35);

    for (const budget of [1, 3, 5, 8, 12]) {
      for (let i = 0; i < 25; i++) {
        const plan = planWaveSpawns({
          elapsedSec: 240,
          difficulty: diff,
          activeCount: 10,
          activeByCategory: {},
          rng,
          budgetOverride: budget,
        });
        const actualCost = plan.spawns.reduce(
          (sum, id) => sum + SPAWN_ARCHETYPE_SPECS[id].cost,
          0
        );
        expect(plan.budgetSpent).toBe(actualCost);
        expect(actualCost).toBeLessThanOrEqual(budget);
        expect(actualCost).toBeGreaterThan(0);
      }
    }
  });

  it('impõe tetos simultâneos e por onda para ranged, tank, ambusher e support', () => {
    // At debut tier, each specialist starts at its exact base simultaneous cap
    expect(getCategorySimultaneousCap('ranged', 2)).toBe(2);
    expect(getCategorySimultaneousCap('tank', 3)).toBe(1);
    expect(getCategorySimultaneousCap('ambusher', 4)).toBe(1);
    expect(getCategorySimultaneousCap('support', 5)).toBe(1);

    const diff = computeDifficultyState(240, 35);
    const rangedCap = getCategorySimultaneousCap('ranged', diff.tier);
    const tankCap = getCategorySimultaneousCap('tank', diff.tier);
    const ambusherCap = getCategorySimultaneousCap('ambusher', diff.tier);
    const supportCap = getCategorySimultaneousCap('support', diff.tier);

    // When all specialist categories are already at their simultaneous cap, only basic shinobis spawn
    const rngFull = createSeededRng(3001);
    for (let i = 0; i < 40; i++) {
      const plan = planWaveSpawns({
        elapsedSec: 240,
        difficulty: diff,
        activeCount: 25,
        activeByCategory: {
          ranged: rangedCap,
          tank: tankCap,
          ambusher: ambusherCap,
          support: supportCap,
        },
        rng: rngFull,
        budgetOverride: 10,
      });
      expect(plan.spawns.length).toBeGreaterThan(0);
      for (const id of plan.spawns) {
        expect(SPAWN_ARCHETYPE_SPECS[id].category).toBe('basic');
      }
    }

    // Per-wave cap is never exceeded even with high budget
    const rngWave = createSeededRng(3002);
    const maxTankWave = getCategoryPerWaveCap('tank', diff.tier);
    const maxGhostWave = getCategoryPerWaveCap('ambusher', diff.tier);
    const maxCrowWave = getCategoryPerWaveCap('support', diff.tier);
    const maxRangedWave = getCategoryPerWaveCap('ranged', diff.tier);

    for (let i = 0; i < 80; i++) {
      const plan = planWaveSpawns({
        elapsedSec: 240,
        difficulty: diff,
        activeCount: 5,
        activeByCategory: {},
        rng: rngWave,
        budgetOverride: 14,
      });
      const counts = countActiveByCategory(plan.spawns);
      expect(counts.ranged).toBeLessThanOrEqual(maxRangedWave);
      expect(counts.tank).toBeLessThanOrEqual(maxTankWave);
      expect(counts.ambusher).toBeLessThanOrEqual(maxGhostWave);
      expect(counts.support).toBeLessThanOrEqual(maxCrowWave);
    }
  });

  it('respeita maxEnemies da dificuldade e retorna onda vazia quando arena está cheia', () => {
    const diff = computeDifficultyState(120, 15);
    const plan = planWaveSpawns({
      elapsedSec: 120,
      difficulty: diff,
      activeCount: diff.maxEnemies,
      activeByCategory: {},
      rng: () => 0.5,
    });
    expect(plan.spawns).toEqual([]);
    expect(plan.budgetSpent).toBe(0);
  });
});
