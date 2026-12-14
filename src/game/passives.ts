import { SKILL_BY_ID } from './config';
import type { StatusContainer, StatusEffectId, StatusTargetResistance } from './status';
import type { ElementId, SkillId } from './types';

export type OnHitPassiveKind = 'burn' | 'electrified' | 'ice_chill' | 'confusion';

export interface SkillPassiveTriggers {
  playerBuffs: StatusEffectId[];
  onHitEffects: OnHitPassiveKind[];
  triggeredElements: ElementId[];
}

export interface ElectrifyTargetCandidate {
  id: number;
  x: number;
  y: number;
}

export const MAX_ELECTRIFY_CHAIN_TARGETS = 2;
export const ELECTRIFY_CHAIN_RADIUS = 115;
export const ELECTRIFY_CHAIN_DAMAGE_RATIO = 0.45;
export const ICE_FREEZE_BASE_CHANCE = 0.25;

/**
 * Resolves which temporary passives a skill activates upon cast/use.
 * - Basic/Anbu elemental skills trigger their element's temporary passive.
 * - Dual & Triple fusions trigger all constituent elemental passives simultaneously
 *   (restricted to elements actually owned by the player; never grants a 3rd element early).
 * - Gelo (fusion_ice) is a fusion (Água + Vento), never a 6th basic element, and adds
 *   its specialized slow/freeze trigger alongside Água + Vento passives.
 * - Genjutsu and Taijutsu keep their identity as schools with dedicated temporary passives.
 */
export function resolveSkillPassiveTriggers(
  skillId: SkillId,
  ownedElements: readonly ElementId[]
): SkillPassiveTriggers {
  const def = SKILL_BY_ID[skillId];
  if (!def) {
    return { playerBuffs: [], onHitEffects: [], triggeredElements: [] };
  }

  const playerBuffSet = new Set<StatusEffectId>();
  const onHitSet = new Set<OnHitPassiveKind>();
  const elementSet = new Set<ElementId>();

  const candidateElements: ElementId[] = [];
  if (def.requiredElement) {
    candidateElements.push(def.requiredElement);
  }
  if (def.requiredElements) {
    candidateElements.push(...def.requiredElements);
  }
  if (def.requiredTripleElements) {
    candidateElements.push(...def.requiredTripleElements);
  }

  for (const el of candidateElements) {
    if (!ownedElements.includes(el)) continue;
    elementSet.add(el);
    switch (el) {
      case 'fogo':
        onHitSet.add('burn');
        break;
      case 'agua':
        playerBuffSet.add('regen');
        break;
      case 'terra':
        playerBuffSet.add('earth_defense');
        break;
      case 'raio':
        onHitSet.add('electrified');
        break;
      case 'vento':
        playerBuffSet.add('wind_mobility');
        break;
    }
  }

  // Gelo is an elemental fusion (Água + Vento), NOT a 6th basic element
  if (
    skillId === 'fusion_ice' ||
    skillId === 'triple_glacial_cyclone' ||
    skillId === 'triple_frozen_forest'
  ) {
    onHitSet.add('ice_chill');
  }

  // School passives (Genjutsu & Taijutsu remain schools, not elements)
  if (def.school === 'genjutsu') {
    onHitSet.add('confusion');
  } else if (def.school === 'taijutsu') {
    playerBuffSet.add('taijutsu_guard');
  }

  return {
    playerBuffs: Array.from(playerBuffSet),
    onHitEffects: Array.from(onHitSet),
    triggeredElements: Array.from(elementSet),
  };
}

/**
 * Applies player-side temporary passives when a compatible skill is cast/used,
 * and returns the on-hit status intents to apply when that skill damages enemies.
 */
export function activatePassivesForSkill(
  skillId: SkillId,
  playerStatus: StatusContainer,
  ownedElements: readonly ElementId[],
  nowMs: number
): SkillPassiveTriggers {
  const triggers = resolveSkillPassiveTriggers(skillId, ownedElements);
  for (const buff of triggers.playerBuffs) {
    playerStatus.apply(buff, nowMs);
  }
  return triggers;
}

/**
 * Applies enemy-side temporary passive statuses produced by a compatible skill hit.
 * Returns whether an Ice freeze procced and whether Lightning propagation should fire.
 */
export function applyOnHitPassiveEffects(
  onHitEffects: readonly OnHitPassiveKind[],
  targetStatus: StatusContainer,
  nowMs: number,
  resistance: StatusTargetResistance,
  rng: () => number = Math.random
): { froze: boolean; shouldChainLightning: boolean; confused: boolean } {
  let froze = false;
  let shouldChainLightning = false;
  let confused = false;

  for (const effect of onHitEffects) {
    switch (effect) {
      case 'burn':
        targetStatus.apply('burn', nowMs, { resistance });
        break;
      case 'electrified': {
        const applied = targetStatus.apply('electrified', nowMs, { resistance });
        if (applied) shouldChainLightning = true;
        break;
      }
      case 'ice_chill': {
        const slow = targetStatus.apply('slow', nowMs, { resistance });
        const freezeChance = slow && slow.stacks >= 3 ? 0.65 : ICE_FREEZE_BASE_CHANCE;
        if (!resistance.isBoss && rng() < freezeChance) {
          const fr = targetStatus.apply('freeze', nowMs, { resistance });
          if (fr) froze = true;
        }
        break;
      }
      case 'confusion': {
        const conf = targetStatus.apply('confusion', nowMs, { resistance });
        if (conf) confused = true;
        break;
      }
    }
  }

  return { froze, shouldChainLightning, confused };
}

/**
 * Selects bounded secondary targets for Raio (Eletrificação) propagation.
 */
export function selectElectrifyChainTargets<T extends ElectrifyTargetCandidate>(
  originX: number,
  originY: number,
  originId: number,
  candidates: readonly T[],
  maxTargets = MAX_ELECTRIFY_CHAIN_TARGETS,
  radius = ELECTRIFY_CHAIN_RADIUS
): T[] {
  const radiusSq = radius * radius;
  const inRange: Array<{ item: T; distSq: number }> = [];
  for (const c of candidates) {
    if (c.id === originId) continue;
    const dx = c.x - originX;
    const dy = c.y - originY;
    const distSq = dx * dx + dy * dy;
    if (distSq <= radiusSq) {
      inRange.push({ item: c, distSq });
    }
  }
  inRange.sort((a, b) => a.distSq - b.distSq);
  return inRange.slice(0, maxTargets).map((entry) => entry.item);
}
