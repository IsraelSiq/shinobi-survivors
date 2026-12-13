export type SkillSchool = 'armamento' | 'taijutsu' | 'genjutsu' | 'ninjutsu' | 'passiva';

export type ShinobiRankId = 'aprendiz' | 'genin' | 'chunin' | 'jounin' | 'anbu' | 'kage';

export type ElementId = 'fogo' | 'agua' | 'terra' | 'raio' | 'vento';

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
  | 'passive_vitality'
  | 'passive_shadow_step'
  | 'passive_magnet';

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
}

export interface PlayerStats {
  maxHp: number;
  hp: number;
  shield: number;
  maxShield: number;
  moveSpeed: number;
  pickupRadius: number;
  dodgeCooldownMs: number;
  level: number;
  rank: ShinobiRankId;
  elements: ElementId[];
  xp: number;
  xpToNext: number;
  kills: number;
}

export interface SaveData {
  bestTimeSec: number;
  bestKills: number;
  bestLevel: number;
  totalRuns: number;
}

export interface EnemyArchetype {
  id: 'bandit' | 'kunoichi' | 'samurai' | 'oni_boss';
  textureKey: string;
  hp: number;
  speed: number;
  damage: number;
  xpValue: number;
  radius: number;
  isBoss?: boolean;
}
