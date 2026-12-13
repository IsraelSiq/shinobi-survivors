export type SkillSchool =
  | 'armamento'
  | 'taijutsu'
  | 'genjutsu'
  | 'ninjutsu'
  | 'fusao'
  | 'passiva'
  | 'ocular'
  | 'invocacao'
  | 'proibido';

export type ShinobiRankId = 'aprendiz' | 'genin' | 'chunin' | 'jounin' | 'anbu' | 'kage';

export type ElementId = 'fogo' | 'agua' | 'terra' | 'raio' | 'vento';

export type DynamicEventId =
  | 'evt_kill_circle'
  | 'evt_seal_pillars'
  | 'evt_ninja_hound'
  | 'evt_granny_cat'
  | 'evt_rogue_cloak';

export type SpecialCardCategory = 'ocular' | 'invocacao' | 'especial' | 'proibido';

export type FusionSkillId =
  | 'fusion_wood'
  | 'fusion_ice'
  | 'fusion_storm'
  | 'fusion_steam'
  | 'fusion_lava'
  | 'fusion_scorch'
  | 'fusion_plasma'
  | 'fusion_magnetism'
  | 'fusion_blast'
  | 'fusion_electric_typhoon';

export type SkillId =
  | 'kunai'
  | 'taijutsu_kick'
  | 'genjutsu_aura'
  | 'ninjutsu_clone'
  | 'ninjutsu_fireball'
  | 'ninjutsu_water_wave'
  | 'ninjutsu_earth_spikes'
  | 'ninjutsu_lightning'
  | 'ninjutsu_wind_blade'
  | FusionSkillId
  | 'passive_vitality'
  | 'passive_shadow_step'
  | 'passive_magnet'
  | 'special_substitution'
  | 'summon_toad'
  | 'summon_serpent'
  | 'eye_crimson'
  | 'eye_mist'
  | 'eye_astral'
  | 'forbidden_eight_gates'
  | 'forbidden_reaper_seal';

export type SkillLevels = Record<SkillId, number>;

export interface RankDefinition {
  id: ShinobiRankId;
  label: string;
  minLevel: number;
  maxJutsuSlots: number;
  grantsElementChoice: boolean;
  color: string;
}

export interface ElementDefinition {
  id: ElementId;
  name: string;
  passiveName: string;
  passiveDescription: string;
  color: number;
  hex: string;
  signatureSkill: SkillId;
}

export interface RunConditionState {
  survivedLowHp: boolean;
  noDamageStreakSec: number;
  maxNoDamageStreakSec: number;
  eventsCompleted: number;
  roguesDefeated: number;
  ocularMissStreak: number;
}

export interface UpgradeOption {
  id: SkillId;
  name: string;
  school: SkillSchool;
  schoolLabel: string;
  accentColor: number;
  maxLevel: number;
  nextLevel: number;
  description: string;
  element?: ElementId;
  specialCategory?: SpecialCardCategory;
}

export interface PlayerStats {
  maxHp: number;
  hp: number;
  shield: number;
  maxShield: number;
  moveSpeed: number;
  pickupRadius: number;
  dodgeCooldownMs: number;
  critChance: number;
  damageMultiplier: number;
  level: number;
  rank: ShinobiRankId;
  elements: ElementId[];
  xp: number;
  xpToNext: number;
  kills: number;
  ultimateCharge: number;
  ultimateDamageBuffer: number;
}

export interface SaveData {
  bestTimeSec: number;
  bestKills: number;
  bestLevel: number;
  totalRuns: number;
}

export interface EnemyArchetype {
  id: 'bandit' | 'kunoichi' | 'samurai' | 'oni_boss' | 'rogue_cloak';
  textureKey: string;
  hp: number;
  speed: number;
  damage: number;
  xpValue: number;
  radius: number;
  isBoss?: boolean;
}
