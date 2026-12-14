import { computeCastTimeReduction } from './casting';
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
import {
  hasAnyTripleFusion,
  isDualFusionUnlocked,
  isTripleFusionUnlocked,
} from './ultimate';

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
    taijutsu_meteor_heel: 0,
    genjutsu_pale_moon: 0,
    fire_solar_crown: 0,
    water_leviathan: 0,
    earth_avalanche: 0,
    lightning_judgment: 0,
    wind_thousand_cuts: 0,
    fusion_wood: 0,
    fusion_ice: 0,
    fusion_storm: 0,
    fusion_steam: 0,
    fusion_lava: 0,
    fusion_scorch: 0,
    fusion_plasma: 0,
    fusion_magnetism: 0,
    fusion_blast: 0,
    fusion_electric_typhoon: 0,
    triple_dust: 0,
    triple_glacial_cyclone: 0,
    triple_tectonic_eruption: 0,
    triple_seismic_meteor: 0,
    triple_phoenix_bolt: 0,
    triple_boiling_tempest: 0,
    triple_scalding_mist: 0,
    triple_frozen_forest: 0,
    triple_storm_swamp: 0,
    triple_iron_tempest: 0,
    passive_vitality: 0,
    passive_shadow_step: 0,
    passive_magnet: 0,
    passive_quick_seals: 0,
    special_substitution: 0,
    summon_toad: 0,
    summon_serpent: 0,
    eye_crimson: 0,
    eye_mist: 0,
    eye_astral: 0,
    forbidden_eight_gates: 0,
    forbidden_reaper_seal: 0,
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
    critChance: 0,
    damageMultiplier: 1,
    castTimeReduction: 0,
    level: 1,
    rank: 'aprendiz',
    elements: [],
    xp: 0,
    xpToNext: xpForLevel(1),
    kills: 0,
    ultimateCharge: 0,
    ultimateDamageBuffer: 0,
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

export function countNonTripleJutsus(skills: SkillLevels): number {
  let count = 0;
  for (const def of SKILL_DEFINITIONS) {
    if (def.consumesJutsuSlot && !def.requiredTripleElements && skills[def.id] > 0) {
      count += 1;
    }
  }
  return count;
}

export function getMaxJutsuSlots(rank: ShinobiRankId): number {
  return RANK_BY_ID[rank].maxJutsuSlots;
}

export function canEquipNewJutsu(
  def: (typeof SKILL_DEFINITIONS)[number],
  skills: SkillLevels,
  stats: PlayerStats
): boolean {
  if (!def.consumesJutsuSlot || skills[def.id] > 0) return true;
  const maxSlots = getMaxJutsuSlots(stats.rank);
  if (def.requiredTripleElements) {
    return !hasAnyTripleFusion(skills) && countActiveJutsus(skills) < maxSlots;
  }
  // At Kage (7 slots), the 7th slot is reserved exclusively for a Triple Fusion.
  const regularSlotCap = Math.min(6, maxSlots);
  return countNonTripleJutsus(skills) < regularSlotCap;
}

export const KAGE_MIN_LEVEL = 80;

export function xpForLevel(level: number): number {
  return Math.floor(35 + (level - 1) * 18 + Math.pow(level - 1, 1.26) * 8);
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
  const gatesSpeedBonus = skills.forbidden_eight_gates * 0.06;
  const serpentSageSpeed = skills.summon_serpent >= 10 ? 0.1 : 0;
  const serpentSageDodgeMult = skills.summon_serpent >= 10 ? 0.8 : 1;

  stats.moveSpeed = Math.round(
    PLAYER_BASE.moveSpeed *
      (1 + skills.passive_shadow_step * 0.1 + gatesSpeedBonus + serpentSageSpeed)
  );
  stats.dodgeCooldownMs = Math.max(
    750,
    Math.round(
      PLAYER_BASE.dodgeCooldownMs *
        Math.pow(0.9, skills.passive_shadow_step) *
        serpentSageDodgeMult
    )
  );

  const mistPickupBonus = skills.eye_mist > 0 ? 0.2 + (skills.eye_mist - 1) * 0.04 : 0;
  stats.pickupRadius = Math.round(
    PLAYER_BASE.pickupRadius * (1 + skills.passive_magnet * 0.25 + mistPickupBonus)
  );

  stats.critChance =
    skills.eye_crimson > 0 ? Math.min(0.6, 0.1 + (skills.eye_crimson - 1) * 0.05) : 0;

  const mistDmgBonus = skills.eye_mist > 0 ? 0.15 + (skills.eye_mist - 1) * 0.08 : 0;
  const gatesDmgBonus = skills.forbidden_eight_gates * 0.18;
  const toadSageDmgBonus = skills.summon_toad >= 10 ? 0.35 : 0;
  stats.damageMultiplier = Number(
    (1 + mistDmgBonus + gatesDmgBonus + toadSageDmgBonus).toFixed(2)
  );
  stats.castTimeReduction = computeCastTimeReduction(skills);

  // Elemental passives (including Terra defense) are now temporarily activated on skill use;
  // base shield starts at 0 unless granted by another mechanic.
  stats.maxShield = 0;
  stats.shield = 0;
}

export function chooseElement(
  skills: SkillLevels,
  stats: PlayerStats,
  element: ElementId
): boolean {
  if (stats.elements.includes(element)) return false;
  // Hard guard: a 3rd element is strictly exclusive to Kage (Level 80+)
  if (stats.elements.length >= 2 && stats.level < KAGE_MIN_LEVEL) return false;
  stats.elements.push(element);
  recalculateDerivedStats(skills, stats);
  return true;
}

/**
 * Automatic natural elemental affinity discovery (seeded per run, no free choice).
 * Respects rank milestones (Genin Lv.8 -> 1st, Jounin Lv.25 -> 2nd, Kage Lv.80 -> 3rd).
 */
export function discoverNextElement(
  skills: SkillLevels,
  stats: PlayerStats,
  rng: () => number = Math.random
): ElementDefinition | null {
  if (getPendingElementChoices(stats) <= 0) return null;
  if (stats.elements.length >= 2 && stats.level < KAGE_MIN_LEVEL) return null;

  const available = getAvailableElementChoices(stats);
  if (available.length === 0) return null;

  const idx = Math.floor(Math.min(0.999999, Math.max(0, rng())) * available.length);
  const picked = available[idx];
  const added = chooseElement(skills, stats, picked.id);
  return added ? picked : null;
}

export function rollUpgradeOptions(
  skills: SkillLevels,
  stats: PlayerStats,
  count = 3,
  rng: () => number = Math.random,
  opts: {
    guaranteeAnbuTier?: boolean;
    guaranteeDualFusion?: boolean;
    guaranteeTripleFusion?: boolean;
  } = {}
): UpgradeOption[] {
  const available = SKILL_DEFINITIONS.filter((def) => {
    const current = skills[def.id];
    if (current >= def.maxLevel) return false;
    // Special cards can only be unlocked (Lv.0 -> Lv.1) via Sealed Scrolls from Dynamic Events
    if (def.specialCategory && current === 0) return false;
    if (def.minLevel && current === 0 && stats.level < def.minLevel) return false;
    if (def.requiredElement && !stats.elements.includes(def.requiredElement)) return false;
    if (
      def.requiredElements &&
      current === 0 &&
      !isDualFusionUnlocked(def.requiredElements, skills, stats, def.minLevel ?? 25)
    ) {
      return false;
    }
    if (
      def.requiredTripleElements &&
      current === 0 &&
      !isTripleFusionUnlocked(def.requiredTripleElements, skills, stats, def.minLevel ?? KAGE_MIN_LEVEL)
    ) {
      return false;
    }
    if (!canEquipNewJutsu(def, skills, stats)) return false;
    return true;
  });

  const pool = [...available];
  const chosen: UpgradeOption[] = [];

  const toOption = (def: (typeof SKILL_DEFINITIONS)[number]): UpgradeOption => {
    const nextLevel = skills[def.id] + 1;
    const meta = SCHOOL_META[def.school];
    const elMeta = def.requiredElement ? ELEMENT_BY_ID[def.requiredElement] : undefined;
    const fusionLabel = def.requiredTripleElements
      ? `${meta.label} • ${ELEMENT_BY_ID[def.requiredTripleElements[0]].name}+${ELEMENT_BY_ID[def.requiredTripleElements[1]].name}+${ELEMENT_BY_ID[def.requiredTripleElements[2]].name}`
      : def.requiredElements
        ? `${meta.label} • ${ELEMENT_BY_ID[def.requiredElements[0]].name}+${ELEMENT_BY_ID[def.requiredElements[1]].name}`
        : null;
    return {
      id: def.id,
      name: def.name,
      school: def.school,
      schoolLabel: fusionLabel ?? (elMeta ? `${meta.label} • ${elMeta.name}` : meta.label),
      accentColor: elMeta ? elMeta.color : meta.color,
      maxLevel: def.maxLevel,
      nextLevel,
      description: def.describe(nextLevel),
      element: def.requiredElement,
      specialCategory: def.specialCategory,
    };
  };

  if (opts.guaranteeTripleFusion && chosen.length < count) {
    const tripleCandidates = pool.filter(
      (def) => !!def.requiredTripleElements && skills[def.id] === 0
    );
    if (tripleCandidates.length > 0) {
      const picked = tripleCandidates[Math.floor(rng() * tripleCandidates.length)];
      const idx = pool.indexOf(picked);
      if (idx >= 0) pool.splice(idx, 1);
      chosen.push(toOption(picked));
    }
  }

  if (opts.guaranteeDualFusion && chosen.length < count) {
    const dualCandidates = pool.filter(
      (def) => !!def.requiredElements && skills[def.id] === 0
    );
    if (dualCandidates.length > 0) {
      const picked = dualCandidates[Math.floor(rng() * dualCandidates.length)];
      const idx = pool.indexOf(picked);
      if (idx >= 0) pool.splice(idx, 1);
      chosen.push(toOption(picked));
    }
  }

  if (opts.guaranteeAnbuTier && chosen.length < count) {
    const anbuCandidates = pool.filter(
      (def) => def.minLevel === 45 && skills[def.id] === 0
    );
    if (anbuCandidates.length > 0) {
      const picked = anbuCandidates[Math.floor(rng() * anbuCandidates.length)];
      const idx = pool.indexOf(picked);
      if (idx >= 0) pool.splice(idx, 1);
      chosen.push(toOption(picked));
    }
  }

  while (chosen.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const def = pool.splice(idx, 1)[0];
    chosen.push(toOption(def));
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

  if (def.requiredTripleElements && skills[id] === 0 && hasAnyTripleFusion(skills)) {
    return;
  }

  if (!canEquipNewJutsu(def, skills, stats)) return;

  skills[id] += 1;

  if (id === 'passive_vitality') {
    stats.maxHp += 25;
    stats.hp = Math.min(stats.maxHp, stats.hp + 30);
  } else if (id === 'forbidden_eight_gates') {
    const cost = Math.floor(stats.hp * 0.15);
    stats.hp = Math.max(1, stats.hp - cost);
  } else if (id === 'forbidden_reaper_seal') {
    const hpPenalty = skills[id] === 1 ? 10 : 5;
    stats.maxHp = Math.max(40, stats.maxHp - hpPenalty);
    stats.hp = Math.min(stats.hp, stats.maxHp);
  }
  recalculateDerivedStats(skills, stats);
}
