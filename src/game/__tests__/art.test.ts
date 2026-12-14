import { describe, expect, it } from 'vitest';
import animsJson from '../../../public/assets/anims.json';
import packJson from '../../../public/assets/pack.json';
import {
  BOSS_FULL_ART_MAP,
  ELEMENT_ICON_FRAME,
  ENEMY_ART_MAP,
  ENEMY_FULL_ART_MAP,
  PICKUP_ART_MAP,
  SKILL_ICON_FRAME,
  VILLAGE_DECOR_PROPS,
  getElementIconFrame,
  getSkillIconFrame,
  resolvePlayerAnimState,
} from '../art';
import { ELEMENT_DEFINITIONS, ENEMY_ARCHETYPES, SKILL_DEFINITIONS } from '../config';
import type { EnemyArchetype } from '../types';

const packKeys = new Set(packJson.art.files.map((f) => f.key));
const animKeys = new Set(animsJson.anims.map((a) => a.key));

describe('Gemini Art Pack Integration', () => {
  it('maps every element and skill to a valid art_jutsu_icons frame (0..15)', () => {
    expect(packKeys.has('art_jutsu_icons')).toBe(true);

    for (const el of ELEMENT_DEFINITIONS) {
      const frame = getElementIconFrame(el.id);
      expect(frame).toBe(ELEMENT_ICON_FRAME[el.id]);
      expect(frame).toBeGreaterThanOrEqual(0);
      expect(frame).toBeLessThanOrEqual(4);
    }

    for (const skill of SKILL_DEFINITIONS) {
      const frame = getSkillIconFrame(skill.id);
      expect(frame).toBe(SKILL_ICON_FRAME[skill.id]);
      expect(frame).toBeGreaterThanOrEqual(0);
      expect(frame).toBeLessThanOrEqual(15);
    }
  });

  it('references only valid pack.json textures and anims.json animations for enemies, pickups and village props', () => {
    for (const id of Object.keys(ENEMY_ARCHETYPES) as Array<EnemyArchetype['id']>) {
      const spec = ENEMY_ART_MAP[id];
      expect(spec).toBeDefined();
      expect(packKeys.has(spec.texture)).toBe(true);
      expect(animKeys.has(spec.anim)).toBe(true);
    }

    for (const pickup of Object.values(PICKUP_ART_MAP)) {
      expect(packKeys.has(pickup.art)).toBe(true);
    }

    for (const propKey of VILLAGE_DECOR_PROPS) {
      expect(packKeys.has(propKey)).toBe(true);
    }

    const requiredPackKeys = [
      'art_shinobi',
      'art_kunai',
      'art_shuriken',
      'art_summon_toad',
      'art_village_tiles',
      'art_prop_torii',
      'art_prop_house_front',
      'art_hud_ribbon_banner',
      'art_vfx_smoke_puff',
      'art_vfx_slash',
      'art_vfx_fireball',
      'art_vfx_water_wave',
      'art_vfx_earth_spikes',
      'art_vfx_wind',
      'art_vfx_explosion',
      'art_vfx_summon_circle',
    ];
    for (const key of requiredPackKeys) {
      expect(packKeys.has(key)).toBe(true);
    }

    const requiredAnims = [
      'art_shinobi_idle_down',
      'art_shinobi_run_down',
      'art_shinobi_idle_right',
      'art_shinobi_run_right',
      'art_shinobi_idle_up',
      'art_shinobi_run_up',
      'art_shinobi_dash',
      'art_shinobi_attack',
      'art_shuriken_spin',
      'art_summon_toad_hop',
      'art_vfx_smoke_puff_play',
      'art_vfx_slash_play',
      'art_vfx_fireball_play',
      'art_vfx_water_wave_play',
      'art_vfx_earth_spikes_play',
      'art_vfx_wind_play',
      'art_vfx_explosion_play',
      'art_vfx_summon_circle_play',
    ];
    for (const key of requiredAnims) {
      expect(animKeys.has(key)).toBe(true);
    }

    for (const bossSpec of Object.values(BOSS_FULL_ART_MAP)) {
      expect(packKeys.has(bossSpec.texture)).toBe(true);
      expect(packKeys.has(bossSpec.fallbackTexture)).toBe(true);
      expect(animKeys.has(bossSpec.idleAnim)).toBe(true);
      expect(animKeys.has(bossSpec.attackAnim)).toBe(true);
      expect(animKeys.has(bossSpec.specialAnim)).toBe(true);
      expect(animKeys.has(bossSpec.hitAnim)).toBe(true);
      expect(animKeys.has(bossSpec.deathAnim)).toBe(true);
      expect(animKeys.has(bossSpec.fallbackIdleAnim)).toBe(true);
      expect(animKeys.has(bossSpec.fallbackAttackAnim)).toBe(true);
    }

    for (const enemySpec of Object.values(ENEMY_FULL_ART_MAP)) {
      if (!enemySpec) continue;
      expect(packKeys.has(enemySpec.texture)).toBe(true);
      expect(packKeys.has(enemySpec.fallbackTexture)).toBe(true);
      expect(animKeys.has(enemySpec.idleAnim)).toBe(true);
      expect(animKeys.has(enemySpec.walkAnim)).toBe(true);
      if (enemySpec.walkRightAnim) expect(animKeys.has(enemySpec.walkRightAnim)).toBe(true);
      if (enemySpec.walkUpAnim) expect(animKeys.has(enemySpec.walkUpAnim)).toBe(true);
      if (enemySpec.attackAnim) expect(animKeys.has(enemySpec.attackAnim)).toBe(true);
      if (enemySpec.specialAnim) expect(animKeys.has(enemySpec.specialAnim)).toBe(true);
      expect(animKeys.has(enemySpec.fallbackAnim)).toBe(true);
    }
  });

  it('resolves protagonist dash, attack, 8-frame run and blue-outfit idle without legacy idle swaps', () => {
    const dashLeft = resolvePlayerAnimState({
      isDodging: true,
      isAttacking: true,
      isMoving: true,
      moveX: 1,
      moveY: 0,
      dodgeDirX: -1,
      attackFlipX: false,
      lastMoveDirX: 1,
      lastMoveDirY: 0,
    });
    expect(dashLeft).toEqual({ anim: 'art_shinobi_dash', flipX: true });

    const dashVertical = resolvePlayerAnimState({
      isDodging: true,
      isAttacking: false,
      isMoving: false,
      moveX: 0,
      moveY: -1,
      dodgeDirX: 0,
      attackFlipX: false,
      lastMoveDirX: -1,
      lastMoveDirY: 0,
    });
    expect(dashVertical).toEqual({ anim: 'art_shinobi_dash', flipX: true });

    const attackLeft = resolvePlayerAnimState({
      isDodging: false,
      isAttacking: true,
      isMoving: false,
      moveX: 0,
      moveY: 0,
      dodgeDirX: 0,
      attackFlipX: true,
      lastMoveDirX: 1,
      lastMoveDirY: 0,
    });
    expect(attackLeft).toEqual({ anim: 'art_shinobi_attack', flipX: true });

    const runLeft = resolvePlayerAnimState({
      isDodging: false,
      isAttacking: false,
      isMoving: true,
      moveX: -1,
      moveY: 0.2,
      dodgeDirX: 0,
      attackFlipX: false,
      lastMoveDirX: -1,
      lastMoveDirY: 0.2,
    });
    expect(runLeft).toEqual({ anim: 'art_shinobi_run_right', flipX: true });

    // Stopping after moving left, right, or up stays on art_shinobi_idle_down (new blue outfit)
    for (const [lx, ly] of [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const idle = resolvePlayerAnimState({
        isDodging: false,
        isAttacking: false,
        isMoving: false,
        moveX: 0,
        moveY: 0,
        dodgeDirX: 0,
        attackFlipX: false,
        lastMoveDirX: lx,
        lastMoveDirY: ly,
      });
      expect(idle).toEqual({ anim: 'art_shinobi_idle_down', flipX: false });
    }
  });
});
