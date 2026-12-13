import { ELEMENT_BY_ID, FUSION_SKILL_IDS, SKILL_DEFINITIONS } from './config';
import type {
  ElementId,
  EnemyArchetype,
  FusionSkillId,
  PlayerStats,
  SkillLevels,
} from './types';

export const ULTIMATE_MAX_CHARGE = 100;

export interface UltimateDefinition {
  element: ElementId | null;
  name: string;
  color: number;
  hex: string;
  damageMultiplier: number;
  isFused: boolean;
  fusionId: FusionSkillId | null;
}

export function hasElementJutsuAtLevel(
  skills: SkillLevels,
  element: ElementId,
  minLevel: number
): boolean {
  return SKILL_DEFINITIONS.some(
    (def) => def.requiredElement === element && skills[def.id] >= minLevel
  );
}

export function isDualFusionUnlocked(
  requiredElements: [ElementId, ElementId],
  skills: SkillLevels,
  stats: PlayerStats,
  minLevel = 25
): boolean {
  if (stats.level < minLevel) return false;
  const [elA, elB] = requiredElements;
  if (!stats.elements.includes(elA) || !stats.elements.includes(elB)) return false;
  return (
    hasElementJutsuAtLevel(skills, elA, 5) &&
    hasElementJutsuAtLevel(skills, elB, 5)
  );
}

export function getFusionSynergyMultiplier(
  fusionId: FusionSkillId,
  skills: SkillLevels
): number {
  const def = SKILL_DEFINITIONS.find((d) => d.id === fusionId);
  if (!def?.requiredElements) return 1;
  let maxedSources = 0;
  for (const el of def.requiredElements) {
    const hasMaxed = SKILL_DEFINITIONS.some(
      (s) => s.requiredElement === el && skills[s.id] >= 10
    );
    if (hasMaxed) maxedSources += 1;
  }
  return Number((1 + maxedSources * 0.1).toFixed(2));
}

export function getPrimaryElement(
  skills: SkillLevels,
  stats: PlayerStats
): ElementId | null {
  if (stats.elements.length === 0) return null;
  let bestElement: ElementId = stats.elements[0];
  let bestScore = -1;

  for (const el of stats.elements) {
    let score = 0;
    for (const def of SKILL_DEFINITIONS) {
      if (def.requiredElement === el) {
        score += skills[def.id];
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestElement = el;
    }
  }
  return bestElement;
}

export function getActiveMaxFusion(skills: SkillLevels): FusionSkillId | null {
  for (const id of FUSION_SKILL_IDS) {
    if (skills[id] >= 10) return id;
  }
  return null;
}

const ULTIMATE_BY_ELEMENT: Record<
  ElementId,
  { name: string; color: number; hex: string }
> = {
  fogo: { name: 'Inferno do Dragão Rubro', color: 0xf97316, hex: '#f97316' },
  agua: { name: 'Maré do Abismo', color: 0x0ea5e9, hex: '#0ea5e9' },
  terra: { name: 'Queda da Montanha', color: 0xd97706, hex: '#d97706' },
  raio: { name: 'Mil Trovões', color: 0x38bdf8, hex: '#38bdf8' },
  vento: { name: 'Lâmina do Horizonte', color: 0x2dd4bf, hex: '#2dd4bf' },
};

export function getUltimateDefinition(
  skills: SkillLevels,
  stats: PlayerStats
): UltimateDefinition {
  const primary = getPrimaryElement(skills, stats);
  const maxFusion = getActiveMaxFusion(skills);
  const base = primary
    ? ULTIMATE_BY_ELEMENT[primary]
    : { name: 'Tempestade de Kunais', color: 0xe2e8f0, hex: '#e2e8f0' };

  if (maxFusion) {
    const fusionDef = SKILL_DEFINITIONS.find((d) => d.id === maxFusion);
    const label = fusionDef ? fusionDef.name.replace('Fusão: ', '') : 'Fusão';
    return {
      element: primary,
      name: `${base.name} (${label})`,
      color: 0xe879f9,
      hex: '#e879f9',
      damageMultiplier: 1.5,
      isFused: true,
      fusionId: maxFusion,
    };
  }

  return {
    element: primary,
    name: base.name,
    color: primary ? ELEMENT_BY_ID[primary].color : base.color,
    hex: primary ? ELEMENT_BY_ID[primary].hex : base.hex,
    damageMultiplier: 1,
    isFused: false,
    fusionId: null,
  };
}

export function addUltimateCharge(stats: PlayerStats, amount: number): void {
  if (amount <= 0) return;
  stats.ultimateCharge = Math.min(ULTIMATE_MAX_CHARGE, stats.ultimateCharge + amount);
}

export function addUltimateChargeFromKill(
  stats: PlayerStats,
  archetype: EnemyArchetype
): void {
  if (archetype.isBoss) {
    addUltimateCharge(stats, 25);
  } else if (archetype.id === 'samurai') {
    addUltimateCharge(stats, 8);
  } else {
    addUltimateCharge(stats, 1);
  }
}

export function addUltimateChargeFromDamage(
  stats: PlayerStats,
  damage: number
): void {
  if (damage <= 0 || stats.ultimateCharge >= ULTIMATE_MAX_CHARGE) return;
  stats.ultimateDamageBuffer += damage;
  const gained = Math.floor(stats.ultimateDamageBuffer / 200);
  if (gained > 0) {
    stats.ultimateDamageBuffer -= gained * 200;
    addUltimateCharge(stats, gained);
  }
}
