export type SkillSchool =
  | 'armamento'
  | 'taijutsu'
  | 'genjutsu'
  | 'ninjutsu'
  | 'fusao'
  | 'fusao_tripla'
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

export type AnbuSkillId =
  | 'taijutsu_meteor_heel'
  | 'genjutsu_pale_moon'
  | 'fire_solar_crown'
  | 'water_leviathan'
  | 'earth_avalanche'
  | 'lightning_judgment'
  | 'wind_thousand_cuts';

export type TripleFusionSkillId =
  | 'triple_dust'
  | 'triple_glacial_cyclone'
  | 'triple_tectonic_eruption'
  | 'triple_seismic_meteor'
  | 'triple_phoenix_bolt'
  | 'triple_boiling_tempest'
  | 'triple_scalding_mist'
  | 'triple_frozen_forest'
  | 'triple_storm_swamp'
  | 'triple_iron_tempest';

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
  | AnbuSkillId
  | FusionSkillId
  | TripleFusionSkillId
  | 'passive_vitality'
  | 'passive_shadow_step'
  | 'passive_magnet'
  | 'passive_quick_seals'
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
  castTimeReduction: number;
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

export type BossArchetypeId = 'oni_boss' | 'rogue_cloak';

export type BossAttackId =
  | 'oni_crimson_dash'
  | 'oni_seismic_slam'
  | 'oni_blade_fan'
  | 'oni_war_call'
  | 'genjutsu_orb_barrage'
  | 'genjutsu_nightmare_zones'
  | 'genjutsu_shadow_blink'
  | 'genjutsu_mirror_beam';

export type EnemyArchetypeId =
  | 'bandit'
  | 'kunoichi'
  | 'samurai'
  | 'archer'
  | 'stone_fist_monk'
  | 'ghost'
  | 'crow'
  | 'oni_boss'
  | 'rogue_cloak';

export interface EnemyArchetype {
  id: EnemyArchetypeId;
  displayName?: string;
  textureKey: string;
  hp: number;
  speed: number;
  damage: number;
  /** Damage reduction ratio in [0, 0.75] (e.g. 0.35 = 35% reduced incoming damage). */
  defense: number;
  xpValue: number;
  radius: number;
  isBoss?: boolean;
}
