import { describe, expect, it } from 'vitest';
import { ENEMY_FULL_ART_MAP, resolveEnemyArt } from '../art';
import { ENEMY_ARCHETYPES } from '../config';
import {
  ARCHER_ARROW_SPEED,
  ARCHER_IDEAL_MAX_DIST,
  ARCHER_IDEAL_MIN_DIST,
  ARCHER_TELEGRAPH_MS,
  CROW_MARK_AFFECT_RADIUS,
  CROW_MARK_CHASE_SPEED_MULT,
  CROW_MARK_DURATION_MS,
  CROW_MARK_TELEGRAPH_MS,
  CrowMarkTracker,
  GHOST_PHASE_MS,
  MONK_SLAM_DAMAGE_MULT,
  MONK_SLAM_RADIUS,
  MONK_SLAM_TELEGRAPH_MS,
  createEnemyBehaviorState,
  stepEnemyBehavior,
} from '../enemies';

describe('Fase 4 — Novos Arquétipos de Inimigos (enemies.ts)', () => {
  it('Arqueiro Shinobi mantém distância ideal, recua quando perto e dispara flecha telegrafada', () => {
    const state = createEnemyBehaviorState('archer', 0, () => 0.1);

    // Too close -> retreats away from player
    const retreat = stepEnemyBehavior(state, {
      nowMs: 500,
      uid: 1,
      enemyX: 100,
      enemyY: 100,
      playerX: 150,
      playerY: 100,
      worldSize: 2000,
    });
    expect(Math.cos(retreat.moveAngle)).toBeLessThan(-0.9);
    expect(retreat.speedMultiplier).toBeGreaterThan(0);

    // Too far -> approaches player
    const approach = stepEnemyBehavior(state, {
      nowMs: 600,
      uid: 1,
      enemyX: 100,
      enemyY: 100,
      playerX: 100 + ARCHER_IDEAL_MAX_DIST + 120,
      playerY: 100,
      worldSize: 2000,
    });
    expect(Math.cos(approach.moveAngle)).toBeGreaterThan(0.9);

    // Ideal range & cooldown ready -> telegraph, then fire
    const idealDist = (ARCHER_IDEAL_MIN_DIST + ARCHER_IDEAL_MAX_DIST) / 2;
    const telegraph = stepEnemyBehavior(state, {
      nowMs: state.nextActionAtMs + 10,
      uid: 1,
      enemyX: 100,
      enemyY: 100,
      playerX: 100 + idealDist,
      playerY: 100,
      worldSize: 2000,
    });
    expect(telegraph.speedMultiplier).toBe(0);
    expect(telegraph.animState).toBe('attack');
    expect(telegraph.events).toHaveLength(1);
    expect(telegraph.events[0].type).toBe('archer_telegraph');

    const fire = stepEnemyBehavior(state, {
      nowMs: state.substateEndsAtMs + 1,
      uid: 1,
      enemyX: 100,
      enemyY: 100,
      playerX: 100 + idealDist,
      playerY: 100,
      worldSize: 2000,
    });
    expect(fire.events).toHaveLength(1);
    expect(fire.events[0]).toMatchObject({
      type: 'archer_fire',
      speed: ARCHER_ARROW_SPEED,
    });
    expect(state.substate).toBe('normal');
    expect(ARCHER_TELEGRAPH_MS).toBeGreaterThan(0);
  });

  it('Monge de Pedra é tanque lento e executa impacto pesado de curto alcance telegrafado', () => {
    expect(ENEMY_ARCHETYPES.stone_fist_monk.hp).toBeGreaterThan(ENEMY_ARCHETYPES.samurai.hp);
    expect(ENEMY_ARCHETYPES.stone_fist_monk.defense).toBeGreaterThan(ENEMY_ARCHETYPES.samurai.defense);
    expect(ENEMY_ARCHETYPES.stone_fist_monk.speed).toBeLessThan(ENEMY_ARCHETYPES.bandit.speed);

    const state = createEnemyBehaviorState('stone_fist_monk', 0, () => 0.2);

    const telegraph = stepEnemyBehavior(state, {
      nowMs: state.nextActionAtMs + 10,
      uid: 2,
      enemyX: 300,
      enemyY: 300,
      playerX: 350,
      playerY: 300,
      worldSize: 2000,
    });
    expect(telegraph.speedMultiplier).toBe(0);
    expect(telegraph.animState).toBe('attack');
    expect(telegraph.events[0]).toMatchObject({
      type: 'monk_telegraph',
      radius: MONK_SLAM_RADIUS,
      durationMs: MONK_SLAM_TELEGRAPH_MS,
    });

    const slam = stepEnemyBehavior(state, {
      nowMs: state.substateEndsAtMs + 1,
      uid: 2,
      enemyX: 300,
      enemyY: 300,
      playerX: 350,
      playerY: 300,
      worldSize: 2000,
    });
    expect(slam.events[0]).toMatchObject({
      type: 'monk_slam',
      radius: MONK_SLAM_RADIUS,
      damageMultiplier: MONK_SLAM_DAMAGE_MULT,
    });
    expect(state.substate).toBe('normal');
  });

  it('Espectro realiza emboscada com fase espectral e reaparecimento próximo ao jogador', () => {
    const state = createEnemyBehaviorState('ghost', 0, () => 0.3);

    const vanish = stepEnemyBehavior(state, {
      nowMs: state.nextActionAtMs + 10,
      uid: 3,
      enemyX: 400,
      enemyY: 400,
      playerX: 600,
      playerY: 400,
      worldSize: 2000,
    });
    expect(vanish.alpha).toBeLessThan(0.4);
    expect(vanish.events[0]).toMatchObject({
      type: 'ghost_vanish',
      durationMs: GHOST_PHASE_MS,
    });

    const reappear = stepEnemyBehavior(state, {
      nowMs: state.substateEndsAtMs + 1,
      uid: 3,
      enemyX: 400,
      enemyY: 400,
      playerX: 600,
      playerY: 400,
      worldSize: 2000,
    });
    expect(reappear.alpha).toBe(1);
    expect(reappear.events[0].type).toBe('ghost_reappear');
    if (reappear.events[0].type === 'ghost_reappear') {
      const dist = Math.hypot(reappear.events[0].destX - 600, reappear.events[0].destY - 400);
      expect(dist).toBeLessThan(120);
    }
    expect(state.substate).toBe('normal');
  });

  it('Corvo Espião aplica marca temporária que acelera perseguição de inimigos próximos', () => {
    const state = createEnemyBehaviorState('crow', 0, () => 0.4);
    const tracker = new CrowMarkTracker();

    expect(tracker.isMarked(1000)).toBe(false);
    expect(tracker.getEnemyChaseSpeedMultiplier(1000, 100)).toBe(1);

    const telegraph = stepEnemyBehavior(state, {
      nowMs: state.nextActionAtMs + 10,
      uid: 4,
      enemyX: 500,
      enemyY: 500,
      playerX: 660,
      playerY: 500,
      worldSize: 2000,
    });
    expect(telegraph.animState).toBe('special');
    expect(telegraph.events[0]).toMatchObject({
      type: 'crow_telegraph',
      durationMs: CROW_MARK_TELEGRAPH_MS,
    });

    const apply = stepEnemyBehavior(state, {
      nowMs: state.substateEndsAtMs + 1,
      uid: 4,
      enemyX: 500,
      enemyY: 500,
      playerX: 660,
      playerY: 500,
      worldSize: 2000,
    });
    expect(apply.events[0]).toMatchObject({
      type: 'crow_apply_mark',
      durationMs: CROW_MARK_DURATION_MS,
    });

    const tMark = state.substateEndsAtMs + 1;
    tracker.applyMark(tMark);
    expect(tracker.isMarked(tMark + 100)).toBe(true);
    expect(tracker.getEnemyChaseSpeedMultiplier(tMark + 100, CROW_MARK_AFFECT_RADIUS - 10)).toBe(
      CROW_MARK_CHASE_SPEED_MULT
    );
    expect(tracker.getEnemyChaseSpeedMultiplier(tMark + 100, CROW_MARK_AFFECT_RADIUS + 50)).toBe(1);
    expect(tracker.isMarked(tMark + CROW_MARK_DURATION_MS + 1)).toBe(false);
    expect(tracker.getEnemyChaseSpeedMultiplier(tMark + CROW_MARK_DURATION_MS + 1, 50)).toBe(1);
  });

  it('resolveEnemyArt usa spritesheets _full quando presentes e cai para fallback seguro quando ausentes', () => {
    const fullKeys = Object.values(ENEMY_FULL_ART_MAP)
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((s) => s.texture);

    const sceneWithFull = {
      textures: { exists: (k: string) => fullKeys.includes(k) },
    } as unknown as Phaser.Scene;

    const archerFull = resolveEnemyArt(sceneWithFull, 'archer', 'enemy_bandit');
    expect(archerFull.isFullSheet).toBe(true);
    expect(archerFull.texture).toBe('art_enemy_archer_full');
    expect(archerFull.attackAnim).toBe('art_enemy_archer_attack_down');

    const crowFull = resolveEnemyArt(sceneWithFull, 'crow', 'enemy_kunoichi');
    expect(crowFull.isFullSheet).toBe(true);
    expect(crowFull.texture).toBe('art_enemy_crow_full');
    expect(crowFull.specialAnim).toBe('art_enemy_crow_special');

    const sceneFallbackLegacy = {
      textures: { exists: (k: string) => k === 'art_enemy_archer' },
    } as unknown as Phaser.Scene;
    const archerLegacy = resolveEnemyArt(sceneFallbackLegacy, 'archer', 'enemy_bandit');
    expect(archerLegacy.isFullSheet).toBe(false);
    expect(archerLegacy.texture).toBe('art_enemy_archer');

    const sceneProceduralOnly = {
      textures: { exists: () => false },
    } as unknown as Phaser.Scene;
    const monkProc = resolveEnemyArt(sceneProceduralOnly, 'stone_fist_monk', 'enemy_samurai');
    expect(monkProc.isFullSheet).toBe(false);
    expect(monkProc.texture).toBe('enemy_samurai');
  });
});
