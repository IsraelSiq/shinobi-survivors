import type {
  ElementDefinition,
  ElementId,
  EnemyArchetype,
  FusionSkillId,
  RankDefinition,
  ShinobiRankId,
  SkillId,
  SkillSchool,
  SpecialCardCategory,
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

export const FUSION_SKILL_IDS: FusionSkillId[] = [
  'fusion_wood',
  'fusion_ice',
  'fusion_storm',
  'fusion_steam',
  'fusion_lava',
  'fusion_scorch',
  'fusion_plasma',
  'fusion_magnetism',
  'fusion_blast',
  'fusion_electric_typhoon',
];

export const SCHOOL_META: Record<
  SkillSchool,
  { label: string; color: number; hex: string }
> = {
  armamento: { label: 'Armamento', color: 0x94a3b8, hex: '#94a3b8' },
  taijutsu: { label: 'Taijutsu', color: 0x22c55e, hex: '#22c55e' },
  genjutsu: { label: 'Genjutsu', color: 0xa855f7, hex: '#a855f7' },
  ninjutsu: { label: 'Ninjutsu', color: 0xf97316, hex: '#f97316' },
  fusao: { label: 'Fusão Dupla', color: 0xe879f9, hex: '#e879f9' },
  passiva: { label: 'Passiva', color: 0x38bdf8, hex: '#38bdf8' },
  ocular: { label: 'Poder Ocular', color: 0xe11d48, hex: '#e11d48' },
  invocacao: { label: 'Invocação', color: 0x10b981, hex: '#10b981' },
  proibido: { label: 'Proibido', color: 0xf59e0b, hex: '#f59e0b' },
};

export interface SkillDefinition {
  id: SkillId;
  name: string;
  school: SkillSchool;
  maxLevel: number;
  consumesJutsuSlot: boolean;
  requiredElement?: ElementId;
  requiredElements?: [ElementId, ElementId];
  minLevel?: number;
  specialCategory?: SpecialCardCategory;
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
    id: 'fusion_wood',
    name: 'Fusão: Madeira',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['agua', 'terra'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Água + Terra] Raízes prendem (1s) e troncos esmagam hordas próximas.'
        : lvl === 10
          ? '[Água + Terra] FLORESTA VIVA: raízes contínuas de alcance massivo (+50% Ultimate)!'
          : `[Água + Terra] Nível ${lvl}: raízes mais amplas, +dano e prisão prolongada.`,
  },
  {
    id: 'fusion_ice',
    name: 'Fusão: Gelo',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['agua', 'vento'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Água + Vento] Dispara estilhaços perfurantes com lentidão glacial.'
        : lvl === 10
          ? '[Água + Vento] ESPELHOS DE CRISTAL: congela inimigos por 1s (+50% Ultimate)!'
          : `[Água + Vento] Nível ${lvl}: mais estilhaços glaciais, perfuração e dano maiores.`,
  },
  {
    id: 'fusion_storm',
    name: 'Fusão: Tempestade',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['agua', 'raio'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Água + Raio] Feixes teleguiados eletrificam múltiplos inimigos em área.'
        : lvl === 10
          ? '[Água + Raio] DILÚVIO ELÉTRICO: tempestade contínua de raios (+50% Ultimate)!'
          : `[Água + Raio] Nível ${lvl}: mais feixes elétricos, área maior e recarga menor.`,
  },
  {
    id: 'fusion_steam',
    name: 'Fusão: Vapor',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['agua', 'fogo'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Água + Fogo] Nuvem escaldante persistente derrete inimigos ao redor.'
        : lvl === 10
          ? '[Água + Fogo] CALDEIRA: nuvem gigante escaldante ao redor (+50% Ultimate)!'
          : `[Água + Fogo] Nível ${lvl}: nuvem de vapor maior, dano contínuo e lentidão maiores.`,
  },
  {
    id: 'fusion_lava',
    name: 'Fusão: Lava',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['fogo', 'terra'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo + Terra] Cria poças de magma persistentes de dano alto sob hordas.'
        : lvl === 10
          ? '[Fogo + Terra] RIO DE MAGMA: múltiplas poças incandescentes (+50% Ultimate)!'
          : `[Fogo + Terra] Nível ${lvl}: poças maiores, duração estendida e +dano de magma.`,
  },
  {
    id: 'fusion_scorch',
    name: 'Fusão: Calor Abrasador',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['fogo', 'vento'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo + Vento] Esferas incandescentes disparam e explodem em hordas.'
        : lvl === 10
          ? '[Fogo + Vento] SÓIS GÊMEOS: explosões solares em cadeia (+50% Ultimate)!'
          : `[Fogo + Vento] Nível ${lvl}: mais esferas solares, explosão maior e +dano.`,
  },
  {
    id: 'fusion_plasma',
    name: 'Fusão: Plasma',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['fogo', 'raio'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo + Raio] Feixe incendiário perfurante atravessa linhas inteiras.'
        : lvl === 10
          ? '[Fogo + Raio] CANHÃO DE PLASMA: feixes ultrarrápidos devastadores (+50% Ultimate)!'
          : `[Fogo + Raio] Nível ${lvl}: feixe mais letal, recarga reduzida e +perfuração.`,
  },
  {
    id: 'fusion_magnetism',
    name: 'Fusão: Magnetismo',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['terra', 'vento'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Terra + Vento] Vórtice magnético puxa inimigos para um ponto e detona.'
        : lvl === 10
          ? '[Terra + Vento] SINGULARIDADE: puxa hordas amplas e detona (+50% Ultimate)!'
          : `[Terra + Vento] Nível ${lvl}: vórtice maior, puxão mais forte e +dano.`,
  },
  {
    id: 'fusion_blast',
    name: 'Fusão: Explosão',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['terra', 'raio'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Terra + Raio] Ondas sísmicas com detonação em cadeia em inimigos próximos.'
        : lvl === 10
          ? '[Terra + Raio] REAÇÃO EM CADEIA: detonações múltiplas massivas (+50% Ultimate)!'
          : `[Terra + Raio] Nível ${lvl}: mais detonações, raio ampliado e +dano explosivo.`,
  },
  {
    id: 'fusion_electric_typhoon',
    name: 'Fusão: Tufão Elétrico',
    school: 'fusao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElements: ['vento', 'raio'],
    minLevel: 25,
    describe: (lvl) =>
      lvl === 1
        ? '[Vento + Raio] Tornado eletrificado varre a arena puxando e atordoando.'
        : lvl === 10
          ? '[Vento + Raio] OLHO DO TUFÃO: tempestade ciclônica gigante (+50% Ultimate)!'
          : `[Vento + Raio] Nível ${lvl}: tornado maior, pulsos mais rápidos e +dano.`,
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
  {
    id: 'special_substitution',
    name: 'Tronco Explosivo',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    specialCategory: 'especial',
    describe: (lvl) =>
      lvl === 1
        ? 'Ao esquivar, deixa um tronco com selo explosivo que detona inimigos próximos.'
        : `Nível ${lvl}: explosão maior e +dano do selo explosivo na esquiva.`,
  },
  {
    id: 'summon_toad',
    name: 'Pacto do Sapo',
    school: 'invocacao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    specialCategory: 'invocacao',
    describe: (lvl) => {
      if (lvl === 1) return 'Invoca um Sapo aliado que salta sobre hordas causando impacto em área.';
      if (lvl === 10) return 'MODO SÁBIO DOS SAPOS: Energia Natural máxima (+35% dano e saltos gigantes)!';
      return `Nível ${lvl}: sapo mais forte, saltos mais rápidos e maior impacto (Nv.10 = Modo Sábio).`;
    },
  },
  {
    id: 'summon_serpent',
    name: 'Pacto da Serpente',
    school: 'invocacao',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    specialCategory: 'invocacao',
    describe: (lvl) => {
      if (lvl === 1) return 'Invoca uma Serpente que orbita e aplica veneno contínuo em inimigos.';
      if (lvl === 10) return 'MODO SÁBIO DAS SERPENTES: veneno letal e esquiva ultrarrápida!';
      return `Nível ${lvl}: veneno mais intenso e alcance maior (Nv.10 = Modo Sábio).`;
    },
  },
  {
    id: 'eye_crimson',
    name: 'Olho Carmesim',
    school: 'ocular',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    specialCategory: 'ocular',
    describe: (lvl) =>
      lvl === 1
        ? '[Passiva Ocular] +10% chance de crítico (2× dano) e contra-ataque ao esquivar.'
        : `[Passiva Ocular] Nível ${lvl}: +5% crítico cumulativo e contra-ataque mais letal.`,
  },
  {
    id: 'eye_mist',
    name: 'Olho da Névoa',
    school: 'ocular',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    specialCategory: 'ocular',
    describe: (lvl) =>
      lvl === 1
        ? '[Passiva Ocular] Visão 360°: +20% alcance de coleta, +15% dano geral e aura ampliada.'
        : `[Passiva Ocular] Nível ${lvl}: +8% dano geral e visão tática expandida.`,
  },
  {
    id: 'eye_astral',
    name: 'Olho Astral',
    school: 'ocular',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    specialCategory: 'ocular',
    describe: (lvl) =>
      lvl === 1
        ? '[Passiva Ocular] Pulso gravitacional periódico puxa e esmaga inimigos próximos.'
        : `[Passiva Ocular] Nível ${lvl}: pulso gravitacional mais forte, rápido e amplo.`,
  },
  {
    id: 'forbidden_eight_gates',
    name: 'Portões Internos',
    school: 'proibido',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    specialCategory: 'proibido',
    describe: (lvl) =>
      `[Proibido] Nível ${lvl}: +18% dano e +6% velocidade; custa 15% do HP atual ao abrir o portão.`,
  },
  {
    id: 'forbidden_reaper_seal',
    name: 'Selo do Ceifador',
    school: 'proibido',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    specialCategory: 'proibido',
    describe: (lvl) =>
      lvl === 1
        ? '[Proibido] Onda sombria periódica executa inimigos com pouca vida (-10 HP máx.).'
        : `[Proibido] Nível ${lvl}: onda mais rápida e limiar de execução maior (-5 HP máx.).`,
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
  rogue_cloak: {
    id: 'rogue_cloak',
    textureKey: 'evt_rogue',
    hp: 280,
    speed: 126,
    damage: 22,
    xpValue: 95,
    radius: 22,
    isBoss: true,
  },
};

export const SKILL_BY_ID: Record<SkillId, SkillDefinition> = Object.fromEntries(
  SKILL_DEFINITIONS.map((s) => [s.id, s])
) as Record<SkillId, SkillDefinition>;
