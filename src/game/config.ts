import type {
  ElementDefinition,
  ElementId,
  EnemyArchetype,
  RankDefinition,
  ShinobiRankId,
  SkillId,
  SkillSchool,
} from './types';

export const WORLD_SIZE = 3200;
export const MAX_CARD_LEVEL = 10;

export const PLAYER_BASE = {
  maxHp: 100,
  moveSpeed: 220,
  pickupRadius: 95,
  dodgeCooldownMs: 3200,
  dodgeDurationMs: 220,
  dodgeSpeedMultiplier: 2.8,
  invulnAfterHitMs: 450,
  earthShieldMax: 28,
  earthShieldRechargeMs: 12000,
} as const;

export const RANK_DEFINITIONS: RankDefinition[] = [
  {
    id: 'aprendiz',
    label: 'Aprendiz',
    minLevel: 1,
    maxJutsuSlots: 1,
    grantsElementChoice: false,
    color: '#94a3b8',
  },
  {
    id: 'genin',
    label: 'Genin',
    minLevel: 8,
    maxJutsuSlots: 2,
    grantsElementChoice: true,
    color: '#4ade80',
  },
  {
    id: 'chunin',
    label: 'Chunin',
    minLevel: 15,
    maxJutsuSlots: 4,
    grantsElementChoice: false,
    color: '#38bdf8',
  },
  {
    id: 'jounin',
    label: 'Jounin',
    minLevel: 25,
    maxJutsuSlots: 5,
    grantsElementChoice: true,
    color: '#c084fc',
  },
  {
    id: 'anbu',
    label: 'Anbu',
    minLevel: 45,
    maxJutsuSlots: 6,
    grantsElementChoice: false,
    color: '#f43f5e',
  },
  {
    id: 'kage',
    label: 'Kage',
    minLevel: 60,
    maxJutsuSlots: 7,
    grantsElementChoice: true,
    color: '#facc15',
  },
];

export const RANK_BY_ID: Record<ShinobiRankId, RankDefinition> = Object.fromEntries(
  RANK_DEFINITIONS.map((r) => [r.id, r])
) as Record<ShinobiRankId, RankDefinition>;

export const ELEMENT_DEFINITIONS: ElementDefinition[] = [
  {
    id: 'fogo',
    name: 'Fogo',
    passiveName: 'Queimadura',
    passiveDescription: 'Seus golpes incendeiam inimigos (dano contínuo por 3s) e liberam Bola de Fogo.',
    color: 0xf97316,
    hex: '#f97316',
    signatureSkill: 'ninjutsu_fireball',
  },
  {
    id: 'agua',
    name: 'Água',
    passiveName: 'Fluxo Vital',
    passiveDescription: 'Regenera HP continuamente (+2/s), -15% recarga da esquiva e libera Onda Torrencial.',
    color: 0x0ea5e9,
    hex: '#0ea5e9',
    signatureSkill: 'ninjutsu_water_wave',
  },
  {
    id: 'terra',
    name: 'Terra',
    passiveName: 'Pele de Rocha',
    passiveDescription: '-18% dano recebido, escudo de rocha recarregável e libera Estacas de Rocha.',
    color: 0xd97706,
    hex: '#d97706',
    signatureSkill: 'ninjutsu_earth_spikes',
  },
  {
    id: 'raio',
    name: 'Raio',
    passiveName: 'Sobrecarga',
    passiveDescription: '-15% recarga dos jutsus, 18% chance de atordoar (0,5s) e libera Raio em Cadeia.',
    color: 0x38bdf8,
    hex: '#38bdf8',
    signatureSkill: 'ninjutsu_lightning',
  },
  {
    id: 'vento',
    name: 'Vento',
    passiveName: 'Corte Aéreo',
    passiveDescription: '+12% velocidade, +1 perfuração na Kunai, +15% alcance e libera Lâmina de Vento.',
    color: 0x2dd4bf,
    hex: '#2dd4bf',
    signatureSkill: 'ninjutsu_wind_blade',
  },
];

export const ELEMENT_BY_ID: Record<ElementId, ElementDefinition> = Object.fromEntries(
  ELEMENT_DEFINITIONS.map((e) => [e.id, e])
) as Record<ElementId, ElementDefinition>;

export const DUAL_FUSION_NAMES: Record<string, string> = {
  'agua+terra': 'Madeira',
  'agua+vento': 'Gelo',
  'agua+raio': 'Tempestade',
  'agua+fogo': 'Vapor',
  'fogo+terra': 'Lava',
  'fogo+vento': 'Calor Abrasador',
  'fogo+raio': 'Plasma',
  'terra+vento': 'Magnetismo',
  'raio+terra': 'Explosão',
  'raio+vento': 'Tufão Elétrico',
};

export function getDualFusionName(a: ElementId, b: ElementId): string | null {
  if (a === b) return null;
  const key = [a, b].sort().join('+');
  return DUAL_FUSION_NAMES[key] ?? null;
}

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
  consumesJutsuSlot: boolean;
  requiredElement?: ElementId;
  describe: (nextLevel: number) => string;
}

export const SKILL_DEFINITIONS: SkillDefinition[] = [
  {
    id: 'kunai',
    name: 'Kunai Veloz',
    school: 'armamento',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    describe: (lvl) => {
      if (lvl === 2) return '+1 Kunai por disparo e cadência mais rápida.';
      if (lvl === 3) return 'Kunais perfuram +1 inimigo e causam mais dano.';
      if (lvl === 4) return '+1 Kunai em leque e disparos mais rápidos.';
      if (lvl === 5) return 'Perfuração aumentada e +dano base.';
      if (lvl === 10) return 'Nível Máximo: rajada suprema em leque com perfuração máxima.';
      return `Nível ${lvl}: mais dano, cadência reduzida e rajada reforçada.`;
    },
  },
  {
    id: 'taijutsu_kick',
    name: 'Chute Furacão',
    school: 'taijutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    describe: (lvl) =>
      lvl === 1
        ? 'Onda física ao redor que causa dano alto e empurra inimigos.'
        : `Nível ${lvl}: +dano físico, maior alcance e empurrão mais forte.`,
  },
  {
    id: 'genjutsu_aura',
    name: 'Domínio da Névoa',
    school: 'genjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    describe: (lvl) =>
      lvl === 1
        ? 'Aura de ilusão (sem projétil): dano contínuo e lentidão em quem entra.'
        : `Nível ${lvl}: área maior, dano contínuo ampliado e lentidão reforçada.`,
  },
  {
    id: 'ninjutsu_clone',
    name: 'Clone das Sombras',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    describe: (lvl) =>
      lvl === 1
        ? 'Invoca clone orbital que dispara kunais extras ao seu lado.'
        : `Nível ${lvl}: clones mais rápidos, mais dano e +1 clone nos marcos (Nv.4/7/10).`,
  },
  {
    id: 'ninjutsu_fireball',
    name: 'Bola de Fogo',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'fogo',
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo] Dispara projétil flamejante que explode em área ao atingir.'
        : `[Fogo] Nível ${lvl}: explosão maior, +dano e recarga reduzida.`,
  },
  {
    id: 'ninjutsu_water_wave',
    name: 'Onda Torrencial',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'agua',
    describe: (lvl) =>
      lvl === 1
        ? '[Água] Dispara onda perfurante que empurra e aplica lentidão em fila.'
        : `[Água] Nível ${lvl}: onda mais larga, +perfuração e +dano aquático.`,
  },
  {
    id: 'ninjutsu_earth_spikes',
    name: 'Estacas de Rocha',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'terra',
    describe: (lvl) =>
      lvl === 1
        ? '[Terra] Erupções de pedra surgem sob inimigos próximos com atordoamento.'
        : `[Terra] Nível ${lvl}: mais erupções simultâneas, área e dano sísmico maiores.`,
  },
  {
    id: 'ninjutsu_lightning',
    name: 'Raio em Cadeia',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'raio',
    describe: (lvl) =>
      lvl === 1
        ? '[Raio] Dispara relâmpago que salta entre inimigos próximos.'
        : `[Raio] Nível ${lvl}: mais saltos de raio, +dano elétrico e recarga menor.`,
  },
  {
    id: 'ninjutsu_wind_blade',
    name: 'Lâmina de Vento',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'vento',
    describe: (lvl) =>
      lvl === 1
        ? '[Vento] Dispara lâminas de ar ultrarrápidas que atravessam múltiplos alvos.'
        : `[Vento] Nível ${lvl}: mais lâminas, perfuração extra e recarga reduzida.`,
  },
  {
    id: 'passive_vitality',
    name: 'Corpo de Aço',
    school: 'passiva',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    describe: () => '+25 HP máximo e restaura 30 HP na hora.',
  },
  {
    id: 'passive_shadow_step',
    name: 'Passo das Sombras',
    school: 'passiva',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    describe: () => '+10% velocidade e -10% recarga da esquiva com fumaça.',
  },
  {
    id: 'passive_magnet',
    name: 'Ímã de Chakra',
    school: 'passiva',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    describe: () => '+25% raio de coleta de orbes de chakra (XP).',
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
