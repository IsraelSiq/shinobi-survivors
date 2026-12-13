import type { EnemyArchetype, SkillId, SkillSchool } from './types';

export const WORLD_SIZE = 3200;

export const PLAYER_BASE = {
  maxHp: 100,
  moveSpeed: 220,
  pickupRadius: 95,
  dodgeCooldownMs: 3200,
  dodgeDurationMs: 220,
  dodgeSpeedMultiplier: 2.8,
  invulnAfterHitMs: 450,
} as const;

export const SCHOOL_META: Record<
  SkillSchool,
  { label: string; color: number; hex: string }
> = {
  armamento: { label: 'Armamento', color: 0x94a3b8, hex: '#94a3b8' },
  taijutsu: { label: 'Taijutsu', color: 0x22c55e, hex: '#22c55e' },
  genjutsu: { label: 'Genjutsu', color: 0xa855f7, hex: '#a855f7' },
  ninjutsu: { label: 'Ninjutsu', color: 0xf97316, hex: '#f97316' },
  passiva: { label: 'Passiva', color: 0x38bdf8, hex: '#38bdf8' },
};

export interface SkillDefinition {
  id: SkillId;
  name: string;
  school: SkillSchool;
  maxLevel: number;
  describe: (nextLevel: number) => string;
}

export const SKILL_DEFINITIONS: SkillDefinition[] = [
  {
    id: 'kunai',
    name: 'Kunai Veloz',
    school: 'armamento',
    maxLevel: 6,
    describe: (lvl) => {
      if (lvl === 2) return '+1 Kunai por disparo e cadência mais rápida.';
      if (lvl === 3) return 'Kunais perfuram +1 inimigo e causam +25% dano.';
      if (lvl === 4) return '+1 Kunai em leque e disparos ainda mais rápidos.';
      if (lvl === 5) return 'Kunais perfuram +2 inimigos com +30% dano.';
      return 'Rajada suprema: +2 Kunais e dano máximo.';
    },
  },
  {
    id: 'taijutsu_kick',
    name: 'Chute Furacão',
    school: 'taijutsu',
    maxLevel: 5,
    describe: (lvl) =>
      lvl === 1
        ? 'Onda física ao redor que causa dano alto e empurra inimigos.'
        : `Nível ${lvl}: +28% dano, +18% alcance e empurrão mais forte.`,
  },
  {
    id: 'genjutsu_aura',
    name: 'Domínio da Névoa',
    school: 'genjutsu',
    maxLevel: 5,
    describe: (lvl) =>
      lvl === 1
        ? 'Aura de ilusão (sem projétil): dano contínuo e lentidão em quem entra.'
        : `Nível ${lvl}: área maior, dano contínuo maior e lentidão reforçada.`,
  },
  {
    id: 'ninjutsu_fireball',
    name: 'Bola de Fogo',
    school: 'ninjutsu',
    maxLevel: 5,
    describe: (lvl) =>
      lvl === 1
        ? 'Dispara projétil flamejante que explode em área ao atingir.'
        : `Nível ${lvl}: explosão maior, +35% dano e recarga reduzida.`,
  },
  {
    id: 'ninjutsu_lightning',
    name: 'Raio em Cadeia',
    school: 'ninjutsu',
    maxLevel: 5,
    describe: (lvl) =>
      lvl === 1
        ? 'Dispara relâmpago que salta entre inimigos próximos.'
        : `Nível ${lvl}: +1 salto de raio, +25% dano e recarga menor.`,
  },
  {
    id: 'passive_vitality',
    name: 'Corpo de Aço',
    school: 'passiva',
    maxLevel: 5,
    describe: () => '+25 HP máximo e restaura 30 HP na hora.',
  },
  {
    id: 'passive_shadow_step',
    name: 'Passo das Sombras',
    school: 'passiva',
    maxLevel: 5,
    describe: () => '+12% velocidade e -14% recarga da esquiva com fumaça.',
  },
  {
    id: 'passive_magnet',
    name: 'Ímã de Chakra',
    school: 'passiva',
    maxLevel: 4,
    describe: () => '+35% raio de coleta de orbes de chakra (XP).',
  },
];

export const ENEMY_ARCHETYPES: Record<EnemyArchetype['id'], EnemyArchetype> = {
  bandit: {
    id: 'bandit',
    textureKey: 'enemy_bandit',
    hp: 26,
    speed: 96,
    damage: 10,
    xpValue: 10,
    radius: 15,
  },
  kunoichi: {
    id: 'kunoichi',
    textureKey: 'enemy_kunoichi',
    hp: 20,
    speed: 148,
    damage: 12,
    xpValue: 14,
    radius: 14,
  },
  samurai: {
    id: 'samurai',
    textureKey: 'enemy_samurai',
    hp: 78,
    speed: 68,
    damage: 18,
    xpValue: 26,
    radius: 20,
  },
  oni_boss: {
    id: 'oni_boss',
    textureKey: 'enemy_oni_boss',
    hp: 420,
    speed: 82,
    damage: 28,
    xpValue: 140,
    radius: 30,
    isBoss: true,
  },
};
