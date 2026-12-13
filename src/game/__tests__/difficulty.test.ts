import { describe, expect, it } from 'vitest';
import { ENEMY_ARCHETYPES, PLAYER_BASE } from '../config';
import {
  BOSS_SPECIAL_ATTACKS,
  applyEnemyDefense,
  computeDifficultyState,
  pickNextBossAttack,
} from '../difficulty';

describe('dificuldade progressiva, balanceamento inicial e chefes', () => {
  it('escala dificuldade progressivamente com tempo e nível do jogador', () => {
    const start = computeDifficultyState(0, 1);
    const mid = computeDifficultyState(120, 18);
    const late = computeDifficultyState(300, 50);

    expect(start.tier).toBe(1);
    expect(mid.tier).toBeGreaterThan(start.tier);
    expect(late.tier).toBeGreaterThan(mid.tier);

    expect(mid.hpScale).toBeGreaterThan(start.hpScale);
    expect(late.hpScale).toBeGreaterThan(mid.hpScale);
    expect(mid.damageScale).toBeGreaterThan(start.damageScale);
    expect(late.damageScale).toBeGreaterThan(mid.damageScale);
    expect(mid.speedScale).toBeGreaterThan(start.speedScale);
    expect(late.defenseBonus).toBeGreaterThan(start.defenseBonus);
    expect(late.packSize).toBeGreaterThan(start.packSize);
    expect(late.spawnIntervalMs).toBeLessThan(start.spawnIntervalMs);
    expect(late.maxEnemies).toBeGreaterThan(start.maxEnemies);
  });

  it('aplica defesa dos inimigos/chefes com teto seguro de 75% e mínimo de 1 de dano', () => {
    expect(applyEnemyDefense(100, 0)).toBe(100);
    expect(applyEnemyDefense(100, 0.35)).toBe(65);
    expect(applyEnemyDefense(100, 0.5)).toBe(50);
    expect(applyEnemyDefense(100, 0.95)).toBe(25);
    expect(applyEnemyDefense(1, 0.75)).toBe(1);
  });

  it('mantém player mais lento inicialmente e chefes com muita vida e defesa', () => {
    expect(PLAYER_BASE.moveSpeed).toBeLessThanOrEqual(165);
    expect(PLAYER_BASE.dodgeCooldownMs).toBeGreaterThanOrEqual(3600);

    expect(ENEMY_ARCHETYPES.oni_boss.hp).toBeGreaterThanOrEqual(2000);
    expect(ENEMY_ARCHETYPES.oni_boss.defense).toBeGreaterThanOrEqual(0.3);

    expect(ENEMY_ARCHETYPES.rogue_cloak.hp).toBeGreaterThanOrEqual(1500);
    expect(ENEMY_ARCHETYPES.rogue_cloak.defense).toBeGreaterThanOrEqual(0.25);
  });

  it('garante pelo menos 4 ataques especiais distintos por chefe e sem repetição imediata', () => {
    for (const bossId of ['oni_boss', 'rogue_cloak'] as const) {
      const attacks = BOSS_SPECIAL_ATTACKS[bossId];
      expect(attacks.length).toBeGreaterThanOrEqual(4);
      const uniqueIds = new Set(attacks.map((a) => a.id));
      expect(uniqueIds.size).toBe(attacks.length);

      const first = attacks[0];
      const next = pickNextBossAttack(bossId, first.id, () => 0);
      expect(next.id).not.toBe(first.id);
    }
  });
});
