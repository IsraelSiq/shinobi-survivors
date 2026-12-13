import { PLAYER_BASE, SCHOOL_META, SKILL_DEFINITIONS } from './config';
import type { PlayerStats, SkillId, SkillLevels, UpgradeOption } from './types';

export function createInitialSkillLevels(): SkillLevels {
  return {
    kunai: 1,
    taijutsu_kick: 0,
    genjutsu_aura: 0,
    ninjutsu_fireball: 0,
    ninjutsu_lightning: 0,
    passive_vitality: 0,
    passive_shadow_step: 0,
    passive_magnet: 0,
  };
}

export function createInitialPlayerStats(): PlayerStats {
  return {
    maxHp: PLAYER_BASE.maxHp,
    hp: PLAYER_BASE.maxHp,
    moveSpeed: PLAYER_BASE.moveSpeed,
    pickupRadius: PLAYER_BASE.pickupRadius,
    dodgeCooldownMs: PLAYER_BASE.dodgeCooldownMs,
    level: 1,
    xp: 0,
    xpToNext: xpForLevel(1),
    kills: 0,
  };
}

export function xpForLevel(level: number): number {
  return Math.floor(35 + (level - 1) * 22 + Math.pow(level - 1, 1.45) * 10);
}

export function addXp(stats: PlayerStats, amount: number): number {
  stats.xp += amount;
  let levelsGained = 0;
  while (stats.xp >= stats.xpToNext) {
    stats.xp -= stats.xpToNext;
    stats.level += 1;
    stats.xpToNext = xpForLevel(stats.level);
    levelsGained += 1;
  }
  return levelsGained;
}

export function rollUpgradeOptions(
  skills: SkillLevels,
  count = 3,
  rng: () => number = Math.random
): UpgradeOption[] {
  const available = SKILL_DEFINITIONS.filter((def) => skills[def.id] < def.maxLevel);
  const pool = [...available];
  const chosen: UpgradeOption[] = [];

  while (chosen.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const def = pool.splice(idx, 1)[0];
    const nextLevel = skills[def.id] + 1;
    const meta = SCHOOL_META[def.school];
    chosen.push({
      id: def.id,
      name: def.name,
      school: def.school,
      schoolLabel: meta.label,
      accentColor: meta.color,
      maxLevel: def.maxLevel,
      nextLevel,
      description: def.describe(nextLevel),
    });
  }

  return chosen;
}

export function applyUpgrade(
  skills: SkillLevels,
  stats: PlayerStats,
  id: SkillId
): void {
  const def = SKILL_DEFINITIONS.find((d) => d.id === id);
  if (!def || skills[id] >= def.maxLevel) return;

  skills[id] += 1;

  if (id === 'passive_vitality') {
    stats.maxHp += 25;
    stats.hp = Math.min(stats.maxHp, stats.hp + 30);
  } else if (id === 'passive_shadow_step') {
    stats.moveSpeed = Math.round(PLAYER_BASE.moveSpeed * (1 + skills.passive_shadow_step * 0.12));
    stats.dodgeCooldownMs = Math.max(
      1100,
      Math.round(PLAYER_BASE.dodgeCooldownMs * Math.pow(0.86, skills.passive_shadow_step))
    );
  } else if (id === 'passive_magnet') {
    stats.pickupRadius = Math.round(PLAYER_BASE.pickupRadius * (1 + skills.passive_magnet * 0.35));
  }
}
