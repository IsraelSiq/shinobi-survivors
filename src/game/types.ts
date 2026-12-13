export type SkillSchool = 'armamento' | 'taijutsu' | 'genjutsu' | 'ninjutsu' | 'passiva';

export type SkillId =
  | 'kunai'
  | 'taijutsu_kick'
  | 'genjutsu_aura'
  | 'ninjutsu_fireball'
  | 'ninjutsu_lightning'
  | 'passive_vitality'
  | 'passive_shadow_step'
  | 'passive_magnet';

export interface SkillLevels {
  kunai: number;
  taijutsu_kick: number;
  genjutsu_aura: number;
  ninjutsu_fireball: number;
  ninjutsu_lightning: number;
  passive_vitality: number;
  passive_shadow_step: number;
  passive_magnet: number;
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
}

export interface PlayerStats {
  maxHp: number;
  hp: number;
  moveSpeed: number;
  pickupRadius: number;
  dodgeCooldownMs: number;
  level: number;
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
