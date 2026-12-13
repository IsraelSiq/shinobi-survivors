import { SCHOOL_META, SKILL_DEFINITIONS } from './config';
import type {
  DynamicEventId,
  PlayerStats,
  RunConditionState,
  SkillId,
  SkillLevels,
  UpgradeOption,
} from './types';

export interface DynamicEventDefinition {
  id: DynamicEventId;
  title: string;
  durationSec: number;
  minElapsedSec: number;
  targetCount: number;
  accentHex: string;
}

export const EVENT_DEFINITIONS: DynamicEventDefinition[] = [
  {
    id: 'evt_kill_circle',
    title: 'Círculo de Abates',
    durationSec: 28,
    minElapsedSec: 30,
    targetCount: 10,
    accentHex: '#f97316',
  },
  {
    id: 'evt_seal_pillars',
    title: 'Pilares de Selo',
    durationSec: 32,
    minElapsedSec: 35,
    targetCount: 3,
    accentHex: '#a855f7',
  },
  {
    id: 'evt_ninja_hound',
    title: 'Captura do Cão Ninja',
    durationSec: 26,
    minElapsedSec: 40,
    targetCount: 1,
    accentHex: '#38bdf8',
  },
  {
    id: 'evt_granny_cat',
    title: 'Gato da Vovó Kunoichi',
    durationSec: 26,
    minElapsedSec: 30,
    targetCount: 1,
    accentHex: '#fbbf24',
  },
  {
    id: 'evt_rogue_cloak',
    title: 'Renegado de Capa Escura',
    durationSec: 38,
    minElapsedSec: 75,
    targetCount: 1,
    accentHex: '#ef4444',
  },
];

export const EVENT_BY_ID: Record<DynamicEventId, DynamicEventDefinition> = Object.fromEntries(
  EVENT_DEFINITIONS.map((e) => [e.id, e])
) as Record<DynamicEventId, DynamicEventDefinition>;

/** Deterministic Mulberry32 PRNG for ?seed=123 and unit tests. */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createInitialRunConditions(): RunConditionState {
  return {
    survivedLowHp: false,
    noDamageStreakSec: 0,
    maxNoDamageStreakSec: 0,
    eventsCompleted: 0,
    roguesDefeated: 0,
    ocularMissStreak: 0,
  };
}

export function pickNextDynamicEvent(
  elapsedSec: number,
  lastEventId: DynamicEventId | null,
  rng: () => number = Math.random
): DynamicEventDefinition {
  let eligible = EVENT_DEFINITIONS.filter((e) => elapsedSec >= e.minElapsedSec);
  if (eligible.length === 0) {
    eligible = [EVENT_DEFINITIONS[0]];
  }
  const withoutRepeat = eligible.filter((e) => e.id !== lastEventId);
  const pool = withoutRepeat.length > 0 ? withoutRepeat : eligible;
  const idx = Math.floor(rng() * pool.length);
  return pool[idx];
}

export function getEligibleOcularIds(
  stats: PlayerStats,
  conditions: RunConditionState
): SkillId[] {
  const ids: SkillId[] = [];
  if (conditions.survivedLowHp) ids.push('eye_crimson');
  if (conditions.maxNoDamageStreakSec >= 25) ids.push('eye_mist');
  if (conditions.eventsCompleted >= 2 || stats.level >= 25) ids.push('eye_astral');
  return ids;
}

export function getOcularDropChance(conditions: RunConditionState): number {
  return Math.min(0.35, 0.14 + conditions.ocularMissStreak * 0.03);
}

export function rollSpecialCardOptions(
  skills: SkillLevels,
  stats: PlayerStats,
  conditions: RunConditionState,
  count = 3,
  rng: () => number = Math.random
): UpgradeOption[] {
  const chosen: UpgradeOption[] = [];
  const chosenIds = new Set<SkillId>();

  const toOption = (id: SkillId): UpgradeOption | null => {
    const def = SKILL_DEFINITIONS.find((d) => d.id === id);
    if (!def || skills[id] >= def.maxLevel) return null;
    const nextLevel = skills[id] + 1;
    const meta = SCHOOL_META[def.school];
    return {
      id: def.id,
      name: def.name,
      school: def.school,
      schoolLabel: meta.label,
      accentColor: meta.color,
      maxLevel: def.maxLevel,
      nextLevel,
      description: def.describe(nextLevel),
      specialCategory: def.specialCategory,
    };
  };

  // 1. Rare Ocular chance (never guaranteed; capped at 35%)
  const eligibleEyes = getEligibleOcularIds(stats, conditions).filter((id) => {
    const def = SKILL_DEFINITIONS.find((d) => d.id === id);
    return def !== undefined && skills[id] < def.maxLevel;
  });

  if (eligibleEyes.length > 0) {
    const chance = getOcularDropChance(conditions);
    if (rng() < chance) {
      const eyeId = eligibleEyes[Math.floor(rng() * eligibleEyes.length)];
      const opt = toOption(eyeId);
      if (opt) {
        chosen.push(opt);
        chosenIds.add(eyeId);
        conditions.ocularMissStreak = 0;
      }
    } else {
      conditions.ocularMissStreak += 1;
    }
  }

  // 2. Remaining slots from Invocations, Special Substitution, and Forbidden Jutsus
  const nonOcularSpecials = SKILL_DEFINITIONS.filter(
    (def) =>
      def.specialCategory !== undefined &&
      def.specialCategory !== 'ocular' &&
      !chosenIds.has(def.id) &&
      skills[def.id] < def.maxLevel
  );

  const pool = [...nonOcularSpecials];
  while (chosen.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const def = pool.splice(idx, 1)[0];
    const opt = toOption(def.id);
    if (opt) {
      chosen.push(opt);
      chosenIds.add(def.id);
    }
  }

  return chosen;
}
