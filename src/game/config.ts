import type {
  AnbuSkillId,
  ElementDefinition,
  ElementId,
  EnemyArchetype,
  FusionSkillId,
  RankDefinition,
  ShinobiRankId,
  SkillId,
  SkillSchool,
  SpecialCardCategory,
  TripleFusionSkillId,
} from './types';

export const WORLD_SIZE = 3200;
export const MAX_CARD_LEVEL = 10;

export const PLAYER_BASE = {
  maxHp: 100,
  moveSpeed: 158,
  pickupRadius: 82,
  dodgeCooldownMs: 3800,
  dodgeDurationMs: 210,
  dodgeSpeedMultiplier: 2.45,
  invulnAfterHitMs: 420,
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
    minLevel: 80,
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
    passiveDescription:
      'Habilidades de Fogo aplicam Queimadura acumulável (até 5x) por tempo limitado e liberam Bola de Fogo.',
    color: 0xf97316,
    hex: '#f97316',
    signatureSkill: 'ninjutsu_fireball',
  },
  {
    id: 'agua',
    name: 'Água',
    passiveName: 'Fluxo Vital',
    passiveDescription:
      'Habilidades de Água ativam Regeneração temporária acumulável (até 3x) e liberam Onda Torrencial.',
    color: 0x0ea5e9,
    hex: '#0ea5e9',
    signatureSkill: 'ninjutsu_water_wave',
  },
  {
    id: 'terra',
    name: 'Terra',
    passiveName: 'Pele de Rocha',
    passiveDescription:
      'Habilidades de Terra ativam Defesa temporária acumulável (até 3x) e liberam Estacas de Rocha.',
    color: 0xd97706,
    hex: '#d97706',
    signatureSkill: 'ninjutsu_earth_spikes',
  },
  {
    id: 'raio',
    name: 'Raio',
    passiveName: 'Eletrificação',
    passiveDescription:
      'Habilidades de Raio eletrificam alvos com propagação limitada e liberam Raio em Cadeia.',
    color: 0x38bdf8,
    hex: '#38bdf8',
    signatureSkill: 'ninjutsu_lightning',
  },
  {
    id: 'vento',
    name: 'Vento',
    passiveName: 'Brisa Cortante',
    passiveDescription:
      'Habilidades de Vento ativam Mobilidade temporária (velocidade e esquiva, até 3x) e liberam Lâmina de Vento.',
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

export const ANBU_SKILL_IDS: AnbuSkillId[] = [
  'taijutsu_meteor_heel',
  'genjutsu_pale_moon',
  'fire_solar_crown',
  'water_leviathan',
  'earth_avalanche',
  'lightning_judgment',
  'wind_thousand_cuts',
];

export const TRIPLE_FUSION_SKILL_IDS: TripleFusionSkillId[] = [
  'triple_dust',
  'triple_glacial_cyclone',
  'triple_tectonic_eruption',
  'triple_seismic_meteor',
  'triple_phoenix_bolt',
  'triple_boiling_tempest',
  'triple_scalding_mist',
  'triple_frozen_forest',
  'triple_storm_swamp',
  'triple_iron_tempest',
];

export const TRIPLE_FUSION_NAMES: Record<string, string> = {
  'fogo+terra+vento': 'Poeira (Partícula)',
  'agua+raio+vento': 'Ciclone Glacial',
  'agua+fogo+terra': 'Erupção Tectônica',
  'fogo+raio+terra': 'Meteoro Sísmico',
  'fogo+raio+vento': 'Fênix Relâmpago',
  'agua+fogo+raio': 'Tempestade Fervente',
  'agua+fogo+vento': 'Névoa Escaldante',
  'agua+terra+vento': 'Floresta Glacial',
  'agua+raio+terra': 'Pântano Tempestuoso',
  'raio+terra+vento': 'Tempestade de Ferro',
};

export function getTripleFusionName(
  a: ElementId,
  b: ElementId,
  c: ElementId
): string | null {
  if (a === b || b === c || a === c) return null;
  const key = [a, b, c].sort().join('+');
  return TRIPLE_FUSION_NAMES[key] ?? null;
}

export const SCHOOL_META: Record<
  SkillSchool,
  { label: string; color: number; hex: string }
> = {
  armamento: { label: 'Armamento', color: 0x94a3b8, hex: '#94a3b8' },
  taijutsu: { label: 'Taijutsu', color: 0x22c55e, hex: '#22c55e' },
  genjutsu: { label: 'Genjutsu', color: 0xa855f7, hex: '#a855f7' },
  ninjutsu: { label: 'Ninjutsu', color: 0xf97316, hex: '#f97316' },
  fusao: { label: 'Fusão Dupla', color: 0xe879f9, hex: '#e879f9' },
  fusao_tripla: { label: 'Fusão Tripla', color: 0xfacc15, hex: '#facc15' },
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
  requiredTripleElements?: [ElementId, ElementId, ElementId];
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
        ? 'Invoca clone orbital que dispara shurikens extras ao seu lado.'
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
  // --- Técnicas Anbu (Nv. 45+) ---
  {
    id: 'taijutsu_meteor_heel',
    name: 'Calcanhar Meteoro',
    school: 'taijutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    minLevel: 45,
    describe: (lvl) =>
      lvl === 1
        ? '[Anbu] Impacto meteórico esmaga a área com dano físico massivo.'
        : lvl === 5
          ? '[Anbu] Marco I: queda gera 4 ondas de choque radiais.'
          : lvl === 10
            ? '[Anbu] IMPACTO CELESTE: cratera massiva que atordoa por 1s!'
            : `[Anbu] Nível ${lvl}: maior raio de impacto, +dano e recarga reduzida.`,
  },
  {
    id: 'genjutsu_pale_moon',
    name: 'Lua Ilusória',
    school: 'genjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    minLevel: 45,
    describe: (lvl) =>
      lvl === 1
        ? '[Anbu] Congela inimigos num domínio lunar de 260px por 2s.'
        : lvl === 5
          ? '[Anbu] Marco I: dano acumulado explode ao fim do congelamento (+30%).'
          : lvl === 10
            ? '[Anbu] ECLIPSE: congela toda a tela por 3s com explosão lunar!'
            : `[Anbu] Nível ${lvl}: domínio mais amplo, dano maior e recarga reduzida.`,
  },
  {
    id: 'fire_solar_crown',
    name: 'Coroa Solar',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'fogo',
    minLevel: 45,
    describe: (lvl) =>
      lvl === 1
        ? '[Anbu • Fogo] Anel solar expande até 400px incinerando hordas.'
        : lvl === 5
          ? '[Anbu • Fogo] Marco I: o anel retorna ao centro aplicando dano duplo.'
          : lvl === 10
            ? '[Anbu • Fogo] SOL NASCENTE: núcleo solar persistente queima por 4s!'
            : `[Anbu • Fogo] Nível ${lvl}: anel solar mais intenso e recarga menor.`,
  },
  {
    id: 'water_leviathan',
    name: 'Leviatã das Marés',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'agua',
    minLevel: 45,
    describe: (lvl) =>
      lvl === 1
        ? '[Anbu • Água] Serpente abissal atravessa a tela arrastando inimigos.'
        : lvl === 5
          ? '[Anbu • Água] Marco I: o Leviatã faz curva e retorna varrendo a arena.'
          : lvl === 10
            ? '[Anbu • Água] MARÉ VIVA: alaga toda a arena por 5s com lentidão global!'
            : `[Anbu • Água] Nível ${lvl}: onda mais larga, +dano e recarga reduzida.`,
  },
  {
    id: 'earth_avalanche',
    name: 'Avalanche da Montanha',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'terra',
    minLevel: 45,
    describe: (lvl) =>
      lvl === 1
        ? '[Anbu • Terra] Rochas colossais rolam esmagando inimigos em linha.'
        : lvl === 5
          ? '[Anbu • Terra] Marco I: rochas fragmentam em estilhaços ao impactar.'
          : lvl === 10
            ? '[Anbu • Terra] DESLIZAMENTO: avalanche simultânea nas 4 direções!'
            : `[Anbu • Terra] Nível ${lvl}: mais rochas, +dano sísmico e recarga menor.`,
  },
  {
    id: 'lightning_judgment',
    name: 'Julgamento do Trovão',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'raio',
    minLevel: 45,
    describe: (lvl) =>
      lvl === 1
        ? '[Anbu • Raio] Pilar de raio massivo cai sobre o maior grupo inimigo.'
        : lvl === 5
          ? '[Anbu • Raio] Marco I: pilar elétrico persiste por 2s fulminando a área.'
          : lvl === 10
            ? '[Anbu • Raio] CÉU PARTIDO: 5 pilares de julgamento simultâneos!'
            : `[Anbu • Raio] Nível ${lvl}: pilares mais largos, +dano e recarga reduzida.`,
  },
  {
    id: 'wind_thousand_cuts',
    name: 'Mil Cortes do Céu',
    school: 'ninjutsu',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredElement: 'vento',
    minLevel: 45,
    describe: (lvl) =>
      lvl === 1
        ? '[Anbu • Vento] Centenas de cortes cortam a arena por 1,5s.'
        : lvl === 5
          ? '[Anbu • Vento] Marco I: tempestade de cortes estendida para 2,5s.'
          : lvl === 10
            ? '[Anbu • Vento] CÉU CORTANTE: cortes aplicam sangramento contínuo letal!'
            : `[Anbu • Vento] Nível ${lvl}: mais cortes por segundo e +dano.`,
  },
  // --- Fusões Triplas (Kage — Nv. 60+, 1 por run) ---
  {
    id: 'triple_dust',
    name: 'Fusão Tripla: Poeira (Partícula)',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['fogo', 'terra', 'vento'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo+Terra+Vento] Prisma geométrico de desintegração com altíssimo dano em área.'
        : lvl === 10
          ? '[Fogo+Terra+Vento] DESINTEGRAÇÃO ABSOLUTA: prisma colossal (+80% Ultimate Suprema)!'
          : `[Fogo+Terra+Vento] Nível ${lvl}: prisma maior, dano extremo e recarga reduzida.`,
  },
  {
    id: 'triple_glacial_cyclone',
    name: 'Fusão Tripla: Ciclone Glacial',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['agua', 'vento', 'raio'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Água+Vento+Raio] Ciclone que puxa, congela e eletrifica hordas.'
        : lvl === 10
          ? '[Água+Vento+Raio] TEMPESTADE ZERO ABSOLUTO: ciclone gigante (+80% Ultimate Suprema)!'
          : `[Água+Vento+Raio] Nível ${lvl}: ciclone mais amplo, congelamento e choque maiores.`,
  },
  {
    id: 'triple_tectonic_eruption',
    name: 'Fusão Tripla: Erupção Tectônica',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['fogo', 'agua', 'terra'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo+Água+Terra] O chão racha e jorra vapor e magma em linhas radiais.'
        : lvl === 10
          ? '[Fogo+Água+Terra] CATACLISMO VULCÂNICO: 8 fissuras incandescentes (+80% Ultimate Suprema)!'
          : `[Fogo+Água+Terra] Nível ${lvl}: mais fissuras radiais, +dano de magma e vapor.`,
  },
  {
    id: 'triple_seismic_meteor',
    name: 'Fusão Tripla: Meteoro Sísmico',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['fogo', 'terra', 'raio'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo+Terra+Raio] Meteoro carregado cai com onda de choque elétrica.'
        : lvl === 10
          ? '[Fogo+Terra+Raio] EXTINÇÃO ESTELAR: meteoros duplos eletrificados (+80% Ultimate Suprema)!'
          : `[Fogo+Terra+Raio] Nível ${lvl}: impacto mais amplo, atordoamento e +dano.`,
  },
  {
    id: 'triple_phoenix_bolt',
    name: 'Fusão Tripla: Fênix Relâmpago',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['fogo', 'vento', 'raio'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo+Vento+Raio] Ave de plasma atravessa a arena em zigue-zague fulminante.'
        : lvl === 10
          ? '[Fogo+Vento+Raio] RENASCER DO PLASMA: 3 fênix varrem a arena (+80% Ultimate Suprema)!'
          : `[Fogo+Vento+Raio] Nível ${lvl}: mais saltos em zigue-zague e +dano de plasma.`,
  },
  {
    id: 'triple_boiling_tempest',
    name: 'Fusão Tripla: Tempestade Fervente',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['fogo', 'agua', 'raio'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo+Água+Raio] Nuvem de vapor escaldante descarrega raios contínuos.'
        : lvl === 10
          ? '[Fogo+Água+Raio] DILÚVIO SOLAR: nuvem tempestuosa gigante (+80% Ultimate Suprema)!'
          : `[Fogo+Água+Raio] Nível ${lvl}: nuvem maior, mais relâmpagos e +dano.`,
  },
  {
    id: 'triple_scalding_mist',
    name: 'Fusão Tripla: Névoa Escaldante',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['fogo', 'agua', 'vento'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Fogo+Água+Vento] Furacão de vapor derrete inimigos e espalha queimadura.'
        : lvl === 10
          ? '[Fogo+Água+Vento] VÓRTICE DE VAPOR: furacão escaldante amplo (+80% Ultimate Suprema)!'
          : `[Fogo+Água+Vento] Nível ${lvl}: furacão mais largo e queimadura intensificada.`,
  },
  {
    id: 'triple_frozen_forest',
    name: 'Fusão Tripla: Floresta Glacial',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['agua', 'terra', 'vento'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Água+Terra+Vento] Árvores de gelo brotam prendendo e estilhaçando em cadeia.'
        : lvl === 10
          ? '[Água+Terra+Vento] BOSQUE DE CRISTAL: estilhaços glaciais em cadeia (+80% Ultimate Suprema)!'
          : `[Água+Terra+Vento] Nível ${lvl}: mais árvores glaciais, +dano e congelamento.`,
  },
  {
    id: 'triple_storm_swamp',
    name: 'Fusão Tripla: Pântano Tempestuoso',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['agua', 'terra', 'raio'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Água+Terra+Raio] Pântano eletrificado prende e paralisa hordas continuamente.'
        : lvl === 10
          ? '[Água+Terra+Raio] ABISMO ELÉTRICO: pântano gigante paralisante (+80% Ultimate Suprema)!'
          : `[Água+Terra+Raio] Nível ${lvl}: área maior, paralisia mais longa e +dano.`,
  },
  {
    id: 'triple_iron_tempest',
    name: 'Fusão Tripla: Tempestade de Ferro',
    school: 'fusao_tripla',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: true,
    requiredTripleElements: ['terra', 'vento', 'raio'],
    minLevel: 80,
    describe: (lvl) =>
      lvl === 1
        ? '[Terra+Vento+Raio] Fragmentos metálicos magnetizados orbitam e disparam.'
        : lvl === 10
          ? '[Terra+Vento+Raio] TEMPESTADE MAGNÉTICA: enxame de lâminas de ferro (+80% Ultimate Suprema)!'
          : `[Terra+Vento+Raio] Nível ${lvl}: mais fragmentos magnetizados e +dano.`,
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
    id: 'passive_quick_seals',
    name: 'Selos Rápidos',
    school: 'passiva',
    maxLevel: MAX_CARD_LEVEL,
    consumesJutsuSlot: false,
    describe: (lvl) =>
      `-${lvl * 5}% tempo de conjuração de ataques e jutsus (respeita limite mínimo; não altera cooldown).`,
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
    displayName: 'Ronin',
    textureKey: 'enemy_bandit',
    hp: 34,
    speed: 102,
    damage: 12,
    defense: 0,
    xpValue: 10,
    radius: 15,
  },
  kunoichi: {
    id: 'kunoichi',
    displayName: 'Kunoichi',
    textureKey: 'enemy_kunoichi',
    hp: 26,
    speed: 142,
    damage: 14,
    defense: 0,
    xpValue: 14,
    radius: 14,
  },
  samurai: {
    id: 'samurai',
    displayName: 'Samurai',
    textureKey: 'enemy_samurai',
    hp: 112,
    speed: 74,
    damage: 22,
    defense: 0.15,
    xpValue: 28,
    radius: 20,
  },
  archer: {
    id: 'archer',
    displayName: 'Arqueiro Shinobi',
    textureKey: 'enemy_bandit',
    hp: 40,
    speed: 94,
    damage: 15,
    defense: 0,
    xpValue: 18,
    radius: 15,
  },
  stone_fist_monk: {
    id: 'stone_fist_monk',
    displayName: 'Monge de Pedra',
    textureKey: 'enemy_samurai',
    hp: 170,
    speed: 58,
    damage: 28,
    defense: 0.25,
    xpValue: 34,
    radius: 22,
  },
  ghost: {
    id: 'ghost',
    displayName: 'Espectro',
    textureKey: 'enemy_kunoichi',
    hp: 52,
    speed: 112,
    damage: 18,
    defense: 0.05,
    xpValue: 22,
    radius: 15,
  },
  crow: {
    id: 'crow',
    displayName: 'Corvo Espião',
    textureKey: 'enemy_kunoichi',
    hp: 30,
    speed: 136,
    damage: 11,
    defense: 0,
    xpValue: 16,
    radius: 14,
  },
  oni_boss: {
    id: 'oni_boss',
    displayName: 'Oni Samurai',
    textureKey: 'enemy_oni_boss',
    hp: 2200,
    speed: 90,
    damage: 34,
    defense: 0.35,
    xpValue: 220,
    radius: 30,
    isBoss: true,
  },
  rogue_cloak: {
    id: 'rogue_cloak',
    displayName: 'Mestre do Genjutsu',
    textureKey: 'evt_rogue',
    hp: 1650,
    speed: 112,
    damage: 28,
    defense: 0.28,
    xpValue: 180,
    radius: 22,
    isBoss: true,
  },
};

export const SKILL_BY_ID: Record<SkillId, SkillDefinition> = Object.fromEntries(
  SKILL_DEFINITIONS.map((s) => [s.id, s])
) as Record<SkillId, SkillDefinition>;
