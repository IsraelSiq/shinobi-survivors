import {
  ELEMENT_BY_ID,
  ELEMENT_DEFINITIONS,
  PLAYER_BASE,
  RANK_BY_ID,
  RANK_DEFINITIONS,
  SCHOOL_META,
  SKILL_DEFINITIONS,
} from './config';
import type {
  ElementDefinition,
  ElementId,
  PlayerStats,
  ShinobiRankId,
  SkillId,
  SkillLevels,
  UpgradeOption,
} from './types';

export function createInitialSkillLevels(): SkillLevels {
  return {
    kunai: 1,
    taijutsu_kick: 0,
    genjutsu_aura: 0,
    ninjutsu_clone: 0,
    ninjutsu_fireball: 0,
    ninjutsu_water_wave: 0,
    ninjutsu_earth_spikes: 0,
    ninjutsu_lightning: 0,
    ninjutsu_wind_blade: 0,
    passive_vitality: 0,
    passive_shadow_step: 0,
    passive_magnet: 0,
  };
}

export function createInitialPlayerStats(): PlayerStats {
  return {
    maxHp: PLAYER_BASE.maxHp,
    hp: PLAYER_BASE.maxHp,
    shield: 0,
    maxShield: 0,
    moveSpeed: PLAYER_BASE.moveSpeed,
    pickupRadius: PLAYER_BASE.pickupRadius,
    dodgeCooldownMs: PLAYER_BASE.dodgeCooldownMs,
    level: 1,
    rank: 'aprendiz',
    elements: [],
    xp: 0,
    xpToNext: xpForLevel(1),
    kills: 0,
  };
}

export function getRankForLevel(level: number): ShinobiRankId {
  let rank: ShinobiRankId = 'aprendiz';
  for (const def of RANK_DEFINITIONS) {
    if (level >= def.minLevel) {
      rank = def.id;
    }
  }
  return rank;
}

export function expectedElementCountForLevel(level: number): number {
  return RANK_DEFINITIONS.filter((r) => r.grantsElementChoice && level >= r.minLevel).length;
}

export function getPendingElementChoices(stats: PlayerStats): number {
  const expected = expectedElementCountForLevel(stats.level);
  const maxPossible = ELEMENT_DEFINITIONS.length;
  return Math.max(0, Math.min(expected, maxPossible) - stats.elements.length);
}

export function getAvailableElementChoices(stats: PlayerStats): ElementDefinition[] {
  return ELEMENT_DEFINITIONS.filter((el) => !stats.elements.includes(el.id));
}

export function countActiveJutsus(skills: SkillLevels): number {
  let count = 0;
  for (const def of SKILL_DEFINITIONS) {
    if (def.consumesJutsuSlot && skills[def.id] > 0) {
      count += 1;
    }
  }
  return count;
}

export function getMaxJutsuSlots(rank: ShinobiRankId): number {
  return RANK_BY_ID[rank].maxJutsuSlots;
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
  stats.rank = getRankForLevel(stats.level);
  return levelsGained;
}

export function recalculateDerivedStats(skills: SkillLevels, stats: PlayerStats): void {
  const windBonus = stats.elements.includes('vento') ? 0.12 : 0;
  const waterDodgeMult = stats.elements.includes('agua') ? 0.85 : 1;

  stats.moveSpeed = Math.round(
    PLAYER_BASE.moveSpeed * (1 + skills.passive_shadow_step * 0.1 + windBonus)
  );
  stats.dodgeCooldownMs = Math.max(
    900,
    Math.round(
      PLAYER_BASE.dodgeCooldownMs *
        Math.pow(0.9, skills.passive_shadow_step) *
        waterDodgeMult
    )
  );
  stats.pickupRadius = Math.round(PLAYER_BASE.pickupRadius * (1 + skills.passive_magnet * 0.25));

  if (stats.elements.includes('terra')) {
    if (stats.maxShield === 0) {
      stats.maxShield = PLAYER_BASE.earthShieldMax;
      stats.shield = PLAYER_BASE.earthShieldMax;
    }
  } else {
    stats.maxShield = 0;
    stats.shield = 0;
  }
}

export function chooseElement(
  skills: SkillLevels,
  stats: PlayerStats,
  element: ElementId
): boolean {
  if (stats.elements.includes(element)) return false;
  stats.elements.push(element);
  recalculateDerivedStats(skills, stats);
  return true;
}

export function rollUpgradeOptions(
  skills: SkillLevels,
  stats: PlayerStats,
  count = 3,
  rng: () => number = Math.random
): UpgradeOption[] {
  const usedSlots = countActiveJutsus(skills);
  const maxSlots = getMaxJutsuSlots(stats.rank);
  const slotsFull = usedSlots >= maxSlots;

  const available = SKILL_DEFINITIONS.filter((def) => {
    const current = skills[def.id];
    if (current >= def.maxLevel) return false;
    if (def.requiredElement && !stats.elements.includes(def.requiredElement)) return false;
    if (def.consumesJutsuSlot && current === 0 && slotsFull) return false;
    return true;
  });

  const pool = [...available];
  const chosen: UpgradeOption[] = [];

  while (chosen.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const def = pool.splice(idx, 1)[0];
    const nextLevel = skills[def.id] + 1;
    const meta = SCHOOL_META[def.school];
    const elMeta = def.requiredElement ? ELEMENT_BY_ID[def.requiredElement] : undefined;
    chosen.push({
      id: def.id,
      name: def.name,
      school: def.school,
      schoolLabel: elMeta ? `${meta.label} • ${elMeta.name}` : meta.label,
      accentColor: elMeta ? elMeta.color : meta.color,
      maxLevel: def.maxLevel,
      nextLevel,
      description: def.describe(nextLevel),
      element: def.requiredElement,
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

  if (def.consumesJutsuSlot && skills[id] === 0) {
    if (countActiveJutsus(skills) >= getMaxJutsuSlots(stats.rank)) return;
  }

  skills[id] += 1;

  if (id === 'passive_vitality') {
    stats.maxHp += 25;
    stats.hp = Math.min(stats.maxHp, stats.hp + 30);
  }
  recalculateDerivedStats(skills, stats);
}
