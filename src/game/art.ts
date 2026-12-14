import type Phaser from 'phaser';
import type { BossArchetypeId, ElementId, EnemyArchetype, EnemyArchetypeId, SkillId } from './types';

/**
 * Icon frame indices in `art_jutsu_icons` (64x64 spritesheet, 0..15).
 * Order per docs/art-direction.md §5:
 * 0 fogo, 1 água, 2 terra, 3 raio, 4 vento, 5 taijutsu, 6 pergaminho ninjutsu,
 * 7 genjutsu, 8 kunai, 9 shuriken, 10 sapo, 11 corvo, 12 lobo,
 * 13 onigiri, 14 orbe de chakra, 15 baú.
 */
export const ELEMENT_ICON_FRAME: Record<ElementId, number> = {
  fogo: 0,
  agua: 1,
  terra: 2,
  raio: 3,
  vento: 4,
};

export const SKILL_ICON_FRAME: Record<SkillId, number> = {
  kunai: 8,
  taijutsu_kick: 5,
  genjutsu_aura: 7,
  ninjutsu_clone: 6,
  ninjutsu_fireball: 0,
  ninjutsu_water_wave: 1,
  ninjutsu_earth_spikes: 2,
  ninjutsu_lightning: 3,
  ninjutsu_wind_blade: 4,
  fusion_wood: 2,
  fusion_ice: 1,
  fusion_storm: 3,
  fusion_steam: 1,
  fusion_lava: 0,
  fusion_scorch: 0,
  fusion_plasma: 3,
  fusion_magnetism: 2,
  fusion_blast: 0,
  fusion_electric_typhoon: 4,
  taijutsu_meteor_heel: 5,
  genjutsu_pale_moon: 7,
  fire_solar_crown: 0,
  water_leviathan: 1,
  earth_avalanche: 2,
  lightning_judgment: 3,
  wind_thousand_cuts: 4,
  triple_dust: 2,
  triple_glacial_cyclone: 1,
  triple_tectonic_eruption: 0,
  triple_seismic_meteor: 3,
  triple_phoenix_bolt: 0,
  triple_boiling_tempest: 3,
  triple_scalding_mist: 1,
  triple_frozen_forest: 1,
  triple_storm_swamp: 3,
  triple_iron_tempest: 4,
  passive_vitality: 13,
  passive_shadow_step: 9,
  passive_magnet: 14,
  passive_quick_seals: 6,
  special_substitution: 6,
  summon_toad: 10,
  summon_serpent: 12,
  eye_crimson: 7,
  eye_mist: 7,
  eye_astral: 7,
  forbidden_eight_gates: 5,
  forbidden_reaper_seal: 15,
};

export interface CharacterArtSpec {
  texture: string;
  anim: string;
  originX: number;
  originY: number;
  isBoss?: boolean;
}

export const ENEMY_ART_MAP: Record<EnemyArchetype['id'], CharacterArtSpec> = {
  bandit: {
    texture: 'art_enemy_ronin',
    anim: 'art_enemy_ronin_move',
    originX: 0.5,
    originY: 44 / 48,
  },
  kunoichi: {
    texture: 'art_enemy_kunoichi',
    anim: 'art_enemy_kunoichi_move',
    originX: 0.5,
    originY: 44 / 48,
  },
  samurai: {
    texture: 'art_enemy_samurai',
    anim: 'art_enemy_samurai_move',
    originX: 0.5,
    originY: 44 / 48,
  },
  archer: {
    texture: 'art_enemy_archer',
    anim: 'art_enemy_archer_move',
    originX: 0.5,
    originY: 44 / 48,
  },
  stone_fist_monk: {
    texture: 'art_enemy_stone_fist_monk',
    anim: 'art_enemy_stone_fist_monk_move',
    originX: 0.5,
    originY: 44 / 48,
  },
  ghost: {
    texture: 'art_enemy_ghost',
    anim: 'art_enemy_ghost_drift',
    originX: 0.5,
    originY: 44 / 48,
  },
  crow: {
    texture: 'art_enemy_crow_full',
    anim: 'art_enemy_crow_walk_down',
    originX: 0.5,
    originY: 0.625,
  },
  oni_boss: {
    texture: 'art_boss_oni_samurai',
    anim: 'art_boss_oni_samurai_ready',
    originX: 0.5,
    originY: 81 / 88,
    isBoss: true,
  },
  rogue_cloak: {
    texture: 'art_boss_genjutsu_master',
    anim: 'art_boss_genjutsu_master_float',
    originX: 0.5,
    originY: 81 / 88,
    isBoss: true,
  },
};

export interface BossFullArtSpec {
  texture: string;
  idleAnim: string;
  attackAnim: string;
  specialAnim: string;
  hitAnim: string;
  deathAnim: string;
  fallbackTexture: string;
  fallbackIdleAnim: string;
  fallbackAttackAnim: string;
  originX: number;
  originY: number;
}

export const BOSS_FULL_ART_MAP: Record<BossArchetypeId, BossFullArtSpec> = {
  oni_boss: {
    texture: 'art_boss_oni_samurai_full',
    idleAnim: 'art_boss_oni_samurai_idle',
    attackAnim: 'art_boss_oni_samurai_attack_sword',
    specialAnim: 'art_boss_oni_samurai_special_slam',
    hitAnim: 'art_boss_oni_samurai_hit',
    deathAnim: 'art_boss_oni_samurai_death',
    fallbackTexture: 'art_boss_oni_samurai',
    fallbackIdleAnim: 'art_boss_oni_samurai_ready',
    fallbackAttackAnim: 'art_boss_oni_samurai_attack',
    originX: 0.5,
    originY: 81 / 88,
  },
  rogue_cloak: {
    texture: 'art_boss_genjutsu_master_full',
    idleAnim: 'art_boss_genjutsu_master_idle',
    attackAnim: 'art_boss_genjutsu_master_attack_barrage',
    specialAnim: 'art_boss_genjutsu_master_special_teleport',
    hitAnim: 'art_boss_genjutsu_master_hit',
    deathAnim: 'art_boss_genjutsu_master_death',
    fallbackTexture: 'art_boss_genjutsu_master',
    fallbackIdleAnim: 'art_boss_genjutsu_master_float',
    fallbackAttackAnim: 'art_boss_genjutsu_master_cast',
    originX: 0.5,
    originY: 81 / 88,
  },
};

export interface ResolvedBossArt {
  isFullSheet: boolean;
  texture: string;
  idleAnim: string;
  attackAnim: string;
  specialAnim: string;
  hitAnim: string | null;
  deathAnim: string | null;
  originX: number;
  originY: number;
}

export function resolveBossArt(
  scene: Phaser.Scene,
  bossId: BossArchetypeId,
  proceduralFallbackKey: string
): ResolvedBossArt {
  const spec = BOSS_FULL_ART_MAP[bossId];
  if (scene.textures.exists(spec.texture)) {
    return {
      isFullSheet: true,
      texture: spec.texture,
      idleAnim: spec.idleAnim,
      attackAnim: spec.attackAnim,
      specialAnim: spec.specialAnim,
      hitAnim: spec.hitAnim,
      deathAnim: spec.deathAnim,
      originX: spec.originX,
      originY: spec.originY,
    };
  }
  const tex = resolveTextureKey(scene, spec.fallbackTexture, proceduralFallbackKey);
  return {
    isFullSheet: false,
    texture: tex,
    idleAnim: spec.fallbackIdleAnim,
    attackAnim: spec.fallbackAttackAnim,
    specialAnim: spec.fallbackAttackAnim,
    hitAnim: null,
    deathAnim: null,
    originX: spec.originX,
    originY: spec.originY,
  };
}

export interface EnemyFullArtSpec {
  texture: string;
  idleAnim: string;
  walkAnim: string;
  walkRightAnim?: string;
  walkUpAnim?: string;
  attackAnim?: string;
  specialAnim?: string;
  fallbackTexture: string;
  fallbackAnim: string;
  originX: number;
  originY: number;
}

export const ENEMY_FULL_ART_MAP: Partial<Record<EnemyArchetypeId, EnemyFullArtSpec>> = {
  bandit: {
    texture: 'art_enemy_ronin_full',
    idleAnim: 'art_enemy_ronin_idle_down',
    walkAnim: 'art_enemy_ronin_walk_down',
    walkRightAnim: 'art_enemy_ronin_walk_right',
    walkUpAnim: 'art_enemy_ronin_walk_up',
    fallbackTexture: 'art_enemy_ronin',
    fallbackAnim: 'art_enemy_ronin_move',
    originX: 0.5,
    originY: 44 / 48,
  },
  archer: {
    texture: 'art_enemy_archer_full',
    idleAnim: 'art_enemy_archer_idle_down',
    walkAnim: 'art_enemy_archer_walk_down',
    attackAnim: 'art_enemy_archer_attack_down',
    fallbackTexture: 'art_enemy_archer',
    fallbackAnim: 'art_enemy_archer_move',
    originX: 0.5,
    originY: 44 / 48,
  },
  stone_fist_monk: {
    texture: 'art_enemy_stone_fist_monk_full',
    idleAnim: 'art_enemy_stone_fist_monk_idle_down',
    walkAnim: 'art_enemy_stone_fist_monk_walk_down',
    attackAnim: 'art_enemy_stone_fist_monk_attack_down',
    fallbackTexture: 'art_enemy_stone_fist_monk',
    fallbackAnim: 'art_enemy_stone_fist_monk_move',
    originX: 0.5,
    originY: 44 / 48,
  },
  ghost: {
    texture: 'art_enemy_ghost_full',
    idleAnim: 'art_enemy_ghost_idle_down',
    walkAnim: 'art_enemy_ghost_walk_down',
    attackAnim: 'art_enemy_ghost_attack_down',
    fallbackTexture: 'art_enemy_ghost',
    fallbackAnim: 'art_enemy_ghost_drift',
    originX: 0.5,
    originY: 44 / 48,
  },
  crow: {
    texture: 'art_enemy_crow_full',
    idleAnim: 'art_enemy_crow_idle_down',
    walkAnim: 'art_enemy_crow_walk_down',
    specialAnim: 'art_enemy_crow_special',
    fallbackTexture: 'art_summon_crow',
    fallbackAnim: 'art_summon_crow_fly',
    originX: 0.5,
    originY: 0.625,
  },
};

export interface ResolvedEnemyArt {
  isFullSheet: boolean;
  texture: string;
  idleAnim: string;
  walkAnim: string;
  walkRightAnim: string | null;
  walkUpAnim: string | null;
  attackAnim: string | null;
  specialAnim: string | null;
  originX: number;
  originY: number;
}

export function resolveEnemyArt(
  scene: Phaser.Scene,
  enemyId: EnemyArchetypeId,
  proceduralFallbackKey: string
): ResolvedEnemyArt {
  const full = ENEMY_FULL_ART_MAP[enemyId];
  if (full && scene.textures.exists(full.texture)) {
    return {
      isFullSheet: true,
      texture: full.texture,
      idleAnim: full.idleAnim,
      walkAnim: full.walkAnim,
      walkRightAnim: full.walkRightAnim ?? null,
      walkUpAnim: full.walkUpAnim ?? null,
      attackAnim: full.attackAnim ?? null,
      specialAnim: full.specialAnim ?? null,
      originX: full.originX,
      originY: full.originY,
    };
  }
  const legacy = ENEMY_ART_MAP[enemyId];
  const fallbackTex = full ? full.fallbackTexture : legacy.texture;
  const fallbackAnim = full ? full.fallbackAnim : legacy.anim;
  const tex = resolveTextureKey(scene, fallbackTex, proceduralFallbackKey);
  return {
    isFullSheet: false,
    texture: tex,
    idleAnim: fallbackAnim,
    walkAnim: fallbackAnim,
    walkRightAnim: null,
    walkUpAnim: null,
    attackAnim: null,
    specialAnim: null,
    originX: legacy.originX,
    originY: legacy.originY,
  };
}

export const PICKUP_ART_MAP: Record<'xp' | 'heal' | 'sealed_scroll', { art: string; fallback: string }> = {
  xp: { art: 'art_pickup_chakra_orb', fallback: 'pickup_xp' },
  heal: { art: 'art_pickup_onigiri', fallback: 'pickup_heal' },
  sealed_scroll: { art: 'art_pickup_chest', fallback: 'pickup_scroll' },
};

export const VILLAGE_DECOR_PROPS = [
  'art_prop_pine_large',
  'art_prop_pine_small',
  'art_prop_maple_red',
  'art_prop_maple_orange',
  'art_prop_stone_lantern',
  'art_prop_lit_lantern_1',
  'art_prop_rock_cluster',
  'art_prop_rock_moss',
  'art_prop_grass_tuft',
  'art_prop_pebbles',
  'art_prop_training_dummy_tall',
  'art_prop_bamboo_fence',
] as const;

export function getElementIconFrame(element: ElementId): number {
  return ELEMENT_ICON_FRAME[element];
}

export function getSkillIconFrame(skill: SkillId): number {
  return SKILL_ICON_FRAME[skill];
}

export function resolveTextureKey(scene: Phaser.Scene, artKey: string, fallbackKey: string): string {
  return scene.textures.exists(artKey) ? artKey : fallbackKey;
}

export interface PlayerAnimInput {
  isDodging: boolean;
  isAttacking: boolean;
  isMoving: boolean;
  moveX: number;
  moveY: number;
  dodgeDirX: number;
  attackFlipX: boolean;
  lastMoveDirX: number;
  lastMoveDirY: number;
}

export interface PlayerAnimDecision {
  anim:
    | 'art_shinobi_dash'
    | 'art_shinobi_attack'
    | 'art_shinobi_run_right'
    | 'art_shinobi_run_up'
    | 'art_shinobi_run_down'
    | 'art_shinobi_idle_down';
  flipX: boolean;
}

/**
 * Resolves the protagonist's sprite animation and horizontal flip state.
 * Priority: dash > attack/cast > 8-frame directional run > blue-outfit idle_down
 * (avoiding legacy art_shinobi_idle_right / art_shinobi_idle_up frames until new directional idles arrive).
 */
export function resolvePlayerAnimState(input: PlayerAnimInput): PlayerAnimDecision {
  if (input.isDodging) {
    const dirX = input.dodgeDirX !== 0 ? input.dodgeDirX : input.lastMoveDirX;
    return { anim: 'art_shinobi_dash', flipX: dirX < 0 };
  }

  if (input.isAttacking) {
    return { anim: 'art_shinobi_attack', flipX: input.attackFlipX };
  }

  if (input.isMoving) {
    if (Math.abs(input.moveX) >= Math.abs(input.moveY)) {
      return { anim: 'art_shinobi_run_right', flipX: input.moveX < 0 };
    }
    return {
      anim: input.moveY < 0 ? 'art_shinobi_run_up' : 'art_shinobi_run_down',
      flipX: false,
    };
  }

  return { anim: 'art_shinobi_idle_down', flipX: false };
}

export function playAnimSafe(
  sprite: Phaser.GameObjects.Sprite,
  animKey: string,
  ignoreIfPlaying = true
): void {
  const anim = sprite.scene.anims.get(animKey);
  if (!anim || anim.frames.length === 0) return;
  if (sprite.texture.key !== anim.frames[0].textureKey) return;
  if (ignoreIfPlaying && sprite.anims.currentAnim?.key === animKey && sprite.anims.isPlaying) return;
  sprite.play(animKey, ignoreIfPlaying);
}

export function spawnArtVfx(
  scene: Phaser.Scene,
  textureKey: string,
  animKey: string,
  x: number,
  y: number,
  opts: { scale?: number; rotation?: number; depth?: number; alpha?: number; tint?: number } = {}
): Phaser.GameObjects.Sprite | null {
  const anim = scene.anims.get(animKey);
  if (!scene.textures.exists(textureKey) || !anim || anim.frames.length === 0) {
    return null;
  }
  const fx = scene.add
    .sprite(x, y, textureKey)
    .setDepth(opts.depth ?? 15)
    .setScale((opts.scale ?? 1.25) / 2)
    .setRotation(opts.rotation ?? 0)
    .setAlpha(opts.alpha ?? 1);
  if (opts.tint !== undefined) fx.setTint(opts.tint);
  fx.play(animKey);
  fx.once('animationcomplete', () => {
    if (fx.active) fx.destroy();
  });
  return fx;
}
