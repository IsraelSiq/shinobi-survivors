import Phaser from 'phaser';
import {
  ENEMY_ART_MAP,
  PICKUP_ART_MAP,
  VILLAGE_DECOR_PROPS,
  getElementIconFrame,
  getSkillIconFrame,
  playAnimSafe,
  resolveTextureKey,
  spawnArtVfx,
} from '../art';
import {
  CastController,
  type CastCompletion,
  type TemporalModifiers,
} from '../casting';
import {
  ELECTRIFY_CHAIN_DAMAGE_RATIO,
  activatePassivesForSkill,
  applyOnHitPassiveEffects,
  selectElectrifyChainTargets,
  type OnHitPassiveKind,
} from '../passives';
import { STATUS_EFFECT_SPECS, StatusContainer } from '../status';
import {
  ANBU_SKILL_IDS,
  ELEMENT_BY_ID,
  ENEMY_ARCHETYPES,
  FUSION_SKILL_IDS,
  PLAYER_BASE,
  RANK_BY_ID,
  SKILL_BY_ID,
  TRIPLE_FUSION_SKILL_IDS,
  WORLD_SIZE,
} from '../config';
import {
  EVENT_BY_ID,
  createInitialRunConditions,
  createSeededRng,
  pickNextDynamicEvent,
  rollSpecialCardOptions,
} from '../events';
import {
  applyEnemyDefense,
  computeDifficultyState,
  pickNextBossAttack,
} from '../difficulty';
import { loadSaveData, recordRunResult } from '../storage';
import { registerGameTextures } from '../textures';
import type {
  AnbuSkillId,
  BossArchetypeId,
  BossAttackId,
  DynamicEventId,
  ElementDefinition,
  EnemyArchetype,
  FusionSkillId,
  PlayerStats,
  RunConditionState,
  SaveData,
  SkillLevels,
  TripleFusionSkillId,
  UpgradeOption,
} from '../types';
import {
  ULTIMATE_MAX_CHARGE,
  addUltimateCharge,
  addUltimateChargeFromDamage,
  addUltimateChargeFromKill,
  getFusionSynergyMultiplier,
  getTripleFusionSynergyMultiplier,
  getUltimateDefinition,
  hasAnyTripleFusion,
} from '../ultimate';
import {
  KAGE_MIN_LEVEL,
  addXp,
  applyUpgrade,
  chooseElement,
  countActiveJutsus,
  createInitialPlayerStats,
  createInitialSkillLevels,
  discoverNextElement,
  getMaxJutsuSlots,
  getPendingElementChoices,
  getRankForLevel,
  rollUpgradeOptions,
} from '../upgrades';

type GamePhase = 'title' | 'playing' | 'levelup' | 'element_choice' | 'special_card' | 'gameover';

interface ActiveEventState {
  id: DynamicEventId;
  title: string;
  accentHex: string;
  progress: number;
  target: number;
  endsAtMs: number;
  centerX: number;
  centerY: number;
  radius: number;
  visuals: Phaser.GameObjects.GameObject[];
  runnerSprite?: Phaser.GameObjects.Sprite;
  rogueEnemy?: EnemyEntity;
}

interface EnemyEntity extends Phaser.Physics.Arcade.Sprite {
  archetype: EnemyArchetype;
  hp: number;
  maxHp: number;
  defense: number;
  scaledDamage: number;
  scaledSpeed: number;
  slowUntil: number;
  stunUntil: number;
  burnUntil: number;
  nextBurnTickMs: number;
  poisonUntil: number;
  nextPoisonTickMs: number;
  knockbackUntil: number;
  hitFlashUntil: number;
  status: StatusContainer;
  paleMoonUntilMs?: number;
  paleMoonAccumDmg?: number;
  nextBossAttackMs?: number;
  lastBossAttackId?: BossAttackId | null;
  bossDashUntilMs?: number;
  bossDashVx?: number;
  bossDashVy?: number;
  bossArmorBuffUntilMs?: number;
  isEventPillar?: boolean;
  isEventRogue?: boolean;
}

interface EnemyProjectileEntity extends Phaser.Physics.Arcade.Sprite {
  damage: number;
  slowMs?: number;
  expiresAt: number;
}

interface PendingBossTelegraph {
  boss: EnemyEntity;
  attackId: BossAttackId;
  executeAtMs: number;
  visuals: Phaser.GameObjects.GameObject[];
  targetX: number;
  targetY: number;
  angle: number;
  extraPoints?: Array<{ x: number; y: number }>;
  damage: number;
}

interface ProjectileEntity extends Phaser.Physics.Arcade.Sprite {
  kind: 'kunai' | 'fireball' | 'water_wave' | 'wind_blade' | 'ice_shard' | 'scorch_orb' | 'plasma_bolt';
  damage: number;
  pierceLeft: number;
  explosionRadius: number;
  knockback: number;
  slowMs: number;
  freezeMs?: number;
  fromUltimate?: boolean;
  expiresAt: number;
  hitIds: Set<number>;
}

interface GroundZone {
  visual: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  radius: number;
  damage: number;
  color: number;
  slowMs: number;
  stunMs?: number;
  fromUltimate?: boolean;
  onHitPassives?: OnHitPassiveKind[];
  expiresAtMs: number;
  nextTickMs: number;
  followPlayer?: boolean;
}

interface PickupEntity extends Phaser.Physics.Arcade.Sprite {
  kind: 'xp' | 'heal' | 'sealed_scroll';
  value: number;
}

export class GameScene extends Phaser.Scene {
  private phase: GamePhase = 'title';
  private stats!: PlayerStats;
  private skills!: SkillLevels;
  private saveData!: SaveData;

  private player!: Phaser.Physics.Arcade.Sprite;
  private genjutsuRing!: Phaser.GameObjects.Arc;
  private genjutsuPulse!: Phaser.GameObjects.Arc;
  private castGraphics!: Phaser.GameObjects.Graphics;
  private castController = new CastController();
  private playerStatus = new StatusContainer();
  private activeSkillOnHitPassives: OnHitPassiveKind[] = [];

  private enemies!: Phaser.Physics.Arcade.Group;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private enemyProjectiles!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private bossTelegraphs: PendingBossTelegraph[] = [];
  private bossSpawnCount = 0;
  private playerSlowUntilMs = 0;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
    ONE: Phaser.Input.Keyboard.Key;
    TWO: Phaser.Input.Keyboard.Key;
    THREE: Phaser.Input.Keyboard.Key;
    FOUR: Phaser.Input.Keyboard.Key;
    FIVE: Phaser.Input.Keyboard.Key;
    Q: Phaser.Input.Keyboard.Key;
    R: Phaser.Input.Keyboard.Key;
    L: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    I: Phaser.Input.Keyboard.Key;
    U: Phaser.Input.Keyboard.Key;
    F: Phaser.Input.Keyboard.Key;
    K: Phaser.Input.Keyboard.Key;
    B: Phaser.Input.Keyboard.Key;
  };

  // Virtual touch joystick
  private joyPointerId: number | null = null;
  private joyOrigin = new Phaser.Math.Vector2();
  private joyVector = new Phaser.Math.Vector2();
  private joyBase!: Phaser.GameObjects.Arc;
  private joyKnob!: Phaser.GameObjects.Arc;

  // Timers & state (ms in run time, paused during levelup)
  private elapsedMs = 0;
  private nextSpawnMs = 400;
  private nextBossSec = 60;
  private nextGenjutsuTickMs = 0;
  private nextCloneFireMs = 1100;
  private nextToadLeapMs = 1500;
  private nextSerpentTickMs = 700;
  private nextFusionMs: Record<FusionSkillId, number> = Object.fromEntries(
    FUSION_SKILL_IDS.map((id) => [id, 1400])
  ) as Record<FusionSkillId, number>;
  private nextAnbuMs: Record<AnbuSkillId, number> = Object.fromEntries(
    ANBU_SKILL_IDS.map((id) => [id, 1600])
  ) as Record<AnbuSkillId, number>;
  private nextTripleFusionMs: Record<TripleFusionSkillId, number> = Object.fromEntries(
    TRIPLE_FUSION_SKILL_IDS.map((id) => [id, 1500])
  ) as Record<TripleFusionSkillId, number>;
  private pendingGuaranteedAnbu = false;
  private pendingGuaranteedDual = false;
  private pendingGuaranteedTriple = false;
  private groundZones: GroundZone[] = [];
  private pendingMagnetBlasts: { x: number; y: number; radius: number; damage: number; detonateAtMs: number }[] = [];
  private pendingPaleMoonBursts: { targets: EnemyEntity[]; detonateAtMs: number; minDamage: number }[] = [];
  private isFiringUltimate = false;
  private cloneSprites: Phaser.GameObjects.Image[] = [];
  private toadSprite: Phaser.GameObjects.Sprite | null = null;
  private serpentSprite: Phaser.GameObjects.Image | null = null;
  private armedLogs: Array<{
    sprite: Phaser.GameObjects.Image;
    detonateAtMs: number;
    radius: number;
    damage: number;
  }> = [];
  private activeToadLeap: {
    startX: number;
    startY: number;
    targetX: number;
    targetY: number;
    startMs: number;
    endMs: number;
    radius: number;
    damage: number;
    isSage: boolean;
  } | null = null;

  // Dynamic events & rare conditions
  private runSeed: number | null = null;
  private rng: () => number = Math.random;
  private debugEnabled = false;
  private debugGodMode = false;
  private runConditions: RunConditionState = createInitialRunConditions();
  private lowHpToastShown = false;
  private noDmgToastShown = false;
  private activeEvent: ActiveEventState | null = null;
  private nextEventMs = 35000;
  private lastEventId: DynamicEventId | null = null;
  private pendingSpecialScrolls = 0;
  private eventHudText!: Phaser.GameObjects.Text;
  private eventArrow!: Phaser.GameObjects.Triangle;
  private debugHudText!: Phaser.GameObjects.Text;
  private activeBanners: Phaser.GameObjects.Text[] = [];

  private invulnUntilMs = 0;
  private dodgeReadyAtMs = 0;
  private dodgeEndAtMs = 0;
  private dodgeDir = new Phaser.Math.Vector2(1, 0);
  private lastMoveDir = new Phaser.Math.Vector2(1, 0);
  private nextEnemyUid = 1;

  // HUD & overlays (camera-fixed directly on scene so hit-testing matches screen coords)
  private xpBarBg!: Phaser.GameObjects.Rectangle;
  private hpBarBg!: Phaser.GameObjects.Rectangle;
  private hpBarMaxW = 206;
  private hpBarFill!: Phaser.GameObjects.Rectangle;
  private hpText!: Phaser.GameObjects.Text;
  private xpBarFill!: Phaser.GameObjects.Rectangle;
  private levelText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private difficultyText!: Phaser.GameObjects.Text;
  private killsText!: Phaser.GameObjects.Text;
  private skillsHudText!: Phaser.GameObjects.Text;
  private bossBarBg!: Phaser.GameObjects.Rectangle;
  private bossBarFill!: Phaser.GameObjects.Rectangle;
  private bossBarText!: Phaser.GameObjects.Text;
  private bossBarMaxW = 280;
  private dodgeBtnBg!: Phaser.GameObjects.Arc;
  private dodgeBtnLabel!: Phaser.GameObjects.Text;
  private ultimateBtnBg!: Phaser.GameObjects.Arc;
  private ultimateBtnLabel!: Phaser.GameObjects.Text;

  private overlayObjects: Phaser.GameObjects.GameObject[] = [];
  private currentUpgradeOptions: UpgradeOption[] = [];
  private currentElementOptions: ElementDefinition[] = [];
  private currentSpecialOptions: UpgradeOption[] = [];
  private pendingLevelUps = 0;

  constructor() {
    super('GameScene');
  }

  preload(): void {
    this.load.pack('art', 'assets/pack.json', 'art');
  }

  create(): void {
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get('seed');
    if (seedParam !== null && seedParam.trim() !== '' && !Number.isNaN(Number(seedParam))) {
      this.runSeed = Number(seedParam);
      this.rng = createSeededRng(this.runSeed);
    } else {
      this.runSeed = null;
      this.rng = Math.random;
    }
    this.debugEnabled = params.get('debug') === '1';

    registerGameTextures(this);
    this.saveData = loadSaveData();
    this.stats = createInitialPlayerStats();
    this.skills = createInitialSkillLevels();

    this.physics.world.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);

    // Arena ground: uses Gemini village tile when loaded, falling back to procedural dojo tile
    const groundKey = resolveTextureKey(this, 'art_village_tiles', 'arena_tile');
    const ground = this.add
      .tileSprite(WORLD_SIZE / 2, WORLD_SIZE / 2, WORLD_SIZE, WORLD_SIZE, groundKey, groundKey === 'art_village_tiles' ? 0 : undefined)
      .setDepth(0);
    if (groundKey === 'art_village_tiles') {
      ground.setTileScale(0.75, 0.75).setTint(0xc8d2c6);
      this.decorateVillageArena();
    }

    // Subtle arena boundary
    const border = this.add.graphics().setDepth(1);
    border.lineStyle(6, 0xef4444, 0.35);
    border.strokeRect(12, 12, WORLD_SIZE - 24, WORLD_SIZE - 24);

    // Genjutsu aura visuals under player
    this.genjutsuRing = this.add
      .circle(WORLD_SIZE / 2, WORLD_SIZE / 2, 100, 0xa855f7, 0.14)
      .setStrokeStyle(2.5, 0xc084fc, 0.75)
      .setVisible(false)
      .setDepth(4);
    this.genjutsuPulse = this.add
      .circle(WORLD_SIZE / 2, WORLD_SIZE / 2, 100, 0xa855f7, 0.08)
      .setStrokeStyle(1.5, 0xe879f9, 0.5)
      .setVisible(false)
      .setDepth(4);
    this.castGraphics = this.add.graphics().setDepth(14);

    // Player (animated Gemini shinobi with procedural fallback)
    const playerKey = resolveTextureKey(this, 'art_shinobi', 'player_shinobi');
    this.player = this.physics.add
      .sprite(WORLD_SIZE / 2, WORLD_SIZE / 2, playerKey)
      .setDepth(10)
      .setCollideWorldBounds(true);
    if (playerKey === 'art_shinobi') {
      this.player.setScale(0.5);
      this.player.setOrigin(24 / 48, 44 / 48);
      this.player.setCircle(28, 20, 40);
      playAnimSafe(this.player, 'art_shinobi_idle_down');
    } else {
      this.player.setCircle(14, 8, 8);
    }

    // Groups
    this.enemies = this.physics.add.group();
    this.projectiles = this.physics.add.group();
    this.enemyProjectiles = this.physics.add.group();
    this.pickups = this.physics.add.group();

    // Collisions
    this.physics.add.overlap(
      this.projectiles,
      this.enemies,
      this.handleProjectileHit as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.player,
      this.enemies,
      this.handlePlayerHit as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.player,
      this.enemyProjectiles,
      this.handleEnemyProjectileHit as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.player,
      this.pickups,
      this.handlePickup as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );

    // Camera
    this.cameras.main.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);
    this.cameras.main.startFollow(this.player, false, 0.12, 0.12);

    // Input
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      SPACE: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      SHIFT: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      ONE: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      TWO: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      THREE: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      FOUR: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      FIVE: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.FIVE),
      Q: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      R: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      L: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.L),
      E: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      I: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.I),
      U: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.U),
      F: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      K: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      B: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.B),
    };

    this.setupVirtualJoystick();
    this.buildHud();

    this.scale.on('resize', () => this.layoutUi());
    this.layoutUi();
    this.showTitleOverlay();
  }

  private decorateVillageArena(): void {
    // Landmarks near center + deterministic village props scattered across the arena (depth 1-2, non-blocking)
    const center = WORLD_SIZE / 2;
    if (this.textures.exists('art_prop_torii')) {
      this.add.image(center, center - 240, 'art_prop_torii').setScale(0.5).setDepth(2).setAlpha(0.92);
    }
    if (this.textures.exists('art_prop_house_front')) {
      this.add.image(center - 360, center - 260, 'art_prop_house_front').setScale(0.5).setDepth(2).setAlpha(0.9);
      this.add.image(center + 360, center - 260, 'art_prop_house_front').setScale(0.5).setDepth(2).setAlpha(0.9);
    }

    const available = VILLAGE_DECOR_PROPS.filter((k) => this.textures.exists(k));
    if (available.length === 0) return;

    const decorRng = createSeededRng(4242);
    for (let i = 0; i < 65; i++) {
      const px = 90 + decorRng() * (WORLD_SIZE - 180);
      const py = 90 + decorRng() * (WORLD_SIZE - 180);
      // Keep the immediate spawn clearing open
      if (Phaser.Math.Distance.Between(px, py, center, center) < 170) continue;
      const key = available[Math.floor(decorRng() * available.length)];
      this.add
        .image(Math.round(px), Math.round(py), key)
        .setScale(0.5)
        .setDepth(key.includes('grass') || key.includes('pebbles') ? 1 : 2)
        .setAlpha(key.includes('grass') || key.includes('pebbles') ? 0.78 : 0.9);
    }
  }

  private setupVirtualJoystick(): void {
    this.joyBase = this.add
      .circle(0, 0, 52, 0x0f172a, 0.4)
      .setStrokeStyle(2, 0x94a3b8, 0.55)
      .setScrollFactor(0)
      .setDepth(120)
      .setVisible(false);
    this.joyKnob = this.add
      .circle(0, 0, 22, 0xe2e8f0, 0.7)
      .setScrollFactor(0)
      .setDepth(121)
      .setVisible(false);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.phase !== 'playing') return;
      // Ignore clicks near dodge button
      if (this.isPointInDodgeButton(pointer.x, pointer.y)) return;
      if (this.joyPointerId !== null) return;

      this.joyPointerId = pointer.id;
      this.joyOrigin.set(pointer.x, pointer.y);
      this.joyVector.set(0, 0);
      this.joyBase.setPosition(pointer.x, pointer.y).setVisible(true);
      this.joyKnob.setPosition(pointer.x, pointer.y).setVisible(true);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.joyPointerId) return;
      const dx = pointer.x - this.joyOrigin.x;
      const dy = pointer.y - this.joyOrigin.y;
      const maxDist = 48;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const clamped = Math.min(dist, maxDist);
        const nx = dx / dist;
        const ny = dy / dist;
        this.joyVector.set(nx * (clamped / maxDist), ny * (clamped / maxDist));
        this.joyKnob.setPosition(this.joyOrigin.x + nx * clamped, this.joyOrigin.y + ny * clamped);
      } else {
        this.joyVector.set(0, 0);
        this.joyKnob.setPosition(this.joyOrigin.x, this.joyOrigin.y);
      }
    });

    const releaseJoy = (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.joyPointerId) return;
      this.joyPointerId = null;
      this.joyVector.set(0, 0);
      this.joyBase.setVisible(false);
      this.joyKnob.setVisible(false);
    };
    this.input.on('pointerup', releaseJoy);
    this.input.on('pointercancel', releaseJoy);
  }

  private buildHud(): void {
    // XP Bar across top
    this.xpBarBg = this.add
      .rectangle(0, 0, 100, 10, 0x0f172a, 0.9)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(100);
    this.xpBarFill = this.add
      .rectangle(0, 0, 0, 10, 0x38bdf8, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(101);

    // HP Bar top-left
    this.hpBarBg = this.add
      .rectangle(16, 22, 210, 22, 0x1e293b, 0.92)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x475569)
      .setScrollFactor(0)
      .setDepth(100);
    this.hpBarFill = this.add
      .rectangle(18, 24, 206, 18, 0xef4444, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(101);
    this.hpText = this.add
      .text(121, 33, '100 / 100', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(102);

    this.levelText = this.add
      .text(16, 50, 'LVL 1', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#38bdf8',
      })
      .setScrollFactor(0)
      .setDepth(101);

    this.skillsHudText = this.add
      .text(16, 72, '', {
        fontSize: '12px',
        color: '#cbd5e1',
        lineSpacing: 3,
        backgroundColor: 'rgba(15, 23, 42, 0.62)',
        padding: { x: 5, y: 3 },
      })
      .setScrollFactor(0)
      .setDepth(101);

    this.timerText = this.add
      .text(0, 22, '00:00', {
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(101);

    this.difficultyText = this.add
      .text(0, 44, 'DIF 1 • Patrulha', {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fca5a5',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(101);

    this.bossBarBg = this.add
      .rectangle(0, 0, 284, 18, 0x0f172a, 0.9)
      .setStrokeStyle(2, 0xef4444, 0.95)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(103)
      .setVisible(false);
    this.bossBarFill = this.add
      .rectangle(0, 0, 280, 14, 0xdc2626, 1)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(104)
      .setVisible(false);
    this.bossBarText = this.add
      .text(0, 0, '', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fef2f2',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(105)
      .setVisible(false);

    this.killsText = this.add
      .text(0, 24, 'KILLS: 0', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fbbf24',
        backgroundColor: 'rgba(15, 23, 42, 0.62)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(101);

    // Mobile/desktop Dodge button bottom-right
    this.dodgeBtnBg = this.add
      .circle(0, 0, 38, 0x1e293b, 0.85)
      .setStrokeStyle(2.5, 0x38bdf8, 0.9)
      .setScrollFactor(0)
      .setDepth(101)
      .setInteractive({ useHandCursor: true });
    this.dodgeBtnBg.on('pointerdown', () => {
      if (this.phase === 'playing') this.tryDodge();
    });
    this.dodgeBtnLabel = this.add
      .text(0, 0, 'ESQUIVA\n[ESPAÇO]', {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f8fafc',
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(102);

    this.ultimateBtnBg = this.add
      .circle(0, 0, 34, 0x1e293b, 0.88)
      .setStrokeStyle(3, 0x64748b)
      .setScrollFactor(0)
      .setDepth(101)
      .setInteractive({ useHandCursor: true });
    this.ultimateBtnBg.on('pointerdown', () => {
      if (this.phase === 'playing') this.tryUltimate();
    });
    this.ultimateBtnLabel = this.add
      .text(0, 0, 'ULT\n0%', {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#94a3b8',
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(102);

    this.eventHudText = this.add
      .text(0, 50, '', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#facc15',
        backgroundColor: '#0f172acc',
        padding: { x: 8, y: 4 },
        align: 'center',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(103)
      .setVisible(false);

    this.eventArrow = this.add
      .triangle(0, 0, 0, -10, 18, 0, 0, 10, 0xfacc15, 0.95)
      .setStrokeStyle(1.5, 0x0f172a, 1)
      .setScrollFactor(0)
      .setDepth(104)
      .setVisible(false);

    this.debugHudText = this.add
      .text(16, 0, '[DEBUG] L=+Nv E=Evento I=Invuln U=Ult F=Fusão K=Kage', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#0f172acc',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0, 1)
      .setScrollFactor(0)
      .setDepth(104)
      .setVisible(this.debugEnabled);
  }

  private clearOverlay(): void {
    for (const obj of this.overlayObjects) {
      obj.destroy();
    }
    this.overlayObjects = [];
  }

  private registerOverlay(
    objects: Array<
      Phaser.GameObjects.GameObject &
        Phaser.GameObjects.Components.ScrollFactor &
        Phaser.GameObjects.Components.Depth
    >
  ): void {
    for (const obj of objects) {
      obj.setScrollFactor(0).setDepth(200 + this.overlayObjects.length);
      this.overlayObjects.push(obj);
    }
  }

  private isPointInDodgeButton(x: number, y: number): boolean {
    const inDodge = Phaser.Math.Distance.Between(x, y, this.dodgeBtnBg.x, this.dodgeBtnBg.y) <= 44;
    const inUlt = Phaser.Math.Distance.Between(x, y, this.ultimateBtnBg.x, this.ultimateBtnBg.y) <= 40;
    return inDodge || inUlt;
  }

  private layoutUi(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const narrow = w < 520;

    this.xpBarBg.width = w;
    this.hpBarMaxW = narrow ? Math.max(110, Math.floor(w * 0.34)) : 206;
    this.hpBarBg.width = this.hpBarMaxW + 4;
    this.hpText.setPosition(18 + this.hpBarMaxW / 2, 33);
    this.skillsHudText.setWordWrapWidth(Math.max(160, w - 32), true);

    this.timerText.setFontSize(narrow ? '18px' : '22px');
    const timerX = narrow ? Math.max(w / 2, 16 + this.hpBarBg.width + 44) : w / 2;
    this.timerText.setPosition(timerX, 22);
    this.difficultyText.setPosition(timerX, narrow ? 42 : 46);
    this.bossBarMaxW = Math.min(320, Math.max(180, w - 40));
    this.bossBarBg.width = this.bossBarMaxW + 4;
    const bossBarY = h - (narrow ? 124 : 34);
    this.bossBarBg.setPosition(w / 2, bossBarY);
    this.bossBarFill.setPosition(w / 2 - this.bossBarMaxW / 2, bossBarY);
    this.bossBarText.setPosition(w / 2, bossBarY);
    this.bossBarText.setFontSize(w < 380 ? '9px' : '11px');
    this.killsText.setFontSize(narrow ? '13px' : '15px');
    this.killsText.setPosition(w - 16, 24);
    this.dodgeBtnBg.setPosition(w - 58, h - 62);
    this.dodgeBtnLabel.setPosition(w - 58, h - 62);
    this.ultimateBtnBg.setPosition(w - 142, h - 62);
    this.ultimateBtnLabel.setPosition(w - 142, h - 62);
    this.eventHudText.setFontSize(narrow ? '11px' : '12px');
    this.eventHudText.setWordWrapWidth(Math.max(200, w - 24), true);
    this.eventHudText.setPosition(w / 2, narrow ? 92 : 52);
    if (w < 420) {
      this.debugHudText
        .setFontSize('9px')
        .setText('[DBG] L:+Nv E:Ev I:Inv U:Ult F:Fus K:Kage B:Boss')
        .setWordWrapWidth(Math.max(130, w - 185), true)
        .setPosition(8, h - 8);
    } else {
      this.debugHudText
        .setFontSize('11px')
        .setText('[DEBUG] L=+Nv E=Evento I=Invuln U=Ult F=Fusão K=Kage B=Chefe')
        .setWordWrapWidth(Math.max(220, w - 200), true)
        .setPosition(16, h - 12);
    }

    this.refreshHud();
    if (this.phase === 'title') this.showTitleOverlay();
    else if (this.phase === 'element_choice') this.showElementChoiceOverlay(this.currentElementOptions);
    else if (this.phase === 'special_card') this.showSpecialCardOverlay(this.currentSpecialOptions);
    else if (this.phase === 'levelup') this.showLevelUpOverlay(this.currentUpgradeOptions);
    else if (this.phase === 'gameover') this.showGameOverOverlay();
  }

  private startNewRun(): void {
    this.clearEntities();
    this.clearOverlay();
    this.rng = this.runSeed !== null ? createSeededRng(this.runSeed) : Math.random;

    this.stats = createInitialPlayerStats();
    this.skills = createInitialSkillLevels();
    this.elapsedMs = 0;
    this.nextSpawnMs = 400;
    this.nextBossSec = 60;
    this.nextGenjutsuTickMs = 0;
    this.nextCloneFireMs = 1100;
    this.nextToadLeapMs = 1500;
    this.nextSerpentTickMs = 700;
    for (const id of FUSION_SKILL_IDS) {
      this.nextFusionMs[id] = 1400;
    }
    for (const id of ANBU_SKILL_IDS) {
      this.nextAnbuMs[id] = 1600;
    }
    for (const id of TRIPLE_FUSION_SKILL_IDS) {
      this.nextTripleFusionMs[id] = 1500;
    }
    this.pendingGuaranteedAnbu = false;
    this.pendingGuaranteedDual = false;
    this.pendingGuaranteedTriple = false;
    this.bossSpawnCount = 0;
    this.playerSlowUntilMs = 0;
    this.isFiringUltimate = false;
    this.castController.reset();
    this.playerStatus.clear();
    this.activeSkillOnHitPassives = [];
    this.castGraphics.clear();
    this.invulnUntilMs = 0;
    this.dodgeReadyAtMs = 0;
    this.dodgeEndAtMs = 0;
    this.pendingLevelUps = 0;
    this.pendingSpecialScrolls = 0;
    this.runConditions = createInitialRunConditions();
    this.lowHpToastShown = false;
    this.noDmgToastShown = false;
    this.nextEventMs = 35000;
    this.lastEventId = null;
    this.currentElementOptions = [];
    this.currentUpgradeOptions = [];
    this.currentSpecialOptions = [];
    this.joyPointerId = null;
    this.joyVector.set(0, 0);
    this.joyBase.setVisible(false);
    this.joyKnob.setVisible(false);

    this.player.setPosition(WORLD_SIZE / 2, WORLD_SIZE / 2);
    this.player.setVelocity(0, 0);
    this.player.setAlpha(1);
    this.genjutsuRing.setVisible(false);
    this.genjutsuPulse.setVisible(false);

    this.physics.world.resume();
    this.phase = 'playing';
    this.refreshHud();
  }

  private clearEntities(): void {
    this.clearActiveEvent();
    this.enemies.clear(true, true);
    this.projectiles.clear(true, true);
    this.enemyProjectiles.clear(true, true);
    this.pickups.clear(true, true);
    for (const tg of this.bossTelegraphs) {
      for (const v of tg.visuals) {
        if (v.active) v.destroy();
      }
    }
    this.bossTelegraphs = [];
    for (const clone of this.cloneSprites) {
      clone.destroy();
    }
    this.cloneSprites = [];
    if (this.toadSprite) {
      this.toadSprite.destroy();
      this.toadSprite = null;
    }
    if (this.serpentSprite) {
      this.serpentSprite.destroy();
      this.serpentSprite = null;
    }
    for (const log of this.armedLogs) {
      if (log.sprite.active) log.sprite.destroy();
    }
    this.armedLogs = [];
    this.activeToadLeap = null;
    for (const b of this.activeBanners) {
      if (b.active) b.destroy();
    }
    this.activeBanners = [];
    for (const z of this.groundZones) {
      if (z.visual.active) z.visual.destroy();
    }
    this.groundZones = [];
    this.pendingMagnetBlasts = [];
    this.pendingPaleMoonBursts = [];
  }

  update(_time: number, delta: number): void {
    if (this.phase === 'element_choice') {
      const elementKeys = [
        this.keys.ONE,
        this.keys.TWO,
        this.keys.THREE,
        this.keys.FOUR,
        this.keys.FIVE,
      ];
      for (let i = 0; i < elementKeys.length; i++) {
        if (Phaser.Input.Keyboard.JustDown(elementKeys[i]) && this.currentElementOptions[i]) {
          this.selectElement(this.currentElementOptions[i]);
          break;
        }
      }
      return;
    }

    if (this.phase === 'special_card') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.ONE) && this.currentSpecialOptions[0]) {
        this.selectSpecialCard(this.currentSpecialOptions[0]);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.TWO) && this.currentSpecialOptions[1]) {
        this.selectSpecialCard(this.currentSpecialOptions[1]);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.THREE) && this.currentSpecialOptions[2]) {
        this.selectSpecialCard(this.currentSpecialOptions[2]);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.R)) {
        this.refuseSpecialCard();
      }
      return;
    }

    if (this.phase === 'levelup') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.ONE) && this.currentUpgradeOptions[0]) {
        this.selectUpgrade(this.currentUpgradeOptions[0]);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.TWO) && this.currentUpgradeOptions[1]) {
        this.selectUpgrade(this.currentUpgradeOptions[1]);
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.THREE) && this.currentUpgradeOptions[2]) {
        this.selectUpgrade(this.currentUpgradeOptions[2]);
      }
      return;
    }

    if (this.phase !== 'playing') return;

    const dt = Math.min(delta, 50);
    this.elapsedMs += dt;

    if (this.debugEnabled) {
      this.handleDebugHotkeys();
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.Q)) {
      this.tryUltimate();
    }

    this.updateRunConditions(dt);
    this.updateElementalPassives();
    this.updateMovement();
    this.updateSpawning();
    this.updateDynamicEvents(dt);
    this.updateEnemies();
    this.updateBossTelegraphs();
    this.updateEnemyProjectiles();
    this.updateSkills();
    this.updateProjectiles();
    this.updatePickups(dt);
    this.refreshHud();
  }

  private handleDebugHotkeys(): void {
    if (Phaser.Input.Keyboard.JustDown(this.keys.L)) {
      const prevRank = this.stats.rank;
      const gained = addXp(this.stats, this.stats.xpToNext);
      if (this.stats.rank !== prevRank) {
        const rankInfo = RANK_BY_ID[this.stats.rank];
        if (this.stats.rank === 'anbu') this.pendingGuaranteedAnbu = true;
        this.showBanner(`PATENTE PROMOVIDA: ${rankInfo.label.toUpperCase()}!`, rankInfo.color);
      }
      if (gained > 0) {
        this.pendingLevelUps += gained;
        this.openNextProgressionModal();
      }
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.E) && !this.activeEvent) {
      this.startDynamicEvent();
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.I)) {
      this.debugGodMode = !this.debugGodMode;
      this.showBanner(`DEBUG INVULNERABILIDADE: ${this.debugGodMode ? 'ON' : 'OFF'}`, '#fde047');
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.U)) {
      addUltimateCharge(this.stats, ULTIMATE_MAX_CHARGE);
      this.showBanner('DEBUG: ULTIMATE 100% CARREGADA!', '#e879f9');
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.F)) {
      // Ensure Jounin Lv.25, 2 elements, and their signature jutsus at Lv.5 for immediate Dual Fusion testing
      if (this.stats.level < 25) {
        this.stats.level = 25;
        this.stats.rank = getRankForLevel(this.stats.level);
      }
      const defaults: Array<'fogo' | 'terra' | 'agua' | 'raio' | 'vento'> = [
        'fogo',
        'terra',
        'agua',
        'raio',
        'vento',
      ];
      for (const el of defaults) {
        if (this.stats.elements.length >= 2) break;
        if (!this.stats.elements.includes(el)) {
          chooseElement(this.skills, this.stats, el);
        }
      }
      for (const el of this.stats.elements) {
        const sig = ELEMENT_BY_ID[el].signatureSkill;
        if (this.skills[sig] < 5) this.skills[sig] = 5;
      }
      this.pendingGuaranteedDual = true;
      this.pendingLevelUps = Math.max(this.pendingLevelUps, 1);
      this.showBanner('DEBUG: JOUNIN + ELEMENTAIS NV.5 PRONTOS!', '#e879f9');
      this.openNextProgressionModal();
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.K)) {
      // Ensure Kage Lv.80, 3 elements, 1 Dual Fusion Lv.5, and 3rd element jutsu Lv.5 for Triple Fusion testing
      if (this.stats.level < KAGE_MIN_LEVEL) {
        this.stats.level = KAGE_MIN_LEVEL;
        this.stats.rank = getRankForLevel(this.stats.level);
      }
      const kageDefaults: Array<'fogo' | 'terra' | 'vento' | 'agua' | 'raio'> = [
        'fogo',
        'terra',
        'vento',
        'agua',
        'raio',
      ];
      for (const el of kageDefaults) {
        if (this.stats.elements.length >= 3) break;
        if (!this.stats.elements.includes(el)) {
          chooseElement(this.skills, this.stats, el);
        }
      }
      for (const el of this.stats.elements) {
        const sig = ELEMENT_BY_ID[el].signatureSkill;
        if (this.skills[sig] < 5) this.skills[sig] = 5;
      }
      // Guarantee at least one Dual Fusion matching 2 of the chosen elements is Lv.5+
      const hasReadyDual = FUSION_SKILL_IDS.some((fid) => {
        if (this.skills[fid] < 5) return false;
        const req = SKILL_BY_ID[fid].requiredElements;
        return !!req && req.every((e) => this.stats.elements.includes(e));
      });
      if (!hasReadyDual) {
        const matchingDual = FUSION_SKILL_IDS.find((fid) => {
          const req = SKILL_BY_ID[fid].requiredElements;
          return !!req && req.every((e) => this.stats.elements.includes(e));
        });
        if (matchingDual) this.skills[matchingDual] = 5;
      }
      if (!hasAnyTripleFusion(this.skills)) {
        this.pendingGuaranteedTriple = true;
        this.pendingLevelUps = Math.max(this.pendingLevelUps, 1);
      }
      this.showBanner(`DEBUG: KAGE NV.${KAGE_MIN_LEVEL} + FUSÃO TRIPLA LIBERADA!`, '#facc15');
      this.openNextProgressionModal();
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.B)) {
      const bossArch =
        this.bossSpawnCount % 2 === 0 ? ENEMY_ARCHETYPES.oni_boss : ENEMY_ARCHETYPES.rogue_cloak;
      this.bossSpawnCount += 1;
      const diff = computeDifficultyState(this.elapsedMs / 1000, this.stats.level);
      this.spawnEnemy(bossArch, diff.hpScale, diff);
      this.showBanner(`DEBUG: ${(bossArch.displayName ?? 'CHEFE').toUpperCase()} INVOCADO!`, '#ef4444');
    }
  }

  private updateRunConditions(dt: number): void {
    this.runConditions.noDamageStreakSec += dt / 1000;
    if (this.runConditions.noDamageStreakSec > this.runConditions.maxNoDamageStreakSec) {
      this.runConditions.maxNoDamageStreakSec = this.runConditions.noDamageStreakSec;
    }
    if (!this.noDmgToastShown && this.runConditions.maxNoDamageStreakSec >= 25) {
      this.noDmgToastShown = true;
      this.showBanner('Sua percepção se aguçou...', '#e11d48');
    }
  }

  private updateElementalPassives(): void {
    const ticks = this.playerStatus.update(this.elapsedMs);
    for (const tick of ticks) {
      if (tick.id === 'regen' && this.stats.hp < this.stats.maxHp) {
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.max(1, tick.amount));
      }
    }
  }

  private withSkillPassives(skillId: import('../types').SkillId, fn: () => void): void {
    const triggers = activatePassivesForSkill(
      skillId,
      this.playerStatus,
      this.stats.elements,
      this.elapsedMs
    );
    const prev = this.activeSkillOnHitPassives;
    this.activeSkillOnHitPassives = triggers.onHitEffects;
    try {
      fn();
    } finally {
      this.activeSkillOnHitPassives = prev;
    }
  }

  private updateMovement(): void {
    if (
      Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
      Phaser.Input.Keyboard.JustDown(this.keys.SHIFT)
    ) {
      this.tryDodge();
    }

    if (this.elapsedMs < this.dodgeEndAtMs) {
      const speed = this.stats.moveSpeed * PLAYER_BASE.dodgeSpeedMultiplier;
      this.player.setVelocity(this.dodgeDir.x * speed, this.dodgeDir.y * speed);
      this.player.setAlpha(0.55);
      return;
    }

    this.player.setAlpha(this.elapsedMs < this.invulnUntilMs ? 0.6 : 1);

    let mx = 0;
    let my = 0;
    if (this.cursors.left.isDown || this.keys.A.isDown) mx -= 1;
    if (this.cursors.right.isDown || this.keys.D.isDown) mx += 1;
    if (this.cursors.up.isDown || this.keys.W.isDown) my -= 1;
    if (this.cursors.down.isDown || this.keys.S.isDown) my += 1;

    if (mx === 0 && my === 0 && (this.joyVector.x !== 0 || this.joyVector.y !== 0)) {
      mx = this.joyVector.x;
      my = this.joyVector.y;
    } else if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
    }

    if (mx !== 0 || my !== 0) {
      this.lastMoveDir.set(mx, my).normalize();
      if (Math.abs(mx) >= Math.abs(my)) {
        this.player.setFlipX(mx < 0);
        playAnimSafe(this.player, 'art_shinobi_run_right');
      } else {
        this.player.setFlipX(false);
        playAnimSafe(this.player, my < 0 ? 'art_shinobi_run_up' : 'art_shinobi_run_down');
      }
    } else {
      const dir = this.lastMoveDir;
      if (Math.abs(dir.x) >= Math.abs(dir.y)) {
        this.player.setFlipX(dir.x < 0);
        playAnimSafe(this.player, 'art_shinobi_idle_right');
      } else {
        this.player.setFlipX(false);
        playAnimSafe(this.player, dir.y < 0 ? 'art_shinobi_idle_up' : 'art_shinobi_idle_down');
      }
    }

    const slowMult = this.elapsedMs < this.playerSlowUntilMs ? 0.62 : 1;
    const statusMoveMult = this.playerStatus.getMoveSpeedMultiplier(this.elapsedMs);
    this.player.setVelocity(
      mx * this.stats.moveSpeed * slowMult * statusMoveMult,
      my * this.stats.moveSpeed * slowMult * statusMoveMult
    );
  }

  private tryDodge(): void {
    if (this.elapsedMs < this.dodgeReadyAtMs) return;
    const dodgeInterrupt = this.castController.interrupt('dodge', this.elapsedMs);
    if (dodgeInterrupt.interrupted) {
      this.showCastInterruptedNotice();
    }
    const dodgeMult = this.playerStatus.getDodgeCooldownMultiplier(this.elapsedMs);
    this.dodgeReadyAtMs = this.elapsedMs + Math.round(this.stats.dodgeCooldownMs * dodgeMult);
    this.dodgeEndAtMs = this.elapsedMs + PLAYER_BASE.dodgeDurationMs;
    this.invulnUntilMs = Math.max(this.invulnUntilMs, this.dodgeEndAtMs + 140);
    this.dodgeDir.copy(this.lastMoveDir);
    const startX = this.player.x;
    const startY = this.player.y;

    // Substituição com Selo Explosivo (controlado por elapsedMs para pausar em modais)
    if (this.skills.special_substitution > 0) {
      const subLvl = this.skills.special_substitution;
      const log = this.add.image(startX, startY, 'fx_log_bomb').setDepth(11);
      this.armedLogs.push({
        sprite: log,
        detonateAtMs: this.elapsedMs + 420,
        radius: 82 + (subLvl - 1) * 14,
        damage: Math.round(30 + (subLvl - 1) * 12),
      });
    }

    // Olho Carmesim — Contra-ataque ao esquivar
    if (this.skills.eye_crimson > 0) {
      const eyeLvl = this.skills.eye_crimson;
      const radius = 92 + eyeLvl * 10;
      const dmg = Math.round(24 + eyeLvl * 9);
      const slash = this.add
        .circle(startX, startY, 16, 0xe11d48, 0.28)
        .setStrokeStyle(3, 0xfda4af, 0.95)
        .setDepth(14);
      this.tweens.add({
        targets: slash,
        scale: radius / 16,
        alpha: 0,
        duration: 210,
        onComplete: () => slash.destroy(),
      });
      this.enemies.children.each((obj) => {
        const enemy = obj as EnemyEntity;
        if (!enemy.active) return true;
        const d = Phaser.Math.Distance.Between(startX, startY, enemy.x, enemy.y);
        if (d <= radius + enemy.archetype.radius) {
          this.damageEnemy(enemy, dmg, 0xf43f5e, true);
        }
        return true;
      });
    }

    // Smoke-bomb puff at departure point (Gemini VFX with procedural fallback)
    if (
      spawnArtVfx(this, 'art_vfx_smoke_puff', 'art_vfx_smoke_puff_play', startX, startY, {
        scale: 1.35,
        depth: 15,
      })
    ) {
      return;
    }
    for (let i = 0; i < 7; i++) {
      const puff = this.add
        .image(
          this.player.x + Phaser.Math.Between(-10, 10),
          this.player.y + Phaser.Math.Between(-10, 10),
          'fx_smoke'
        )
        .setDepth(15)
        .setScale(Phaser.Math.FloatBetween(0.7, 1.3));
      this.tweens.add({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-24, 24),
        y: puff.y + Phaser.Math.Between(-24, 24),
        alpha: 0,
        scale: 1.9,
        duration: 320,
        onComplete: () => puff.destroy(),
      });
    }
  }

  private updateSpawning(): void {
    const sec = this.elapsedMs / 1000;
    const diff = computeDifficultyState(sec, this.stats.level);

    if (sec >= this.nextBossSec) {
      this.nextBossSec += 60;
      const bossArch =
        this.bossSpawnCount % 2 === 0 ? ENEMY_ARCHETYPES.oni_boss : ENEMY_ARCHETYPES.rogue_cloak;
      this.bossSpawnCount += 1;
      this.spawnEnemy(bossArch, diff.hpScale, diff);
      const bossName = (bossArch.displayName ?? 'CHEFE').toUpperCase();
      this.showBanner(`CHEFE ${bossName} CHEGOU!`, '#fbbf24');
    }

    if (this.elapsedMs < this.nextSpawnMs) return;

    this.nextSpawnMs = this.elapsedMs + diff.spawnIntervalMs;

    if (this.enemies.countActive(true) >= diff.maxEnemies) return;

    for (let i = 0; i < diff.packSize; i++) {
      const roll = this.rng();
      let archetype = ENEMY_ARCHETYPES.bandit;
      if (diff.samuraiChance > 0 && roll < diff.samuraiChance) {
        archetype = ENEMY_ARCHETYPES.samurai;
      } else if (diff.kunoichiChance > 0 && roll < diff.samuraiChance + diff.kunoichiChance) {
        archetype = ENEMY_ARCHETYPES.kunoichi;
      }
      this.spawnEnemy(archetype, diff.hpScale, diff);
    }
  }

  private clearActiveEvent(): void {
    if (!this.activeEvent) return;
    for (const v of this.activeEvent.visuals) {
      if (v.active) v.destroy();
    }
    if (this.activeEvent.runnerSprite && this.activeEvent.runnerSprite.active) {
      this.activeEvent.runnerSprite.destroy();
    }
    if (this.activeEvent.rogueEnemy && this.activeEvent.rogueEnemy.active) {
      this.activeEvent.rogueEnemy.destroy();
    }
    // Remove any remaining event pillars
    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (enemy.active && enemy.isEventPillar) {
        enemy.destroy();
      }
      return true;
    });
    this.activeEvent = null;
    this.eventHudText.setVisible(false);
    this.eventArrow.setVisible(false);
  }

  private startDynamicEvent(forcedId?: DynamicEventId): void {
    const def = forcedId
      ? EVENT_BY_ID[forcedId]
      : pickNextDynamicEvent(this.elapsedMs / 1000, this.lastEventId, this.rng);
    this.lastEventId = def.id;

    const angle = this.rng() * Math.PI * 2;
    const dist = 250;
    const cx = Phaser.Math.Clamp(this.player.x + Math.cos(angle) * dist, 180, WORLD_SIZE - 180);
    const cy = Phaser.Math.Clamp(this.player.y + Math.sin(angle) * dist, 180, WORLD_SIZE - 180);

    const ev: ActiveEventState = {
      id: def.id,
      title: def.title,
      accentHex: def.accentHex,
      progress: 0,
      target: def.targetCount,
      endsAtMs: this.elapsedMs + def.durationSec * 1000,
      centerX: cx,
      centerY: cy,
      radius: 170,
      visuals: [],
    };

    if (def.id === 'evt_kill_circle') {
      const ring = this.add
        .circle(cx, cy, ev.radius, 0xf97316, 0.14)
        .setStrokeStyle(3.5, 0xfb923c, 0.9)
        .setDepth(3);
      ev.visuals.push(ring);
    } else if (def.id === 'evt_seal_pillars') {
      for (let i = 0; i < def.targetCount; i++) {
        const pAngle = angle + (i * Math.PI * 2) / def.targetCount;
        const px = Phaser.Math.Clamp(this.player.x + Math.cos(pAngle) * 260, 100, WORLD_SIZE - 100);
        const py = Phaser.Math.Clamp(this.player.y + Math.sin(pAngle) * 260, 100, WORLD_SIZE - 100);
        const pillar = this.enemies.create(px, py, 'evt_pillar') as EnemyEntity;
        pillar.setDepth(8);
        pillar.setData('uid', this.nextEnemyUid++);
        pillar.archetype = {
          id: 'samurai',
          textureKey: 'evt_pillar',
          hp: 90,
          speed: 0,
          damage: 0,
          defense: 0,
          xpValue: 18,
          radius: 18,
        };
        pillar.maxHp = Math.round(90 * (1 + this.elapsedMs / 120000));
        pillar.hp = pillar.maxHp;
        pillar.defense = 0;
        pillar.scaledDamage = 0;
        pillar.scaledSpeed = 0;
        pillar.slowUntil = 0;
        pillar.stunUntil = 0;
        pillar.burnUntil = 0;
        pillar.nextBurnTickMs = 0;
        pillar.poisonUntil = 0;
        pillar.nextPoisonTickMs = 0;
        pillar.knockbackUntil = 0;
        pillar.hitFlashUntil = 0;
        pillar.status = new StatusContainer();
        pillar.isEventPillar = true;
        pillar.setImmovable(true);
        pillar.setCircle(18, pillar.width / 2 - 18, pillar.height / 2 - 18);
      }
    } else if (def.id === 'evt_ninja_hound' || def.id === 'evt_granny_cat') {
      const tex = def.id === 'evt_ninja_hound' ? 'evt_hound' : 'evt_cat';
      const runner = this.add.sprite(cx, cy, tex).setDepth(11);
      ev.runnerSprite = runner;
    } else if (def.id === 'evt_rogue_cloak') {
      const rogue = this.spawnEnemy(ENEMY_ARCHETYPES.rogue_cloak, 1 + this.elapsedMs / 110000);
      rogue.setPosition(cx, cy);
      rogue.isEventRogue = true;
      ev.rogueEnemy = rogue;
    }

    this.activeEvent = ev;
    this.refreshHud();
    this.showBanner(`EVENTO: ${def.title.toUpperCase()}!`, def.accentHex);
  }

  private completeActiveEvent(dropX: number, dropY: number): void {
    if (!this.activeEvent) return;
    const title = this.activeEvent.title;
    const isRogue = this.activeEvent.id === 'evt_rogue_cloak';
    this.clearActiveEvent();

    this.runConditions.eventsCompleted += 1;
    if (isRogue) {
      this.runConditions.roguesDefeated += 1;
    }
    this.nextEventMs = this.elapsedMs + 55000;

    const sx = Phaser.Math.Clamp(dropX, 60, WORLD_SIZE - 60);
    const sy = Phaser.Math.Clamp(dropY, 60, WORLD_SIZE - 60);
    const scrollKey = resolveTextureKey(this, PICKUP_ART_MAP.sealed_scroll.art, 'pickup_sealed_scroll');
    const scroll = this.pickups.create(sx, sy, scrollKey) as PickupEntity;
    if (scrollKey === PICKUP_ART_MAP.sealed_scroll.art) {
      scroll.setScale(0.5);
    }
    scroll.setDepth(8);
    scroll.kind = 'sealed_scroll';
    scroll.value = 1;

    this.showBanner(`${title.toUpperCase()} CONCLUÍDO! COLETE O PERGAMINHO!`, '#facc15');
  }

  private updateDynamicEvents(dt: number): void {
    if (!this.activeEvent) {
      if (this.elapsedMs >= this.nextEventMs) {
        this.startDynamicEvent();
      }
      return;
    }

    const ev = this.activeEvent;
    if (this.elapsedMs >= ev.endsAtMs) {
      const failedTitle = ev.title;
      this.clearActiveEvent();
      this.nextEventMs = this.elapsedMs + 48000;
      this.showBanner(`EVENTO EXPIRADO: ${failedTitle}`, '#94a3b8');
      return;
    }

    // Runner chase logic (Cão Ninja / Gato da Vovó Kunoichi)
    if (ev.runnerSprite && ev.runnerSprite.active) {
      const runner = ev.runnerSprite;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, runner.x, runner.y);
      if (dist <= 48) {
        this.completeActiveEvent(runner.x, runner.y);
        return;
      }
      const awayAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, runner.x, runner.y);
      const jitter = Math.sin(this.elapsedMs * 0.005) * 0.45;
      const fleeSpeed = ev.id === 'evt_ninja_hound' ? 158 : 142;
      const nx = Phaser.Math.Clamp(
        runner.x + Math.cos(awayAngle + jitter) * fleeSpeed * (dt / 1000),
        90,
        WORLD_SIZE - 90
      );
      const ny = Phaser.Math.Clamp(
        runner.y + Math.sin(awayAngle + jitter) * fleeSpeed * (dt / 1000),
        90,
        WORLD_SIZE - 90
      );
      runner.setPosition(nx, ny);
      runner.setFlipX(nx < this.player.x);
      ev.centerX = nx;
      ev.centerY = ny;
    } else if (ev.rogueEnemy && ev.rogueEnemy.active) {
      ev.centerX = ev.rogueEnemy.x;
      ev.centerY = ev.rogueEnemy.y;
    } else if (ev.id === 'evt_seal_pillars') {
      let nearestPillar: EnemyEntity | null = null;
      let bestDist = Infinity;
      this.enemies.children.each((obj) => {
        const enemy = obj as EnemyEntity;
        if (!enemy.active || !enemy.isEventPillar) return true;
        const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
        if (d < bestDist) {
          bestDist = d;
          nearestPillar = enemy;
        }
        return true;
      });
      if (nearestPillar) {
        ev.centerX = (nearestPillar as EnemyEntity).x;
        ev.centerY = (nearestPillar as EnemyEntity).y;
      }
    }

    // Update offscreen directional arrow
    const cam = this.cameras.main;
    const screenX = ev.centerX - cam.scrollX;
    const screenY = ev.centerY - cam.scrollY;
    const inView = screenX >= 20 && screenX <= cam.width - 20 && screenY >= 20 && screenY <= cam.height - 20;
    if (inView) {
      this.eventArrow.setVisible(false);
    } else {
      const angle = Phaser.Math.Angle.Between(cam.width / 2, cam.height / 2, screenX, screenY);
      const pad = 28;
      let ax = Phaser.Math.Clamp(screenX, pad, cam.width - pad);
      let ay = Phaser.Math.Clamp(screenY, pad + 30, cam.height - pad);
      // Keep arrow clear of bottom-right Dodge + Ultimate buttons
      const dodgeClearX = this.ultimateBtnBg.x - 54;
      const dodgeClearY = this.dodgeBtnBg.y - 58;
      if (ax > dodgeClearX && ay > dodgeClearY) {
        if (ax - dodgeClearX < ay - dodgeClearY) {
          ax = dodgeClearX;
        } else {
          ay = dodgeClearY;
        }
      }
      this.eventArrow
        .setPosition(ax, ay)
        .setRotation(angle)
        .setFillStyle(Phaser.Display.Color.HexStringToColor(ev.accentHex).color, 0.95)
        .setVisible(true);
    }
  }

  private spawnEnemy(
    archetype: EnemyArchetype,
    hpScale: number,
    diff = computeDifficultyState(this.elapsedMs / 1000, this.stats.level)
  ): EnemyEntity {
    const cam = this.cameras.main;
    const spawnDist = Math.max(cam.width, cam.height) * 0.56 + 70;
    const angle = this.rng() * Math.PI * 2;
    const x = Phaser.Math.Clamp(this.player.x + Math.cos(angle) * spawnDist, 40, WORLD_SIZE - 40);
    const y = Phaser.Math.Clamp(this.player.y + Math.sin(angle) * spawnDist, 40, WORLD_SIZE - 40);

    const artSpec = ENEMY_ART_MAP[archetype.id];
    const texKey = artSpec ? resolveTextureKey(this, artSpec.texture, archetype.textureKey) : archetype.textureKey;
    const enemy = this.enemies.create(x, y, texKey) as EnemyEntity;
    enemy.setDepth(archetype.isBoss ? 9 : 7);
    enemy.setData('uid', this.nextEnemyUid++);
    enemy.archetype = archetype;
    enemy.maxHp = Math.round(archetype.hp * hpScale);
    enemy.hp = enemy.maxHp;
    const extraDef = archetype.isBoss || archetype.id === 'samurai' ? diff.defenseBonus : diff.defenseBonus * 0.4;
    enemy.defense = Math.min(0.75, Number((archetype.defense + extraDef).toFixed(3)));
    enemy.scaledDamage = Math.max(1, Math.round(archetype.damage * diff.damageScale));
    enemy.scaledSpeed = Math.round(archetype.speed * diff.speedScale);
    enemy.slowUntil = 0;
    enemy.stunUntil = 0;
    enemy.burnUntil = 0;
    enemy.nextBurnTickMs = 0;
    enemy.poisonUntil = 0;
    enemy.nextPoisonTickMs = 0;
    enemy.knockbackUntil = 0;
    enemy.hitFlashUntil = 0;
    enemy.status = new StatusContainer();
    if (archetype.isBoss) {
      enemy.nextBossAttackMs = this.elapsedMs + 2400;
      enemy.lastBossAttackId = null;
      enemy.bossDashUntilMs = 0;
      enemy.bossArmorBuffUntilMs = 0;
    }
    if (artSpec && texKey === artSpec.texture) {
      enemy.setScale(0.5);
      enemy.setOrigin(artSpec.originX, artSpec.originY);
      playAnimSafe(enemy, artSpec.anim);
      const logicalW = enemy.width / 2;
      const logicalH = enemy.height / 2;
      const offsetX = logicalW / 2 - archetype.radius;
      const offsetY = Math.max(0, Math.round(logicalH * artSpec.originY) - archetype.radius * 1.4);
      enemy.setCircle(archetype.radius * 2, offsetX * 2, offsetY * 2);
    } else {
      enemy.setCircle(
        archetype.radius,
        enemy.width / 2 - archetype.radius,
        enemy.height / 2 - archetype.radius
      );
    }
    return enemy;
  }

  private updateEnemies(): void {
    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;

      if (enemy.hitFlashUntil > 0 && this.elapsedMs >= enemy.hitFlashUntil) {
        enemy.hitFlashUntil = 0;
        enemy.clearTint();
      }

      // Sistema centralizado de status (Queimadura, Eletrificação, Veneno, etc.)
      const statusTicks = enemy.status.update(this.elapsedMs);
      for (const tick of statusTicks) {
        const scaledTick =
          tick.id === 'burn'
            ? Math.max(tick.amount, Math.round((4 + this.stats.level * 0.45) * tick.stacks))
            : tick.amount;
        this.damageEnemy(enemy, scaledTick, STATUS_EFFECT_SPECS[tick.id].color, true, false);
        if (!enemy.active) return true;
      }

      // Pacto da Serpente — Veneno legado (DoT)
      if (enemy.poisonUntil > this.elapsedMs && this.elapsedMs >= enemy.nextPoisonTickMs) {
        enemy.nextPoisonTickMs = this.elapsedMs + 550;
        const poisonDmg = Math.max(5, Math.round(6 + this.skills.summon_serpent * 3.5));
        this.damageEnemy(enemy, poisonDmg, 0x4ade80, true, false);
        if (!enemy.active) return true;
      }

      if (enemy.isEventPillar) {
        enemy.setVelocity(0, 0);
        return true;
      }

      if (this.elapsedMs < enemy.knockbackUntil) return true;

      if (this.elapsedMs < enemy.stunUntil || enemy.status.isImmobilized(this.elapsedMs)) {
        enemy.setVelocity(0, 0);
        if (enemy.status.has('freeze', this.elapsedMs) && enemy.hitFlashUntil === 0) {
          enemy.setTint(0xbae6fd);
        }
        return true;
      }

      if (enemy.archetype.isBoss && enemy.bossDashUntilMs && this.elapsedMs < enemy.bossDashUntilMs) {
        enemy.setVelocity(enemy.bossDashVx ?? 0, enemy.bossDashVy ?? 0);
        return true;
      }

      let angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
      if (enemy.status.isConfused(this.elapsedMs)) {
        const uid = (enemy.getData('uid') as number) || 0;
        angle += Math.PI + Math.sin(this.elapsedMs * 0.007 + uid) * 0.85;
        if (enemy.hitFlashUntil === 0) {
          enemy.setTint(0xc084fc);
        }
      }
      const legacySlow = this.elapsedMs < enemy.slowUntil ? 0.52 : 1;
      const statusMove = enemy.status.getMoveSpeedMultiplier(this.elapsedMs);
      const baseSpeed = enemy.scaledSpeed || enemy.archetype.speed;
      const speed = baseSpeed * Math.min(legacySlow, statusMove);
      enemy.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      enemy.setFlipX(this.player.x < enemy.x);

      if (
        enemy.archetype.isBoss &&
        (enemy.archetype.id === 'oni_boss' || enemy.archetype.id === 'rogue_cloak') &&
        this.elapsedMs >= (enemy.nextBossAttackMs ?? 0)
      ) {
        this.scheduleBossSpecialAttack(enemy, enemy.archetype.id);
      }
      return true;
    });
  }

  private scheduleBossSpecialAttack(boss: EnemyEntity, bossId: BossArchetypeId): void {
    const spec = pickNextBossAttack(bossId, boss.lastBossAttackId ?? null, this.rng);
    boss.lastBossAttackId = spec.id;
    const diff = computeDifficultyState(this.elapsedMs / 1000, this.stats.level);
    const cdScale = Math.max(0.68, 1 - (diff.tier - 1) * 0.035);
    boss.nextBossAttackMs = this.elapsedMs + spec.telegraphMs + Math.round(spec.cooldownMs * cdScale);

    const angle = Phaser.Math.Angle.Between(boss.x, boss.y, this.player.x, this.player.y);
    const dmg = Math.max(10, Math.round((boss.scaledDamage || boss.archetype.damage) * spec.damageMultiplier));
    const visuals: Phaser.GameObjects.GameObject[] = [];
    let extraPoints: Array<{ x: number; y: number }> | undefined;

    const label = this.add
      .text(boss.x, boss.y - 54, spec.name.toUpperCase(), {
        fontSize: '12px',
        fontStyle: 'bold',
        color: spec.accentHex,
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);
    visuals.push(label);

    switch (spec.id) {
      case 'oni_crimson_dash': {
        const dashLen = 300;
        const line = this.add
          .rectangle(
            boss.x + Math.cos(angle) * (dashLen / 2),
            boss.y + Math.sin(angle) * (dashLen / 2),
            dashLen,
            34,
            spec.accentColor,
            0.25
          )
          .setStrokeStyle(2, spec.accentColor, 0.9)
          .setRotation(angle)
          .setDepth(5);
        visuals.push(line);
        break;
      }
      case 'oni_seismic_slam': {
        const ring = this.add
          .circle(boss.x, boss.y, 175, spec.accentColor, 0.22)
          .setStrokeStyle(3, 0xfef08a, 0.95)
          .setDepth(5);
        visuals.push(ring);
        break;
      }
      case 'oni_blade_fan': {
        for (let i = -3; i <= 3; i++) {
          const a = angle + i * 0.2;
          const ray = this.add
            .rectangle(
              boss.x + Math.cos(a) * 110,
              boss.y + Math.sin(a) * 110,
              220,
              6,
              spec.accentColor,
              0.35
            )
            .setRotation(a)
            .setDepth(5);
          visuals.push(ray);
        }
        break;
      }
      case 'oni_war_call': {
        const outer = this.add
          .circle(boss.x, boss.y, 240, spec.accentColor, 0.16)
          .setStrokeStyle(3, spec.accentColor, 0.9)
          .setDepth(5);
        const inner = this.add
          .circle(boss.x, boss.y, 105, 0x0f172a, 0.1)
          .setStrokeStyle(2, 0xfef08a, 0.85)
          .setDepth(5);
        visuals.push(outer, inner);
        break;
      }
      case 'genjutsu_orb_barrage': {
        const aura = this.add
          .circle(boss.x, boss.y, 64, spec.accentColor, 0.28)
          .setStrokeStyle(3, 0xe9d5ff, 0.95)
          .setDepth(5);
        visuals.push(aura);
        break;
      }
      case 'genjutsu_nightmare_zones': {
        extraPoints = [
          { x: this.player.x, y: this.player.y },
          {
            x: Phaser.Math.Clamp(this.player.x + Math.cos(angle + 1.4) * 125, 60, WORLD_SIZE - 60),
            y: Phaser.Math.Clamp(this.player.y + Math.sin(angle + 1.4) * 125, 60, WORLD_SIZE - 60),
          },
          {
            x: Phaser.Math.Clamp(this.player.x + Math.cos(angle - 1.4) * 125, 60, WORLD_SIZE - 60),
            y: Phaser.Math.Clamp(this.player.y + Math.sin(angle - 1.4) * 125, 60, WORLD_SIZE - 60),
          },
        ];
        for (const pt of extraPoints) {
          const z = this.add
            .circle(pt.x, pt.y, 84, spec.accentColor, 0.24)
            .setStrokeStyle(2.5, 0xf3e8ff, 0.95)
            .setDepth(5);
          visuals.push(z);
        }
        break;
      }
      case 'genjutsu_shadow_blink': {
        const blinkX = Phaser.Math.Clamp(
          this.player.x - Math.cos(angle) * 76,
          60,
          WORLD_SIZE - 60
        );
        const blinkY = Phaser.Math.Clamp(
          this.player.y - Math.sin(angle) * 76,
          60,
          WORLD_SIZE - 60
        );
        extraPoints = [{ x: blinkX, y: blinkY }];
        const mark = this.add
          .circle(blinkX, blinkY, 120, spec.accentColor, 0.2)
          .setStrokeStyle(3, 0xfda4af, 0.95)
          .setDepth(5);
        visuals.push(mark);
        break;
      }
      case 'genjutsu_mirror_beam': {
        const base = this.rng() < 0.5 ? 0 : Math.PI / 4;
        extraPoints = [{ x: base, y: 0 }];
        for (let k = 0; k < 4; k++) {
          const a = base + (k * Math.PI) / 2;
          const beam = this.add
            .rectangle(
              boss.x + Math.cos(a) * 200,
              boss.y + Math.sin(a) * 200,
              400,
              14,
              spec.accentColor,
              0.28
            )
            .setRotation(a)
            .setDepth(5);
          visuals.push(beam);
        }
        break;
      }
    }

    this.bossTelegraphs.push({
      boss,
      attackId: spec.id,
      executeAtMs: this.elapsedMs + spec.telegraphMs,
      visuals,
      targetX: this.player.x,
      targetY: this.player.y,
      angle,
      extraPoints,
      damage: dmg,
    });
  }

  private spawnEnemyProjectile(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: number,
    lifeMs = 2400,
    slowMs = 0
  ): void {
    const proj = this.enemyProjectiles.create(x, y, 'proj_fireball') as EnemyProjectileEntity;
    proj.setDepth(13);
    proj.setTint(color);
    proj.setScale(0.95);
    proj.setRotation(angle);
    proj.setCircle(9, proj.width / 2 - 9, proj.height / 2 - 9);
    proj.damage = damage;
    proj.slowMs = slowMs;
    proj.expiresAt = this.elapsedMs + lifeMs;
    proj.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  private updateBossTelegraphs(): void {
    if (this.bossTelegraphs.length === 0) return;
    const remaining: PendingBossTelegraph[] = [];
    for (const tg of this.bossTelegraphs) {
      if (!tg.boss.active) {
        for (const v of tg.visuals) {
          if (v.active) v.destroy();
        }
        continue;
      }
      if (this.elapsedMs < tg.executeAtMs) {
        remaining.push(tg);
        continue;
      }
      for (const v of tg.visuals) {
        if (v.active) v.destroy();
      }
      this.executeBossAttack(tg);
    }
    this.bossTelegraphs = remaining;
  }

  private executeBossAttack(tg: PendingBossTelegraph): void {
    const boss = tg.boss;
    const bx = boss.x;
    const by = boss.y;

    switch (tg.attackId) {
      case 'oni_crimson_dash': {
        boss.bossDashUntilMs = this.elapsedMs + 560;
        boss.bossDashVx = Math.cos(tg.angle) * 460;
        boss.bossDashVy = Math.sin(tg.angle) * 460;
        this.spawnFusionBlast(bx, by, 72, 0xef4444, 0xfca5a5);
        break;
      }
      case 'oni_seismic_slam': {
        this.spawnFusionBlast(bx, by, 175, 0xf97316, 0xfef08a);
        this.cameras.main.shake(140, 0.007);
        const dist = Phaser.Math.Distance.Between(bx, by, this.player.x, this.player.y);
        if (dist <= 175 + 14) {
          this.damagePlayerAmount(tg.damage);
        }
        break;
      }
      case 'oni_blade_fan': {
        for (let i = -3; i <= 3; i++) {
          const a = tg.angle + i * 0.2;
          this.spawnEnemyProjectile(bx, by, a, 320, tg.damage, 0xfbbf24, 2400);
        }
        break;
      }
      case 'oni_war_call': {
        this.spawnFusionBlast(bx, by, 240, 0xdc2626, 0xfef08a);
        boss.bossArmorBuffUntilMs = this.elapsedMs + 3500;
        const dist = Phaser.Math.Distance.Between(bx, by, this.player.x, this.player.y);
        if (dist >= 95 && dist <= 245) {
          this.damagePlayerAmount(tg.damage);
        }
        const diff = computeDifficultyState(this.elapsedMs / 1000, this.stats.level);
        if (this.enemies.countActive(true) < diff.maxEnemies + 8) {
          for (let i = 0; i < 3; i++) {
            const minionArch = i === 0 ? ENEMY_ARCHETYPES.samurai : ENEMY_ARCHETYPES.bandit;
            const m = this.spawnEnemy(minionArch, diff.hpScale * 0.85, diff);
            const ma = (i * Math.PI * 2) / 3;
            m.setPosition(
              Phaser.Math.Clamp(bx + Math.cos(ma) * 90, 40, WORLD_SIZE - 40),
              Phaser.Math.Clamp(by + Math.sin(ma) * 90, 40, WORLD_SIZE - 40)
            );
          }
        }
        break;
      }
      case 'genjutsu_orb_barrage': {
        const count = 10;
        for (let i = 0; i < count; i++) {
          const a = tg.angle + (i * Math.PI * 2) / count;
          this.spawnEnemyProjectile(bx, by, a, 275, tg.damage, 0xa855f7, 2600);
        }
        break;
      }
      case 'genjutsu_nightmare_zones': {
        const pts = tg.extraPoints ?? [{ x: tg.targetX, y: tg.targetY }];
        let hit = false;
        for (const pt of pts) {
          this.spawnFusionBlast(pt.x, pt.y, 84, 0xc084fc, 0xf3e8ff);
          if (!hit && Phaser.Math.Distance.Between(pt.x, pt.y, this.player.x, this.player.y) <= 84 + 14) {
            hit = true;
            this.damagePlayerAmount(tg.damage, 1200);
          }
        }
        break;
      }
      case 'genjutsu_shadow_blink': {
        const dest = tg.extraPoints?.[0] ?? { x: tg.targetX, y: tg.targetY };
        this.spawnFusionBlast(bx, by, 55, 0x9f1239, 0xfda4af);
        boss.setPosition(dest.x, dest.y);
        this.spawnFusionBlast(dest.x, dest.y, 120, 0xe11d48, 0xfda4af);
        if (Phaser.Math.Distance.Between(dest.x, dest.y, this.player.x, this.player.y) <= 120 + 14) {
          this.damagePlayerAmount(tg.damage);
        }
        break;
      }
      case 'genjutsu_mirror_beam': {
        const base = tg.extraPoints?.[0]?.x ?? 0;
        for (let k = 0; k < 4; k++) {
          const a = base + (k * Math.PI) / 2;
          for (let step = 0; step < 3; step++) {
            this.spawnEnemyProjectile(
              bx + Math.cos(a) * step * 28,
              by + Math.sin(a) * step * 28,
              a,
              360,
              tg.damage,
              0xf43f5e,
              1900,
              1500
            );
          }
        }
        break;
      }
    }
  }

  private updateEnemyProjectiles(): void {
    this.enemyProjectiles.children.each((obj) => {
      const proj = obj as EnemyProjectileEntity;
      if (!proj.active) return true;
      if (
        this.elapsedMs >= proj.expiresAt ||
        proj.x < 0 ||
        proj.x > WORLD_SIZE ||
        proj.y < 0 ||
        proj.y > WORLD_SIZE
      ) {
        proj.destroy();
      }
      return true;
    });
  }

  private handleEnemyProjectileHit(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    projObj: Phaser.Types.Physics.Arcade.GameObjectWithBody
  ): void {
    const proj = projObj as EnemyProjectileEntity;
    if (!proj.active) return;
    const dmg = proj.damage;
    const slowMs = proj.slowMs ?? 0;
    proj.destroy();
    this.damagePlayerAmount(dmg, slowMs);
  }

  private getSkillCooldownMult(): number {
    return this.stats.elements.includes('raio') ? 0.85 : 1;
  }

  private getRangeMult(): number {
    return this.stats.elements.includes('vento') ? 1.15 : 1;
  }

  private updateSkills(): void {
    const cdMult = this.getSkillCooldownMult();

    // Processa troncos explosivos armados no tempo da run (elapsedMs)
    if (this.armedLogs.length > 0) {
      const remaining: typeof this.armedLogs = [];
      for (const item of this.armedLogs) {
        if (this.elapsedMs >= item.detonateAtMs) {
          const lx = item.sprite.x;
          const ly = item.sprite.y;
          if (item.sprite.active) item.sprite.destroy();
          this.detonateFireball(lx, ly, item.radius, item.damage);
        } else {
          remaining.push(item);
        }
      }
      this.armedLogs = remaining;
    }

    // 1. Arma Base: Kunai Veloz (Nv. 1..10)
    const castModifiers: TemporalModifiers = {
      castTimeReduction: this.stats.castTimeReduction,
    };

    const completedCast = this.castController.update<{ lvl?: number; ult?: ReturnType<typeof getUltimateDefinition> }>(
      this.elapsedMs
    );
    if (completedCast) {
      this.executeCompletedCast(completedCast);
    }

    // Priority queue for casted skills: heavy/special jutsus first, basic kunai last
    if (!this.castController.isCasting() && !this.castController.isInRecovery(this.elapsedMs)) {
      if (this.skills.forbidden_reaper_seal > 0 && this.castController.canStartCast('forbidden_reaper_seal', this.elapsedMs)) {
        const lvl = this.skills.forbidden_reaper_seal;
        const cooldown = Math.round(Math.max(2100, 4500 - (lvl - 1) * 240) * cdMult);
        this.castController.tryStartCast('forbidden_reaper_seal', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      } else if (this.skills.eye_astral > 0 && this.castController.canStartCast('eye_astral', this.elapsedMs)) {
        const lvl = this.skills.eye_astral;
        const cooldown = Math.round(Math.max(1600, 3400 - (lvl - 1) * 190) * cdMult);
        this.castController.tryStartCast('eye_astral', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      } else if (this.skills.ninjutsu_fireball > 0 && this.castController.canStartCast('ninjutsu_fireball', this.elapsedMs)) {
        const lvl = this.skills.ninjutsu_fireball;
        const cooldown = Math.round(Math.max(1050, 2450 - (lvl - 1) * 150) * cdMult);
        this.castController.tryStartCast('ninjutsu_fireball', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      } else if (this.skills.ninjutsu_earth_spikes > 0 && this.castController.canStartCast('ninjutsu_earth_spikes', this.elapsedMs)) {
        const lvl = this.skills.ninjutsu_earth_spikes;
        const cooldown = Math.round(Math.max(1150, 2500 - (lvl - 1) * 145) * cdMult);
        this.castController.tryStartCast('ninjutsu_earth_spikes', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      } else if (this.skills.ninjutsu_water_wave > 0 && this.castController.canStartCast('ninjutsu_water_wave', this.elapsedMs)) {
        const lvl = this.skills.ninjutsu_water_wave;
        const cooldown = Math.round(Math.max(1000, 2250 - (lvl - 1) * 135) * cdMult);
        this.castController.tryStartCast('ninjutsu_water_wave', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      } else if (this.skills.ninjutsu_lightning > 0 && this.castController.canStartCast('ninjutsu_lightning', this.elapsedMs)) {
        const lvl = this.skills.ninjutsu_lightning;
        const cooldown = Math.round(Math.max(950, 2350 - (lvl - 1) * 145) * cdMult);
        this.castController.tryStartCast('ninjutsu_lightning', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      } else if (this.skills.ninjutsu_wind_blade > 0 && this.castController.canStartCast('ninjutsu_wind_blade', this.elapsedMs)) {
        const lvl = this.skills.ninjutsu_wind_blade;
        const cooldown = Math.round(Math.max(700, 1700 - (lvl - 1) * 110) * cdMult);
        this.castController.tryStartCast('ninjutsu_wind_blade', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      } else if (this.skills.taijutsu_kick > 0 && this.castController.canStartCast('taijutsu_kick', this.elapsedMs)) {
        const lvl = this.skills.taijutsu_kick;
        const cooldown = Math.round(Math.max(850, 1950 - (lvl - 1) * 115) * cdMult);
        this.castController.tryStartCast('taijutsu_kick', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      } else if (this.castController.canStartCast('kunai', this.elapsedMs)) {
        const lvl = this.skills.kunai;
        const cooldown = Math.round(Math.max(280, 880 - (lvl - 1) * 62) * cdMult);
        this.castController.tryStartCast('kunai', this.elapsedMs, castModifiers, {
          cooldownMsOverride: cooldown,
          payload: { lvl },
        });
      }
    }

    this.updateCastVisuals();

    // 3. Genjutsu: Domínio da Névoa (aura sem projétil)
    if (this.skills.genjutsu_aura > 0) {
      const lvl = this.skills.genjutsu_aura;
      const mistRadiusMult = this.skills.eye_mist > 0 ? 1.25 : 1;
      const radius = Math.round((92 + (lvl - 1) * 16) * mistRadiusMult);
      this.genjutsuRing.setVisible(true).setPosition(this.player.x, this.player.y).setRadius(radius);
      const pulseScale = 0.92 + Math.sin(this.elapsedMs * 0.006) * 0.08;
      this.genjutsuPulse
        .setVisible(true)
        .setPosition(this.player.x, this.player.y)
        .setRadius(radius * pulseScale);

      if (this.elapsedMs >= this.nextGenjutsuTickMs) {
        this.nextGenjutsuTickMs = this.elapsedMs + Math.round(380 * cdMult);
        const tickDamage = Math.round(5 + lvl * 3.2);
        this.withSkillPassives('genjutsu_aura', () => {
          this.enemies.children.each((obj) => {
            const enemy = obj as EnemyEntity;
            if (!enemy.active) return true;
            const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
            if (dist <= radius + enemy.archetype.radius) {
              enemy.slowUntil = Math.max(enemy.slowUntil, this.elapsedMs + 650);
              this.damageEnemy(enemy, tickDamage, 0xc084fc, false, true);
            }
            return true;
          });
        });
      }
    }

    // 4. Ninjutsu: Clone das Sombras
    if (this.skills.ninjutsu_clone > 0) {
      this.updateShadowClones(this.skills.ninjutsu_clone, cdMult);
    }

    // 10. Invocação: Pacto do Sapo (Nv.10 = Modo Sábio dos Sapos)
    if (this.skills.summon_toad > 0) {
      this.updateSummonToad(this.skills.summon_toad, cdMult);
    }

    // 11. Invocação: Pacto da Serpente (Nv.10 = Modo Sábio das Serpentes)
    if (this.skills.summon_serpent > 0) {
      this.updateSummonSerpent(this.skills.summon_serpent, cdMult);
    }

    // 14. Fusões Duplas (Jounin), Técnicas Anbu (Nv.45) e Fusões Triplas (Kage)
    this.updateDualFusions(cdMult);
    this.updateAnbuSkills(cdMult);
    this.updateTripleFusions(cdMult);
    this.updateGroundZones();
    this.updatePendingMagnetBlasts();
  }

  private executeCompletedCast(
    completed: CastCompletion<{ lvl?: number; ult?: ReturnType<typeof getUltimateDefinition> }>
  ): void {
    const lvl = completed.payload?.lvl ?? 1;
    switch (completed.abilityId) {
      case 'kunai':
        this.fireKunai(lvl);
        break;
      case 'taijutsu_kick':
        this.withSkillPassives('taijutsu_kick', () => this.triggerTaijutsuKick(lvl));
        break;
      case 'ninjutsu_fireball':
        this.withSkillPassives('ninjutsu_fireball', () => this.fireFireball(lvl));
        break;
      case 'ninjutsu_water_wave':
        this.withSkillPassives('ninjutsu_water_wave', () => this.fireWaterWave(lvl));
        break;
      case 'ninjutsu_earth_spikes':
        this.withSkillPassives('ninjutsu_earth_spikes', () => this.triggerEarthSpikes(lvl));
        break;
      case 'ninjutsu_lightning':
        this.withSkillPassives('ninjutsu_lightning', () => this.triggerChainLightning(lvl));
        break;
      case 'ninjutsu_wind_blade':
        this.withSkillPassives('ninjutsu_wind_blade', () => this.fireWindBlade(lvl));
        break;
      case 'eye_astral':
        this.triggerAstralPulse(lvl);
        break;
      case 'forbidden_reaper_seal':
        this.triggerReaperSeal(lvl);
        break;
      case 'ultimate': {
        const ult = completed.payload?.ult ?? getUltimateDefinition(this.skills, this.stats);
        this.executeUltimate(ult);
        break;
      }
      default:
        break;
    }
  }

  private updateCastVisuals(): void {
    this.castGraphics.clear();
    const cast = this.castController.getCastProgress(this.elapsedMs);
    if (!cast) return;

    const cx = this.player.x;
    const cy = this.player.y - 4;
    const radius = cast.category === 'ultimate' ? 32 : 24;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * cast.progress;

    this.castGraphics.lineStyle(3.5, 0x0f172a, 0.55);
    this.castGraphics.strokeCircle(cx, cy, radius);

    this.castGraphics.lineStyle(cast.category === 'ultimate' ? 4.5 : 3.5, cast.accentColor, 0.92);
    this.castGraphics.beginPath();
    this.castGraphics.arc(cx, cy, radius, startAngle, endAngle, false);
    this.castGraphics.strokePath();
  }

  private showCastInterruptedNotice(): void {
    const txt = this.add
      .text(this.player.x, this.player.y - 38, 'CONJURAÇÃO INTERROMPIDA', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fbbf24',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(26);
    this.tweens.add({
      targets: txt,
      y: txt.y - 24,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private hitEnemiesInRadius(
    x: number,
    y: number,
    radius: number,
    damage: number,
    color: number,
    onHit?: (enemy: EnemyEntity) => void
  ): void {
    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;
      const d = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);
      if (d <= radius + enemy.archetype.radius) {
        if (onHit) onHit(enemy);
        this.damageEnemy(enemy, damage, color, true);
      }
      return true;
    });
  }

  private spawnFusionBlast(x: number, y: number, radius: number, fill: number, stroke: number): void {
    const fx = this.add
      .circle(x, y, 14, fill, 0.38)
      .setStrokeStyle(3, stroke, 0.95)
      .setDepth(13);
    this.tweens.add({
      targets: fx,
      scale: radius / 14,
      alpha: 0,
      duration: 260,
      onComplete: () => fx.destroy(),
    });
  }

  private addGroundZone(zone: Omit<GroundZone, 'visual' | 'nextTickMs'>, stroke: number): void {
    const visualRadius = Math.min(zone.radius, Math.max(this.scale.width, this.scale.height) * 0.85);
    const visual = this.add
      .circle(zone.x, zone.y, visualRadius, zone.color, 0.22)
      .setStrokeStyle(2.5, stroke, 0.85)
      .setDepth(3);
    const capturedPassives =
      zone.onHitPassives ??
      (!zone.fromUltimate && this.activeSkillOnHitPassives.length > 0
        ? [...this.activeSkillOnHitPassives]
        : undefined);
    this.groundZones.push({
      ...zone,
      onHitPassives: capturedPassives,
      visual,
      nextTickMs: this.elapsedMs,
    });
  }

  private updateGroundZones(): void {
    if (this.groundZones.length === 0) return;
    const remaining: GroundZone[] = [];
    for (const zone of this.groundZones) {
      if (this.elapsedMs >= zone.expiresAtMs) {
        if (zone.visual.active) zone.visual.destroy();
        continue;
      }
      if (zone.followPlayer) {
        zone.x = this.player.x;
        zone.y = this.player.y;
        zone.visual.setPosition(zone.x, zone.y);
      }
      if (this.elapsedMs >= zone.nextTickMs) {
        zone.nextTickMs = this.elapsedMs + 400;
        const prevPassives = this.activeSkillOnHitPassives;
        if (zone.onHitPassives && zone.onHitPassives.length > 0) {
          this.activeSkillOnHitPassives = zone.onHitPassives;
        }
        try {
          this.enemies.children.each((obj) => {
            const enemy = obj as EnemyEntity;
            if (!enemy.active) return true;
            const d = Phaser.Math.Distance.Between(zone.x, zone.y, enemy.x, enemy.y);
            if (d <= zone.radius + enemy.archetype.radius) {
              if (zone.slowMs > 0) {
                enemy.slowUntil = Math.max(enemy.slowUntil, this.elapsedMs + zone.slowMs);
              }
              if (zone.stunMs && zone.stunMs > 0 && !enemy.archetype.isBoss && !enemy.isEventPillar) {
                enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + zone.stunMs);
              }
              this.damageEnemy(enemy, zone.damage, zone.color, false, !zone.fromUltimate, !zone.fromUltimate);
            }
            return true;
          });
        } finally {
          this.activeSkillOnHitPassives = prevPassives;
        }
      }
      remaining.push(zone);
    }
    this.groundZones = remaining;
  }

  private updatePendingMagnetBlasts(): void {
    if (this.pendingMagnetBlasts.length > 0) {
      const remaining: typeof this.pendingMagnetBlasts = [];
      for (const blast of this.pendingMagnetBlasts) {
        if (this.elapsedMs >= blast.detonateAtMs) {
          this.spawnFusionBlast(blast.x, blast.y, blast.radius, 0x57534e, 0xe7e5e4);
          this.hitEnemiesInRadius(blast.x, blast.y, blast.radius, blast.damage, 0xd6d3d1);
        } else {
          remaining.push(blast);
        }
      }
      this.pendingMagnetBlasts = remaining;
    }

    if (this.pendingPaleMoonBursts.length > 0) {
      const remainingMoon: typeof this.pendingPaleMoonBursts = [];
      for (const burst of this.pendingPaleMoonBursts) {
        if (this.elapsedMs >= burst.detonateAtMs) {
          for (const target of burst.targets) {
            if (!target.active) continue;
            const accumulated = target.paleMoonAccumDmg ?? 0;
            target.paleMoonUntilMs = 0;
            target.paleMoonAccumDmg = 0;
            const burstDmg = Math.max(burst.minDamage, Math.round(accumulated * 1.3));
            this.spawnFusionBlast(target.x, target.y, 64, 0xa855f7, 0xe9d5ff);
            this.damageEnemy(target, burstDmg, 0xe9d5ff, true, false);
          }
        } else {
          remainingMoon.push(burst);
        }
      }
      this.pendingPaleMoonBursts = remainingMoon;
    }
  }

  private findDensestEnemy(range: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestCount = -1;
    const candidates: EnemyEntity[] = [];
    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active || enemy.isEventPillar) return true;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y) <= range) {
        candidates.push(enemy);
      }
      return true;
    });
    for (const c of candidates.slice(0, 40)) {
      let count = 0;
      for (const o of candidates) {
        if (Phaser.Math.Distance.Between(c.x, c.y, o.x, o.y) <= 110) count += 1;
      }
      if (count > bestCount) {
        bestCount = count;
        best = c;
      }
    }
    return best;
  }

  private fireFusionProjectile(
    kind: 'ice_shard' | 'scorch_orb' | 'plasma_bolt',
    texture: string,
    angle: number,
    speed: number,
    damage: number,
    pierce: number,
    lifeMs: number,
    extra: { slowMs?: number; freezeMs?: number; explosionRadius?: number } = {}
  ): void {
    const proj = this.projectiles.create(this.player.x, this.player.y, texture) as ProjectileEntity;
    proj.setDepth(12);
    proj.setRotation(angle);
    proj.kind = kind;
    proj.damage = damage;
    proj.pierceLeft = pierce;
    proj.explosionRadius = extra.explosionRadius ?? 0;
    proj.knockback = 0;
    proj.slowMs = extra.slowMs ?? 0;
    proj.freezeMs = extra.freezeMs ?? 0;
    proj.expiresAt = this.elapsedMs + Math.round(lifeMs * this.getRangeMult());
    proj.hitIds = new Set();
    proj.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  private updateDualFusions(cdMult: number): void {
    for (const id of FUSION_SKILL_IDS) {
      const lvl = this.skills[id];
      if (lvl <= 0 || this.elapsedMs < this.nextFusionMs[id]) continue;
      const isFinal = lvl >= 10;
      const synergy = getFusionSynergyMultiplier(id, this.skills, this.stats);
      const baseCd = this.getFusionBaseCooldown(id);
      const cooldown = Math.round(Math.max(baseCd * 0.4, baseCd * (1 - (lvl - 1) * 0.055)) * cdMult);
      this.nextFusionMs[id] = this.elapsedMs + cooldown;
      const dmg = Math.round(this.getFusionBaseDamage(id) * (1 + (lvl - 1) * 0.16) * synergy);
      this.withSkillPassives(id, () => this.castFusion(id, lvl, isFinal, dmg));
    }
  }

  private updateAnbuSkills(cdMult: number): void {
    for (const id of ANBU_SKILL_IDS) {
      const lvl = this.skills[id];
      if (lvl <= 0 || this.elapsedMs < this.nextAnbuMs[id]) continue;
      const baseCd =
        id === 'genjutsu_pale_moon' || id === 'wind_thousand_cuts'
          ? 14000
          : id === 'water_leviathan' || id === 'earth_avalanche'
            ? 12000
            : id === 'taijutsu_meteor_heel'
              ? 8000
              : 10000;
      const cooldown = Math.round(Math.max(baseCd * 0.4, baseCd * (1 - (lvl - 1) * 0.055)) * cdMult);
      this.nextAnbuMs[id] = this.elapsedMs + cooldown;
      this.withSkillPassives(id, () => this.castAnbuSkill(id, lvl));
    }
  }

  private applyAreaHit(
    x: number,
    y: number,
    radius: number,
    damage: number,
    color: number,
    opts: { knockback?: number; stunMs?: number; slowMs?: number; burn?: boolean } = {}
  ): number {
    let hitCount = 0;
    this.hitEnemiesInRadius(x, y, radius, damage, color, (enemy) => {
      hitCount += 1;
      if (opts.stunMs && !enemy.archetype.isBoss) {
        enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + opts.stunMs);
      }
      if (opts.slowMs) {
        enemy.slowUntil = Math.max(enemy.slowUntil, this.elapsedMs + opts.slowMs);
      }
      if (opts.burn && !enemy.isEventPillar && !this.activeSkillOnHitPassives.includes('burn')) {
        enemy.status.apply('burn', this.elapsedMs, {
          durationMs: 3000,
          resistance: {
            isBoss: enemy.archetype.isBoss,
            isElite: enemy.archetype.id === 'samurai',
          },
        });
      }
      if (opts.knockback && !enemy.archetype.isBoss && !enemy.isEventPillar) {
        const ang = Phaser.Math.Angle.Between(x, y, enemy.x, enemy.y);
        enemy.setVelocity(Math.cos(ang) * opts.knockback, Math.sin(ang) * opts.knockback);
        enemy.knockbackUntil = Math.max(enemy.knockbackUntil, this.elapsedMs + 180);
      }
    });
    return hitCount;
  }

  private castAnbuSkill(id: AnbuSkillId, lvl: number): void {
    const isMarco1 = lvl >= 5;
    const isFinal = lvl >= 10;
    const dmg = Math.round((56 + (lvl - 1) * 14) * (isFinal ? 1.35 : 1));
    const px = this.player.x;
    const py = this.player.y;

    switch (id) {
      case 'taijutsu_meteor_heel': {
        const target = this.findDensestEnemy(520) ?? this.player;
        const radius = 155 + lvl * 10;
        spawnArtVfx(this, 'art_vfx_explosion', 'art_vfx_explosion_play', target.x, target.y, {
          scale: 2.2,
          depth: 15,
          tint: 0x4ade80,
        });
        this.spawnFusionBlast(target.x, target.y, radius, 0x22c55e, 0x86efac);
        this.applyAreaHit(target.x, target.y, radius, dmg, 0x22c55e, {
          knockback: 260,
          stunMs: isFinal ? 1000 : 450,
        });
        if (isMarco1) {
          for (let i = 0; i < 4; i++) {
            const ang = (Math.PI / 2) * i;
            const ox = target.x + Math.cos(ang) * 115;
            const oy = target.y + Math.sin(ang) * 115;
            this.spawnFusionBlast(ox, oy, 85, 0x22c55e, 0x86efac);
            this.applyAreaHit(ox, oy, 85, Math.round(dmg * 0.65), 0x86efac, {
              knockback: 180,
            });
          }
        }
        break;
      }
      case 'genjutsu_pale_moon': {
        const screenRadius = Math.ceil(Math.hypot(this.scale.width, this.scale.height) * 0.65);
        const radius = isFinal ? Math.max(720, screenRadius) : 260 + lvl * 14;
        const freezeMs = isFinal ? 3000 : 2000;
        spawnArtVfx(this, 'art_vfx_summon_circle', 'art_vfx_summon_circle_play', px, py, {
          scale: isFinal ? 3.2 : 2.1,
          depth: 8,
          tint: 0xc084fc,
          alpha: 0.85,
        });
        this.spawnFusionBlast(px, py, Math.min(radius, 420), 0xa855f7, 0xe9d5ff);
        const frozenTargets: EnemyEntity[] = [];
        this.enemies.children.each((obj) => {
          const enemy = obj as EnemyEntity;
          if (!enemy.active) return true;
          const d = Phaser.Math.Distance.Between(px, py, enemy.x, enemy.y);
          if (d <= radius + enemy.archetype.radius) {
            if (!enemy.archetype.isBoss && !enemy.isEventPillar) {
              enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + freezeMs);
              if (isMarco1) {
                enemy.paleMoonUntilMs = this.elapsedMs + freezeMs;
                enemy.paleMoonAccumDmg = 0;
                frozenTargets.push(enemy);
              }
            }
            this.damageEnemy(enemy, Math.round(dmg * 0.7), 0xc084fc, true);
          }
          return true;
        });
        if (isMarco1 && frozenTargets.length > 0) {
          this.pendingPaleMoonBursts.push({
            targets: frozenTargets,
            detonateAtMs: this.elapsedMs + freezeMs,
            minDamage: Math.round(dmg * 0.3),
          });
        }
        break;
      }
      case 'fire_solar_crown': {
        const radius = 380 + lvl * 10;
        spawnArtVfx(this, 'art_vfx_fireball', 'art_vfx_fireball_play', px, py, {
          scale: 2.6,
          depth: 14,
          tint: 0xf97316,
        });
        this.spawnFusionBlast(px, py, radius, 0xf97316, 0xfde047);
        this.applyAreaHit(px, py, radius, dmg, 0xf97316, { burn: true });
        if (isMarco1) {
          this.pendingMagnetBlasts.push({
            x: px,
            y: py,
            radius,
            damage: dmg,
            detonateAtMs: this.elapsedMs + 500,
          });
        }
        if (isFinal) {
          this.addGroundZone(
            {
              x: px,
              y: py,
              radius: 165,
              damage: Math.round(dmg * 0.45),
              color: 0xf97316,
              slowMs: 0,
              expiresAtMs: this.elapsedMs + 4000,
              followPlayer: true,
            },
            0xfde047
          );
        }
        break;
      }
      case 'water_leviathan': {
        const target = this.findNearestEnemy(780);
        const angle = target
          ? Phaser.Math.Angle.Between(px, py, target.x, target.y)
          : Math.atan2(this.lastMoveDir.y, this.lastMoveDir.x);
        const passes = isMarco1 ? [angle, angle + Math.PI] : [angle];
        for (const a of passes) {
          for (let step = 1; step <= 4; step++) {
            const sx = px + Math.cos(a) * step * 140;
            const sy = py + Math.sin(a) * step * 140;
            spawnArtVfx(this, 'art_vfx_water_wave', 'art_vfx_water_wave_play', sx, sy, {
              scale: 1.9,
              rotation: a,
              depth: 13,
            });
            this.applyAreaHit(sx, sy, 115, dmg, 0x0ea5e9, { slowMs: 2500, knockback: 180 });
          }
        }
        if (isFinal) {
          this.addGroundZone(
            {
              x: px,
              y: py,
              radius: WORLD_SIZE,
              damage: Math.round(dmg * 0.25),
              color: 0x0284c7,
              slowMs: 2600,
              expiresAtMs: this.elapsedMs + 5000,
              followPlayer: true,
            },
            0x7dd3fc
          );
        }
        break;
      }
      case 'earth_avalanche': {
        const dirs = isFinal
          ? [0, Math.PI / 2, Math.PI, -Math.PI / 2]
          : [Math.atan2(this.lastMoveDir.y, this.lastMoveDir.x)];
        for (const dir of dirs) {
          for (let i = 1; i <= 3; i++) {
            const rx = px + Math.cos(dir) * i * 130;
            const ry = py + Math.sin(dir) * i * 130;
            spawnArtVfx(this, 'art_vfx_earth_spikes', 'art_vfx_earth_spikes_play', rx, ry, {
              scale: 1.8,
              depth: 13,
            });
            this.spawnFusionBlast(rx, ry, 95, 0xd97706, 0xfde68a);
            this.applyAreaHit(rx, ry, 95, dmg, 0xd97706, {
              stunMs: isMarco1 ? 750 : 400,
              knockback: 160,
            });
          }
        }
        break;
      }
      case 'lightning_judgment': {
        const count = isFinal ? 5 : isMarco1 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const target = this.findDensestEnemy(680) ?? this.findNearestEnemy(680);
          const tx = target
            ? target.x + (i === 0 ? 0 : Phaser.Math.Between(-140, 140))
            : px + Phaser.Math.Between(-180, 180);
          const ty = target
            ? target.y + (i === 0 ? 0 : Phaser.Math.Between(-140, 140))
            : py + Phaser.Math.Between(-180, 180);
          this.spawnFusionBlast(tx, ty, 125, 0x38bdf8, 0xe0f2fe);
          this.applyAreaHit(tx, ty, 125, Math.round(dmg * 1.15), 0x38bdf8, { stunMs: 900 });
          if (isMarco1) {
            this.addGroundZone(
              {
                x: tx,
                y: ty,
                radius: 110,
                damage: Math.round(dmg * 0.35),
                color: 0x38bdf8,
                slowMs: 0,
                stunMs: 400,
                expiresAtMs: this.elapsedMs + 2000,
              },
              0xe0f2fe
            );
          }
        }
        break;
      }
      case 'wind_thousand_cuts': {
        const duration = isMarco1 ? 2500 : 1500;
        const radius = 340 + lvl * 12;
        spawnArtVfx(this, 'art_vfx_wind', 'art_vfx_wind_play', px, py, {
          scale: 2.6,
          depth: 14,
          tint: 0x2dd4bf,
        });
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6;
          spawnArtVfx(
            this,
            'art_vfx_slash',
            'art_vfx_slash_play',
            px + Math.cos(a) * 140,
            py + Math.sin(a) * 140,
            { scale: 1.6, rotation: a, depth: 14, tint: 0x5eead4 }
          );
        }
        this.addGroundZone(
          {
            x: px,
            y: py,
            radius,
            damage: Math.round(dmg * (isFinal ? 0.55 : 0.4)),
            color: 0x2dd4bf,
            slowMs: 0,
            expiresAtMs: this.elapsedMs + duration,
            followPlayer: true,
          },
          0x99f6e4
        );
        break;
      }
    }
  }

  private updateTripleFusions(cdMult: number): void {
    for (const id of TRIPLE_FUSION_SKILL_IDS) {
      const lvl = this.skills[id];
      if (lvl <= 0 || this.elapsedMs < this.nextTripleFusionMs[id]) continue;
      const isFinal = lvl >= 10;
      const synergy = getTripleFusionSynergyMultiplier(id, this.skills, this.stats);
      const baseCd = 3800;
      const cooldown = Math.round(Math.max(baseCd * 0.4, baseCd * (1 - (lvl - 1) * 0.055)) * cdMult);
      this.nextTripleFusionMs[id] = this.elapsedMs + cooldown;
      const dmg = Math.round(88 * (1 + (lvl - 1) * 0.18) * synergy);
      this.withSkillPassives(id, () => this.castTripleFusion(id, lvl, isFinal, dmg));
    }
  }

  private castTripleFusion(
    id: TripleFusionSkillId,
    lvl: number,
    isFinal: boolean,
    dmg: number
  ): void {
    const px = this.player.x;
    const py = this.player.y;
    const target = this.findDensestEnemy(680) ?? this.findNearestEnemy(680);
    const tx = target ? target.x : px + this.lastMoveDir.x * 160;
    const ty = target ? target.y : py + this.lastMoveDir.y * 160;

    switch (id) {
      case 'triple_dust': {
        // Prisma geométrico de desintegração (Fogo+Terra+Vento)
        const radius = isFinal ? 240 : 165 + lvl * 8;
        spawnArtVfx(this, 'art_vfx_summon_circle', 'art_vfx_summon_circle_play', tx, ty, {
          scale: isFinal ? 2.8 : 2.0,
          depth: 15,
          tint: 0xfef08a,
        });
        const prism = this.add
          .rectangle(tx, ty, radius * 1.4, radius * 1.4, 0xfef9c3, 0.35)
          .setStrokeStyle(4, 0xffffff, 0.95)
          .setRotation(Math.PI / 4)
          .setDepth(14);
        this.tweens.add({
          targets: prism,
          scale: 0.15,
          alpha: 0,
          rotation: Math.PI * 1.25,
          duration: 360,
          onComplete: () => prism.destroy(),
        });
        this.applyAreaHit(tx, ty, radius, Math.round(dmg * 1.45), 0xfef08a, {
          stunMs: 700,
        });
        break;
      }
      case 'triple_glacial_cyclone': {
        // Ciclone que puxa, congela e eletrifica (Água+Vento+Raio)
        const radius = isFinal ? 260 : 190 + lvl * 8;
        spawnArtVfx(this, 'art_vfx_wind', 'art_vfx_wind_play', tx, ty, {
          scale: isFinal ? 2.8 : 2.1,
          depth: 15,
          tint: 0x67e8f9,
        });
        this.enemies.children.each((obj) => {
          const enemy = obj as EnemyEntity;
          if (!enemy.active || enemy.isEventPillar) return true;
          const d = Phaser.Math.Distance.Between(tx, ty, enemy.x, enemy.y);
          if (d <= radius && d > 18) {
            const ang = Phaser.Math.Angle.Between(enemy.x, enemy.y, tx, ty);
            enemy.x += Math.cos(ang) * Math.min(85, d * 0.55);
            enemy.y += Math.sin(ang) * Math.min(85, d * 0.55);
          }
          return true;
        });
        this.spawnFusionBlast(tx, ty, radius, 0x67e8f9, 0xe0f2fe);
        this.applyAreaHit(tx, ty, radius, dmg, 0x67e8f9, {
          stunMs: isFinal ? 1300 : 850,
          slowMs: 2600,
        });
        break;
      }
      case 'triple_tectonic_eruption': {
        // Fissuras radiais de magma e vapor (Fogo+Água+Terra)
        const rays = isFinal ? 8 : 5;
        for (let i = 0; i < rays; i++) {
          const ang = (Math.PI * 2 * i) / rays;
          const rx = px + Math.cos(ang) * 145;
          const ry = py + Math.sin(ang) * 145;
          spawnArtVfx(this, 'art_vfx_earth_spikes', 'art_vfx_earth_spikes_play', rx, ry, {
            scale: 1.7,
            depth: 14,
            tint: 0xfb923c,
          });
          this.addGroundZone(
            {
              x: rx,
              y: ry,
              radius: 88,
              damage: Math.round(dmg * 0.4),
              color: 0xf97316,
              slowMs: 1200,
              expiresAtMs: this.elapsedMs + 2600,
            },
            0xfdba74
          );
          this.applyAreaHit(rx, ry, 100, dmg, 0xfb923c, { burn: true, knockback: 140 });
        }
        break;
      }
      case 'triple_seismic_meteor': {
        // Meteoro carregado com onda elétrica (Fogo+Terra+Raio)
        const count = isFinal ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const mx = tx + (i === 0 ? 0 : Phaser.Math.Between(-150, 150));
          const my = ty + (i === 0 ? 0 : Phaser.Math.Between(-150, 150));
          const radius = isFinal ? 225 : 175 + lvl * 6;
          spawnArtVfx(this, 'art_vfx_explosion', 'art_vfx_explosion_play', mx, my, {
            scale: 2.5,
            depth: 15,
            tint: 0xfacc15,
          });
          this.spawnFusionBlast(mx, my, radius, 0xf59e0b, 0xfef08a);
          this.applyAreaHit(mx, my, radius, Math.round(dmg * 1.3), 0xfacc15, {
            stunMs: 1100,
            burn: true,
            knockback: 240,
          });
        }
        break;
      }
      case 'triple_phoenix_bolt': {
        // Ave de plasma em zigue-zague (Fogo+Vento+Raio)
        const bolts = isFinal ? 3 : 1;
        for (let b = 0; b < bolts; b++) {
          const baseAng = Phaser.Math.Angle.Between(px, py, tx, ty) + (b - (bolts - 1) / 2) * 0.45;
          for (let step = 1; step <= 4; step++) {
            const zig = (step % 2 === 0 ? 1 : -1) * 0.25;
            const sx = px + Math.cos(baseAng + zig) * step * 130;
            const sy = py + Math.sin(baseAng + zig) * step * 130;
            spawnArtVfx(this, 'art_vfx_fireball', 'art_vfx_fireball_play', sx, sy, {
              scale: 1.8,
              rotation: baseAng + zig,
              depth: 14,
              tint: 0xf472b6,
            });
            this.applyAreaHit(sx, sy, 110, dmg, 0xf472b6, { burn: true, stunMs: 450 });
          }
        }
        break;
      }
      case 'triple_boiling_tempest': {
        // Nuvem de vapor descarrega raios contínuos (Fogo+Água+Raio)
        const radius = isFinal ? 240 : 180 + lvl * 6;
        spawnArtVfx(this, 'art_vfx_smoke_puff', 'art_vfx_smoke_puff_play', tx, ty, {
          scale: 2.6,
          depth: 13,
          tint: 0x38bdf8,
        });
        this.addGroundZone(
          {
            x: tx,
            y: ty,
            radius,
            damage: Math.round(dmg * 0.48),
            color: 0x38bdf8,
            slowMs: 1400,
            stunMs: 450,
            expiresAtMs: this.elapsedMs + 3200,
          },
          0xe0f2fe
        );
        this.applyAreaHit(tx, ty, radius, dmg, 0x38bdf8, { stunMs: 650, burn: true });
        break;
      }
      case 'triple_scalding_mist': {
        // Furacão de vapor que derrete e espalha queimadura (Fogo+Água+Vento)
        const radius = isFinal ? 260 : 200 + lvl * 8;
        spawnArtVfx(this, 'art_vfx_wind', 'art_vfx_wind_play', px, py, {
          scale: 2.5,
          depth: 13,
          tint: 0xfda4af,
        });
        this.addGroundZone(
          {
            x: px,
            y: py,
            radius,
            damage: Math.round(dmg * 0.45),
            color: 0xf43f5e,
            slowMs: 1500,
            expiresAtMs: this.elapsedMs + 3200,
            followPlayer: true,
          },
          0xfda4af
        );
        this.applyAreaHit(px, py, radius, dmg, 0xf43f5e, { burn: true, slowMs: 2000 });
        break;
      }
      case 'triple_frozen_forest': {
        // Árvores de gelo brotam e estilhaçam em cadeia (Água+Terra+Vento)
        const trees = isFinal ? 5 : 3;
        for (let i = 0; i < trees; i++) {
          const ang = (Math.PI * 2 * i) / trees;
          const fx = tx + Math.cos(ang) * 95;
          const fy = ty + Math.sin(ang) * 95;
          spawnArtVfx(this, 'art_vfx_earth_spikes', 'art_vfx_earth_spikes_play', fx, fy, {
            scale: 1.7,
            depth: 14,
            tint: 0x7dd3fc,
          });
          this.spawnFusionBlast(fx, fy, 110, 0x7dd3fc, 0xe0f2fe);
          this.applyAreaHit(fx, fy, 110, dmg, 0x7dd3fc, { stunMs: 950, slowMs: 2400 });
        }
        break;
      }
      case 'triple_storm_swamp': {
        // Pântano eletrificado que prende e paralisa (Água+Terra+Raio)
        const radius = isFinal ? 255 : 195 + lvl * 8;
        spawnArtVfx(this, 'art_vfx_water_wave', 'art_vfx_water_wave_play', tx, ty, {
          scale: 2.3,
          depth: 13,
          tint: 0x34d399,
        });
        this.addGroundZone(
          {
            x: tx,
            y: ty,
            radius,
            damage: Math.round(dmg * 0.45),
            color: 0x10b981,
            slowMs: 2200,
            stunMs: 650,
            expiresAtMs: this.elapsedMs + 3400,
          },
          0x6ee7b7
        );
        this.applyAreaHit(tx, ty, radius, dmg, 0x34d399, { stunMs: 900, slowMs: 2400 });
        break;
      }
      case 'triple_iron_tempest': {
        // Fragmentos metálicos magnetizados orbitam e disparam (Terra+Vento+Raio)
        const shards = isFinal ? 12 : 8;
        for (let i = 0; i < shards; i++) {
          const ang = (Math.PI * 2 * i) / shards;
          this.fireFusionProjectile(
            'plasma_bolt',
            'proj_plasma',
            ang,
            560,
            Math.round(dmg * 0.85),
            6,
            1300
          );
        }
        spawnArtVfx(this, 'art_vfx_slash', 'art_vfx_slash_play', px, py, {
          scale: 2.2,
          depth: 14,
          tint: 0xcbd5e1,
        });
        this.spawnFusionBlast(px, py, 160, 0xcbd5e1, 0xffffff);
        break;
      }
    }
  }

  private getFusionBaseCooldown(id: FusionSkillId): number {
    switch (id) {
      case 'fusion_steam':
        return 4200;
      case 'fusion_lava':
        return 3200;
      case 'fusion_magnetism':
        return 3600;
      case 'fusion_electric_typhoon':
        return 3400;
      case 'fusion_plasma':
        return 1900;
      case 'fusion_ice':
        return 1500;
      default:
        return 2400;
    }
  }

  private getFusionBaseDamage(id: FusionSkillId): number {
    switch (id) {
      case 'fusion_steam':
      case 'fusion_lava':
        return 14;
      case 'fusion_plasma':
        return 62;
      case 'fusion_blast':
        return 48;
      case 'fusion_ice':
        return 30;
      default:
        return 40;
    }
  }

  private castFusion(id: FusionSkillId, lvl: number, isFinal: boolean, dmg: number): void {
    const range = Math.round(560 * this.getRangeMult());
    const nearest = this.findNearestEnemy(range);
    const aim = nearest
      ? Phaser.Math.Angle.Between(this.player.x, this.player.y, nearest.x, nearest.y)
      : Math.atan2(this.lastMoveDir.y, this.lastMoveDir.x);

    switch (id) {
      case 'fusion_wood': {
        const target = this.findDensestEnemy(range) ?? nearest;
        if (!target) return;
        const tx = target.x;
        const ty = target.y;
        const radius = (isFinal ? 150 : 90) + lvl * 6;
        this.spawnFusionBlast(tx, ty, radius, 0x15803d, 0x86efac);
        this.hitEnemiesInRadius(tx, ty, radius, dmg, 0x4ade80, (enemy) => {
          if (!enemy.archetype.isBoss && !enemy.isEventPillar) {
            enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + (isFinal ? 1600 : 1000));
          }
        });
        if (isFinal) {
          this.addGroundZone(
            {
              x: tx,
              y: ty,
              radius,
              damage: Math.round(dmg * 0.35),
              color: 0x15803d,
              slowMs: 800,
              stunMs: 900,
              expiresAtMs: this.elapsedMs + 3000,
            },
            0x86efac
          );
        }
        break;
      }
      case 'fusion_ice': {
        const count = isFinal ? 7 : Math.min(5, 2 + Math.floor(lvl / 3));
        for (let i = 0; i < count; i++) {
          const angle = aim + (i - (count - 1) / 2) * 0.14;
          this.fireFusionProjectile('ice_shard', 'proj_ice_shard', angle, 620, dmg, 3 + Math.floor(lvl / 3), 1300, {
            slowMs: 1600,
            freezeMs: isFinal ? 1000 : 0,
          });
        }
        break;
      }
      case 'fusion_storm': {
        const strikes = isFinal ? 8 : 3 + Math.floor(lvl / 2);
        const candidates: EnemyEntity[] = [];
        this.enemies.children.each((obj) => {
          const e = obj as EnemyEntity;
          if (e.active && Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) <= range) {
            candidates.push(e);
          }
          return true;
        });
        for (let s = 0; s < strikes && candidates.length > 0; s++) {
          const idx = Math.floor(this.rng() * candidates.length);
          const t = candidates.splice(idx, 1)[0];
          const tx = t.x;
          const ty = t.y;
          const bolt = this.add.graphics().setDepth(16);
          bolt.lineStyle(3, 0x7dd3fc, 1);
          bolt.lineBetween(tx + Phaser.Math.Between(-14, 14), ty - 220, tx, ty);
          this.tweens.add({ targets: bolt, alpha: 0, duration: 220, onComplete: () => bolt.destroy() });
          this.hitEnemiesInRadius(tx, ty, 58, dmg, 0x38bdf8, (enemy) => {
            enemy.slowUntil = Math.max(enemy.slowUntil, this.elapsedMs + 900);
          });
        }
        break;
      }
      case 'fusion_steam': {
        this.addGroundZone(
          {
            x: this.player.x,
            y: this.player.y,
            radius: (isFinal ? 190 : 120) + lvl * 6,
            damage: dmg,
            color: 0xe2e8f0,
            slowMs: 600,
            expiresAtMs: this.elapsedMs + (isFinal ? 4000 : 3000),
            followPlayer: true,
          },
          0xf8fafc
        );
        break;
      }
      case 'fusion_lava': {
        const pools = isFinal ? 4 : 1 + Math.floor(lvl / 4);
        for (let p = 0; p < pools; p++) {
          const target = p === 0 ? this.findDensestEnemy(range) ?? nearest : nearest;
          const ox = target ? target.x : this.player.x;
          const oy = target ? target.y : this.player.y;
          this.addGroundZone(
            {
              x: ox + (p === 0 ? 0 : Math.round((this.rng() * 2 - 1) * 140)),
              y: oy + (p === 0 ? 0 : Math.round((this.rng() * 2 - 1) * 140)),
              radius: 70 + lvl * 4,
              damage: dmg + 4,
              color: 0xea580c,
              slowMs: 0,
              expiresAtMs: this.elapsedMs + 3200,
            },
            0xfb923c
          );
        }
        break;
      }
      case 'fusion_scorch': {
        const count = isFinal ? 4 : 1 + Math.floor(lvl / 4);
        for (let i = 0; i < count; i++) {
          const angle = aim + (i - (count - 1) / 2) * 0.35;
          this.fireFusionProjectile('scorch_orb', 'proj_scorch_orb', angle, 380, dmg, 1, 1700, {
            explosionRadius: (isFinal ? 120 : 84) + lvl * 4,
          });
        }
        break;
      }
      case 'fusion_plasma': {
        const count = isFinal ? 3 : 1;
        for (let i = 0; i < count; i++) {
          const angle = aim + (i - (count - 1) / 2) * 0.12;
          this.fireFusionProjectile('plasma_bolt', 'proj_plasma_bolt', angle, 900, dmg, 99, 1200);
        }
        break;
      }
      case 'fusion_magnetism': {
        const target = this.findDensestEnemy(range) ?? nearest;
        if (!target) return;
        const vx = target.x;
        const vy = target.y;
        const pullR = (isFinal ? 320 : 190) + lvl * 8;
        this.enemies.children.each((obj) => {
          const enemy = obj as EnemyEntity;
          if (!enemy.active || enemy.archetype.isBoss || enemy.isEventPillar) return true;
          const d = Phaser.Math.Distance.Between(vx, vy, enemy.x, enemy.y);
          if (d <= pullR && d > 8) {
            const a = Phaser.Math.Angle.Between(enemy.x, enemy.y, vx, vy);
            enemy.setVelocity(Math.cos(a) * 320, Math.sin(a) * 320);
            enemy.knockbackUntil = Math.max(enemy.knockbackUntil, this.elapsedMs + 260);
          }
          return true;
        });
        const vortex = this.add
          .circle(vx, vy, pullR, 0x78716c, 0.12)
          .setStrokeStyle(3, 0xd6d3d1, 0.8)
          .setDepth(4);
        this.tweens.add({
          targets: vortex,
          scale: 0.15,
          duration: 380,
          onComplete: () => vortex.destroy(),
        });
        this.pendingMagnetBlasts.push({
          x: vx,
          y: vy,
          radius: (isFinal ? 150 : 100) + lvl * 5,
          damage: dmg,
          detonateAtMs: this.elapsedMs + 380,
        });
        break;
      }
      case 'fusion_blast': {
        const radius = (isFinal ? 230 : 160) + lvl * 6;
        this.spawnFusionBlast(this.player.x, this.player.y, radius, 0xa16207, 0xfde047);
        const chainQueue: { x: number; y: number }[] = [];
        this.enemies.children.each((obj) => {
          const enemy = obj as EnemyEntity;
          if (!enemy.active) return true;
          const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
          if (d <= radius + enemy.archetype.radius) {
            const ex = enemy.x;
            const ey = enemy.y;
            this.damageEnemy(enemy, dmg, 0xfacc15, true);
            if (!enemy.active) chainQueue.push({ x: ex, y: ey });
          }
          return true;
        });
        const maxChains = isFinal ? 12 : 2;
        let chainCount = 0;
        while (chainQueue.length > 0 && chainCount < maxChains) {
          const pos = chainQueue.shift()!;
          chainCount += 1;
          this.spawnFusionBlast(pos.x, pos.y, 70, 0xca8a04, 0xfef08a);
          const chainDmg = Math.round(dmg * 0.5);
          this.enemies.children.each((obj) => {
            const enemy = obj as EnemyEntity;
            if (!enemy.active) return true;
            const d = Phaser.Math.Distance.Between(pos.x, pos.y, enemy.x, enemy.y);
            if (d <= 70 + enemy.archetype.radius) {
              const ex = enemy.x;
              const ey = enemy.y;
              this.damageEnemy(enemy, chainDmg, 0xfde047, true);
              if (isFinal && !enemy.active && chainCount + chainQueue.length < maxChains) {
                chainQueue.push({ x: ex, y: ey });
              }
            }
            return true;
          });
        }
        break;
      }
      case 'fusion_electric_typhoon': {
        const pulses = isFinal ? 5 : 3;
        const radius = (isFinal ? 210 : 140) + lvl * 6;
        const startX = isFinal ? this.player.x : (nearest?.x ?? this.player.x);
        const startY = isFinal ? this.player.y : (nearest?.y ?? this.player.y);
        this.addGroundZone(
          {
            x: startX,
            y: startY,
            radius,
            damage: Math.round(dmg * 0.45),
            color: 0x22d3ee,
            slowMs: 500,
            expiresAtMs: this.elapsedMs + pulses * 400,
            followPlayer: isFinal,
          },
          0xa5f3fc
        );
        this.enemies.children.each((obj) => {
          const enemy = obj as EnemyEntity;
          if (!enemy.active || enemy.archetype.isBoss || enemy.isEventPillar) return true;
          const d = Phaser.Math.Distance.Between(startX, startY, enemy.x, enemy.y);
          if (d <= radius && this.rng() < 0.35) {
            enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + 500);
          }
          return true;
        });
        break;
      }
    }
  }

  private tryUltimate(): void {
    if (
      this.phase !== 'playing' ||
      this.isFiringUltimate ||
      this.castController.getActiveCast()?.abilityId === 'ultimate'
    ) {
      return;
    }
    if (this.stats.ultimateCharge < ULTIMATE_MAX_CHARGE) return;

    const ult = getUltimateDefinition(this.skills, this.stats);
    const started = this.castController.tryStartCast(
      'ultimate',
      this.elapsedMs,
      { castTimeReduction: this.stats.castTimeReduction },
      { allowOverride: true, payload: { ult } }
    );
    if (!started) return;

    this.stats.ultimateCharge = 0;
    this.stats.ultimateDamageBuffer = 0;
    this.invulnUntilMs = Math.max(this.invulnUntilMs, this.elapsedMs + 1400);
    this.showBanner(`CONJURANDO ULTIMATE: ${ult.name.toUpperCase()}...`, ult.hex);
  }

  private executeUltimate(ult: ReturnType<typeof getUltimateDefinition>): void {
    this.isFiringUltimate = true;
    this.showBanner(`ULTIMATE: ${ult.name.toUpperCase()}!`, ult.hex);
    this.cameras.main.flash(260, (ult.color >> 16) & 0xff, (ult.color >> 8) & 0xff, ult.color & 0xff);
    this.cameras.main.shake(320, 0.012);

    const baseDmg = Math.round((140 + this.stats.level * 9) * ult.damageMultiplier);
    const cam = this.cameras.main;
    const viewRect = new Phaser.Geom.Rectangle(cam.scrollX - 40, cam.scrollY - 40, cam.width + 80, cam.height + 80);

    const wave = this.add
      .circle(this.player.x, this.player.y, 30, ult.color, 0.3)
      .setStrokeStyle(6, 0xffffff, 0.9)
      .setDepth(20);
    this.tweens.add({
      targets: wave,
      scale: Math.max(cam.width, cam.height) / 30,
      alpha: 0,
      duration: 520,
      onComplete: () => wave.destroy(),
    });

    if (ult.element === null && !ult.isFused) {
      // Tempestade de Kunais: espiral de 60 kunais
      const kunaiKey = resolveTextureKey(this, 'art_kunai', 'proj_kunai');
      for (let i = 0; i < 60; i++) {
        const angle = (i / 60) * Math.PI * 6;
        const proj = this.projectiles.create(this.player.x, this.player.y, kunaiKey) as ProjectileEntity;
        if (kunaiKey === 'art_kunai') {
          proj.setScale(0.5);
          proj.setCircle(28, 4, -12);
        }
        proj.setDepth(12);
        proj.setRotation(angle);
        proj.kind = 'kunai';
        proj.damage = Math.round(baseDmg * 0.45);
        proj.pierceLeft = 6;
        proj.explosionRadius = 0;
        proj.knockback = 120;
        proj.slowMs = 0;
        proj.fromUltimate = true;
        proj.expiresAt = this.elapsedMs + 1400;
        proj.hitIds = new Set();
        const speed = 420 + (i % 6) * 40;
        proj.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      }
    } else {
      if (ult.element === 'vento') {
        const slash = this.add
          .rectangle(WORLD_SIZE / 2, this.player.y, WORLD_SIZE, 220, 0x2dd4bf, 0.35)
          .setStrokeStyle(4, 0xccfbf1, 0.95)
          .setDepth(20);
        this.tweens.add({
          targets: slash,
          scaleY: 0.1,
          alpha: 0,
          duration: 420,
          onComplete: () => slash.destroy(),
        });
      }
      this.enemies.children.each((obj) => {
        const enemy = obj as EnemyEntity;
        if (!enemy.active) return true;
        const inWindHorizon =
          ult.element === 'vento' && Math.abs(enemy.y - this.player.y) <= 130 + enemy.archetype.radius;
        if (!viewRect.contains(enemy.x, enemy.y) && !inWindHorizon) return true;
        if (ult.element === 'terra' && !enemy.archetype.isBoss && !enemy.isEventPillar) {
          enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + 1500);
        } else if (ult.element === 'agua') {
          enemy.slowUntil = Math.max(enemy.slowUntil, this.elapsedMs + 2500);
        } else if (ult.element === 'fogo' && !enemy.isEventPillar) {
          enemy.status.apply('burn', this.elapsedMs, {
            durationMs: 4000,
            resistance: {
              isBoss: enemy.archetype.isBoss,
              isElite: enemy.archetype.id === 'samurai',
            },
          });
        }
        this.damageEnemy(enemy, baseDmg, ult.color, true, false);
        return true;
      });
      if (ult.element === 'agua') {
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.2));
        if (this.stats.maxShield > 0) this.stats.shield = this.stats.maxShield;
      } else if (ult.element === 'fogo') {
        this.addGroundZone(
          {
            x: this.player.x,
            y: this.player.y,
            radius: 260,
            damage: Math.round(baseDmg * 0.25),
            color: 0xf97316,
            slowMs: 0,
            fromUltimate: true,
            expiresAtMs: this.elapsedMs + 3000,
            followPlayer: true,
          },
          0xfef08a
        );
      }
    }

    this.isFiringUltimate = false;
  }

  private updateSummonToad(lvl: number, cdMult: number): void {
    const isSage = lvl >= 10;
    if (!this.toadSprite) {
      const toadKey = resolveTextureKey(this, 'art_summon_toad', 'summon_toad');
      this.toadSprite = this.add.sprite(this.player.x + 42, this.player.y + 24, toadKey).setDepth(10);
      if (toadKey === 'art_summon_toad') {
        this.toadSprite.setOrigin(0.5, 56 / 64);
        playAnimSafe(this.toadSprite, 'art_summon_toad_hop');
      }
      spawnArtVfx(this, 'art_vfx_summon_circle', 'art_vfx_summon_circle_play', this.player.x + 42, this.player.y + 24, {
        scale: 1.2,
        depth: 9,
      });
    }
    const isHdToad = this.toadSprite.texture.key === 'art_summon_toad';
    this.toadSprite.setScale(
      isHdToad
        ? isSage
          ? 0.675
          : (0.95 + lvl * 0.03) / 2
        : isSage
          ? 1.35
          : 0.95 + lvl * 0.03
    );
    if (isSage) this.toadSprite.setTint(0xfde047);

    // Avança salto em andamento usando tempo da run (elapsedMs) para não cancelar em modais
    if (this.activeToadLeap) {
      const leap = this.activeToadLeap;
      const t = Phaser.Math.Clamp(
        (this.elapsedMs - leap.startMs) / Math.max(1, leap.endMs - leap.startMs),
        0,
        1
      );
      const eased = 1 - (1 - t) * (1 - t);
      this.toadSprite.setPosition(
        Phaser.Math.Linear(leap.startX, leap.targetX, eased),
        Phaser.Math.Linear(leap.startY, leap.targetY, eased)
      );
      if (t >= 1) {
        this.activeToadLeap = null;
        const slam = this.add
          .circle(leap.targetX, leap.targetY, 16, leap.isSage ? 0xfacc15 : 0x10b981, 0.35)
          .setStrokeStyle(3, leap.isSage ? 0xfef08a : 0x6ee7b7, 0.95)
          .setDepth(11);
        this.tweens.add({
          targets: slam,
          scale: leap.radius / 16,
          alpha: 0,
          duration: 240,
          onComplete: () => slam.destroy(),
        });
        this.enemies.children.each((obj) => {
          const enemy = obj as EnemyEntity;
          if (!enemy.active) return true;
          const d = Phaser.Math.Distance.Between(leap.targetX, leap.targetY, enemy.x, enemy.y);
          if (d <= leap.radius + enemy.archetype.radius) {
            this.damageEnemy(enemy, leap.damage, leap.isSage ? 0xfacc15 : 0x34d399, true);
          }
          return true;
        });
      }
      return;
    }

    if (this.elapsedMs < this.nextToadLeapMs) return;
    const cooldown = Math.round(Math.max(850, 1850 - (lvl - 1) * 105) * cdMult);
    this.nextToadLeapMs = this.elapsedMs + cooldown;

    const target = this.findNearestEnemy(Math.round(520 * this.getRangeMult()));
    const tx = target ? target.x : this.player.x + Math.round((this.rng() * 2 - 1) * 90);
    const ty = target ? target.y : this.player.y + Math.round((this.rng() * 2 - 1) * 90);

    this.activeToadLeap = {
      startX: this.toadSprite.x,
      startY: this.toadSprite.y,
      targetX: tx,
      targetY: ty,
      startMs: this.elapsedMs,
      endMs: this.elapsedMs + 240,
      radius: isSage ? 135 : 74 + (lvl - 1) * 7,
      damage: Math.round((26 + (lvl - 1) * 9) * (isSage ? 1.25 : 1)),
      isSage,
    };
  }

  private updateSummonSerpent(lvl: number, cdMult: number): void {
    const isSage = lvl >= 10;
    if (!this.serpentSprite) {
      this.serpentSprite = this.add.image(this.player.x - 42, this.player.y, 'summon_serpent').setDepth(10);
    }
    const orbitR = 76 + lvl * 4;
    const angle = -this.elapsedMs * (isSage ? 0.0042 : 0.003);
    const sx = this.player.x + Math.cos(angle) * orbitR;
    const sy = this.player.y + Math.sin(angle) * orbitR;
    this.serpentSprite.setPosition(sx, sy).setRotation(angle + Math.PI / 2);
    this.serpentSprite.setScale(isSage ? 1.25 : 0.95 + lvl * 0.025);
    if (isSage) this.serpentSprite.setTint(0x4ade80);

    if (this.elapsedMs < this.nextSerpentTickMs) return;
    this.nextSerpentTickMs = this.elapsedMs + Math.round(520 * cdMult);

    const strikeR = isSage ? 115 : 68 + lvl * 4;
    const dmg = Math.round(14 + (lvl - 1) * 5);
    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;
      const d = Phaser.Math.Distance.Between(sx, sy, enemy.x, enemy.y);
      if (d <= strikeR + enemy.archetype.radius) {
        enemy.poisonUntil = Math.max(enemy.poisonUntil, this.elapsedMs + (isSage ? 4500 : 3000));
        if (enemy.nextPoisonTickMs <= this.elapsedMs) {
          enemy.nextPoisonTickMs = this.elapsedMs + 550;
        }
        this.damageEnemy(enemy, dmg, 0x4ade80, false);
      }
      return true;
    });
  }

  private triggerAstralPulse(lvl: number): void {
    const radius = 150 + (lvl - 1) * 16;
    const dmg = Math.round(20 + (lvl - 1) * 8);
    const pulse = this.add
      .circle(this.player.x, this.player.y, radius, 0x7c3aed, 0.14)
      .setStrokeStyle(3, 0xe879f9, 0.9)
      .setDepth(11);
    this.tweens.add({
      targets: pulse,
      scale: 0.25,
      alpha: 0,
      duration: 280,
      onComplete: () => pulse.destroy(),
    });

    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active || enemy.isEventPillar) return true;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (d <= radius + enemy.archetype.radius) {
        if (!enemy.archetype.isBoss) {
          const pullAngle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
          enemy.setVelocity(Math.cos(pullAngle) * 240, Math.sin(pullAngle) * 240);
          enemy.knockbackUntil = Math.max(enemy.knockbackUntil, this.elapsedMs + 180);
        }
        this.damageEnemy(enemy, dmg, 0xe879f9, true);
      }
      return true;
    });
  }

  private triggerReaperSeal(lvl: number): void {
    const radius = 175 + (lvl - 1) * 14;
    const executeThreshold = 0.18 + lvl * 0.03;
    const baseDmg = Math.round(28 + (lvl - 1) * 10);

    const wave = this.add
      .circle(this.player.x, this.player.y, 18, 0x0f172a, 0.45)
      .setStrokeStyle(4, 0xf59e0b, 0.95)
      .setDepth(13);
    this.tweens.add({
      targets: wave,
      scale: radius / 18,
      alpha: 0,
      duration: 300,
      onComplete: () => wave.destroy(),
    });

    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (d <= radius + enemy.archetype.radius) {
        const shouldExecute =
          !enemy.archetype.isBoss && !enemy.isEventPillar && enemy.hp / enemy.maxHp <= executeThreshold;
        this.damageEnemy(enemy, shouldExecute ? enemy.hp + 10 : baseDmg, 0xf59e0b, true, false);
      }
      return true;
    });
  }

  private updateShadowClones(lvl: number, cdMult: number): void {
    const desiredCount = lvl >= 10 ? 4 : lvl >= 7 ? 3 : lvl >= 4 ? 2 : 1;
    const cloneKey = resolveTextureKey(this, 'art_shinobi', 'player_shinobi');
    while (this.cloneSprites.length < desiredCount) {
      const clone = this.add
        .image(this.player.x, this.player.y, cloneKey)
        .setAlpha(0.62)
        .setTint(0x93c5fd)
        .setScale(cloneKey === 'art_shinobi' ? 0.42 : 0.84)
        .setDepth(9);
      if (cloneKey === 'art_shinobi') clone.setOrigin(24 / 48, 44 / 48);
      this.cloneSprites.push(clone);
    }

    const orbitRadius = 56;
    const baseAngle = this.elapsedMs * 0.0024;
    for (let i = 0; i < this.cloneSprites.length; i++) {
      const angle = baseAngle + (i * Math.PI * 2) / this.cloneSprites.length;
      const cx = this.player.x + Math.cos(angle) * orbitRadius;
      const cy = this.player.y + Math.sin(angle) * orbitRadius;
      this.cloneSprites[i].setPosition(cx, cy);
      this.cloneSprites[i].setFlipX(this.player.flipX);
    }

    if (this.elapsedMs < this.nextCloneFireMs) return;
    const cooldown = Math.round(Math.max(550, 1350 - (lvl - 1) * 85) * cdMult);
    this.nextCloneFireMs = this.elapsedMs + cooldown;

    const target = this.findNearestEnemy(Math.round(620 * this.getRangeMult()));
    const damage = Math.round(12 + (lvl - 1) * 4.5);
    const pierce = lvl >= 6 ? 2 : 1;

    for (const clone of this.cloneSprites) {
      const angle = target
        ? Phaser.Math.Angle.Between(clone.x, clone.y, target.x, target.y)
        : Math.atan2(this.lastMoveDir.y, this.lastMoveDir.x);
      const useShuriken = this.textures.exists('art_shuriken');
      const cloneProjKey = useShuriken
        ? 'art_shuriken'
        : resolveTextureKey(this, 'art_kunai', 'proj_kunai');
      const proj = this.projectiles.create(clone.x, clone.y, cloneProjKey) as ProjectileEntity;
      if (useShuriken) {
        proj.setScale(0.5);
        proj.setCircle(24, 8, 8);
        playAnimSafe(proj, 'art_shuriken_spin');
      } else if (cloneProjKey === 'art_kunai') {
        proj.setScale(0.5);
        proj.setCircle(28, 4, -12);
        proj.setRotation(angle);
      } else {
        proj.setRotation(angle);
      }
      proj.setDepth(12);
      proj.setTint(0x93c5fd);
      proj.kind = 'kunai';
      proj.damage = damage;
      proj.pierceLeft = pierce;
      proj.explosionRadius = 0;
      proj.knockback = 0;
      proj.slowMs = 0;
      proj.expiresAt = this.elapsedMs + Math.round(1250 * this.getRangeMult());
      proj.hitIds = new Set();
      proj.setVelocity(Math.cos(angle) * 540, Math.sin(angle) * 540);
    }
  }

  private findNearestEnemy(maxRange = 750): EnemyEntity | null {
    let closest: EnemyEntity | null = null;
    let bestDist = maxRange;

    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (d < bestDist) {
        bestDist = d;
        closest = enemy;
      }
      return true;
    });
    return closest;
  }

  private fireKunai(lvl: number): void {
    const target = this.findNearestEnemy(Math.round(680 * this.getRangeMult()));
    const baseAngle = target
      ? Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y)
      : Math.atan2(this.lastMoveDir.y, this.lastMoveDir.x);

    const count = lvl >= 9 ? 6 : lvl >= 6 ? 5 : lvl >= 4 ? 3 : lvl >= 2 ? 2 : 1;
    const windPierce = this.stats.elements.includes('vento') ? 1 : 0;
    const pierce = (lvl >= 8 ? 4 : lvl >= 5 ? 3 : lvl >= 3 ? 2 : 1) + windPierce;
    const damage = Math.round(9 + (lvl - 1) * 3.8);
    const spread = 0.14;

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spread;
      const angle = baseAngle + offset;
      const kunaiKey = resolveTextureKey(this, 'art_kunai', 'proj_kunai');
      const proj = this.projectiles.create(
        this.player.x,
        this.player.y,
        kunaiKey
      ) as ProjectileEntity;
      if (kunaiKey === 'art_kunai') {
        proj.setScale(0.5);
        proj.setCircle(28, 4, -12);
      }
      proj.setDepth(12);
      proj.setRotation(angle);
      proj.kind = 'kunai';
      proj.damage = damage;
      proj.pierceLeft = pierce;
      proj.explosionRadius = 0;
      proj.knockback = 0;
      proj.slowMs = 0;
      proj.expiresAt = this.elapsedMs + Math.round(1350 * this.getRangeMult());
      proj.hitIds = new Set();
      proj.setVelocity(Math.cos(angle) * 470, Math.sin(angle) * 470);
    }
  }

  private triggerTaijutsuKick(lvl: number): void {
    const radius = 84 + (lvl - 1) * 16;
    const damage = Math.round(18 + (lvl - 1) * 9.5);
    const knockback = 250 + (lvl - 1) * 45;

    spawnArtVfx(this, 'art_vfx_slash', 'art_vfx_slash_play', this.player.x, this.player.y, {
      scale: Math.max(1.2, radius / 48),
      depth: 12,
    });
    const ring = this.add
      .circle(this.player.x, this.player.y, 18, 0x22c55e, 0.24)
      .setStrokeStyle(4, 0x4ade80, 0.95)
      .setDepth(11);
    this.tweens.add({
      targets: ring,
      scale: radius / 18,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (dist <= radius + enemy.archetype.radius) {
        const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, enemy.y);
        const resist = enemy.archetype.isBoss ? 0.25 : 1;
        enemy.setVelocity(
          Math.cos(angle) * knockback * resist,
          Math.sin(angle) * knockback * resist
        );
        enemy.knockbackUntil = this.elapsedMs + 190;
        this.damageEnemy(enemy, damage, 0x4ade80, true);
      }
      return true;
    });
  }

  private fireFireball(lvl: number): void {
    const target = this.findNearestEnemy(Math.round(760 * this.getRangeMult()));
    if (!target) return;

    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
    const fbKey = resolveTextureKey(this, 'art_vfx_fireball', 'proj_fireball');
    const proj = this.projectiles.create(
      this.player.x,
      this.player.y,
      fbKey
    ) as ProjectileEntity;
    if (fbKey === 'art_vfx_fireball') {
      proj.setRotation(angle);
      proj.setCircle(24, 56, 16);
      proj.setScale((1 + (lvl - 1) * 0.08) / 2);
      playAnimSafe(proj, 'art_vfx_fireball_play');
    } else {
      proj.setScale(1 + (lvl - 1) * 0.08);
    }
    proj.setDepth(12);
    proj.kind = 'fireball';
    proj.damage = Math.round(32 + (lvl - 1) * 12);
    proj.pierceLeft = 1;
    proj.explosionRadius = 78 + (lvl - 1) * 12;
    proj.knockback = 0;
    proj.slowMs = 0;
    proj.expiresAt = this.elapsedMs + Math.round(1900 * this.getRangeMult());
    proj.hitIds = new Set();
    proj.setVelocity(Math.cos(angle) * 390, Math.sin(angle) * 390);
  }

  private fireWaterWave(lvl: number): void {
    const target = this.findNearestEnemy(Math.round(680 * this.getRangeMult()));
    const baseAngle = target
      ? Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y)
      : Math.atan2(this.lastMoveDir.y, this.lastMoveDir.x);

    const count = lvl >= 7 ? 3 : lvl >= 4 ? 2 : 1;
    const damage = Math.round(24 + (lvl - 1) * 9);
    const pierce = 4 + Math.floor(lvl / 2);

    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (i - (count - 1) / 2) * 0.28;
      const wwKey = resolveTextureKey(this, 'art_vfx_water_wave', 'proj_water_wave');
      const proj = this.projectiles.create(
        this.player.x,
        this.player.y,
        wwKey
      ) as ProjectileEntity;
      if (wwKey === 'art_vfx_water_wave') {
        proj.setCircle(28, 52, 12);
        proj.setScale((1 + (lvl - 1) * 0.06) / 2);
        playAnimSafe(proj, 'art_vfx_water_wave_play');
      } else {
        proj.setScale(1 + (lvl - 1) * 0.06);
      }
      proj.setDepth(12);
      proj.setRotation(angle);
      proj.kind = 'water_wave';
      proj.damage = damage;
      proj.pierceLeft = pierce;
      proj.explosionRadius = 0;
      proj.knockback = 180 + lvl * 18;
      proj.slowMs = 1500;
      proj.expiresAt = this.elapsedMs + Math.round(1650 * this.getRangeMult());
      proj.hitIds = new Set();
      proj.setVelocity(Math.cos(angle) * 360, Math.sin(angle) * 360);
    }
  }

  private triggerEarthSpikes(lvl: number): void {
    const maxRange = Math.round(480 * this.getRangeMult());
    const candidates: EnemyEntity[] = [];
    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (d <= maxRange) candidates.push(enemy);
      return true;
    });
    if (candidates.length === 0) return;

    const eruptions = lvl >= 8 ? 4 : lvl >= 5 ? 3 : lvl >= 2 ? 2 : 1;
    const radius = 56 + (lvl - 1) * 7;
    const damage = Math.round(30 + (lvl - 1) * 11);

    for (let e = 0; e < eruptions && candidates.length > 0; e++) {
      const idx = Math.floor(Math.random() * candidates.length);
      const target = candidates.splice(idx, 1)[0];
      const ex = target.x;
      const ey = target.y;

      spawnArtVfx(this, 'art_vfx_earth_spikes', 'art_vfx_earth_spikes_play', ex, ey, {
        scale: Math.max(1.1, radius / 45),
        depth: 12,
      });
      const spike = this.add
        .circle(ex, ey, 14, 0xd97706, 0.42)
        .setStrokeStyle(3.5, 0xfde68a, 0.95)
        .setDepth(11);
      this.tweens.add({
        targets: spike,
        scale: radius / 14,
        alpha: 0,
        duration: 280,
        ease: 'Cubic.easeOut',
        onComplete: () => spike.destroy(),
      });

      this.enemies.children.each((obj) => {
        const enemy = obj as EnemyEntity;
        if (!enemy.active) return true;
        const dist = Phaser.Math.Distance.Between(ex, ey, enemy.x, enemy.y);
        if (dist <= radius + enemy.archetype.radius) {
          if (!enemy.archetype.isBoss) {
            enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + 550);
          }
          this.damageEnemy(enemy, damage, 0xf59e0b, true);
        }
        return true;
      });
    }
  }

  private fireWindBlade(lvl: number): void {
    const target = this.findNearestEnemy(Math.round(780 * this.getRangeMult()));
    const baseAngle = target
      ? Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y)
      : Math.atan2(this.lastMoveDir.y, this.lastMoveDir.x);

    const count = lvl >= 8 ? 4 : lvl >= 5 ? 3 : lvl >= 2 ? 2 : 1;
    const damage = Math.round(20 + (lvl - 1) * 8);
    const pierce = 4 + Math.floor(lvl * 0.7);

    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (i - (count - 1) / 2) * 0.16;
      const wbKey = resolveTextureKey(this, 'art_vfx_wind', 'proj_wind_blade');
      const proj = this.projectiles.create(
        this.player.x,
        this.player.y,
        wbKey
      ) as ProjectileEntity;
      if (wbKey === 'art_vfx_wind') {
        proj.setScale(0.5);
        proj.setCircle(24, 56, 16);
        playAnimSafe(proj, 'art_vfx_wind_play');
      }
      proj.setDepth(12);
      proj.setRotation(angle);
      proj.kind = 'wind_blade';
      proj.damage = damage;
      proj.pierceLeft = pierce;
      proj.explosionRadius = 0;
      proj.knockback = 0;
      proj.slowMs = 0;
      proj.expiresAt = this.elapsedMs + Math.round(1500 * this.getRangeMult());
      proj.hitIds = new Set();
      proj.setVelocity(Math.cos(angle) * 660, Math.sin(angle) * 660);
    }
  }

  private triggerChainLightning(lvl: number): void {
    const rangeMult = this.getRangeMult();
    const first = this.findNearestEnemy(Math.round(520 * rangeMult));
    if (!first) return;

    const jumps = 2 + lvl;
    const damage = Math.round(22 + (lvl - 1) * 9);
    const visited = new Set<number>();
    const points: { x: number; y: number }[] = [{ x: this.player.x, y: this.player.y }];

    let current: EnemyEntity | null = first;
    for (let j = 0; j < jumps && current; j++) {
      visited.add(current.getData('uid') as number);
      points.push({ x: current.x, y: current.y });
      this.damageEnemy(current, damage, 0x38bdf8, true);

      // Find next unvisited enemy near current
      let nextTarget: EnemyEntity | null = null;
      let bestDist = Math.round(230 * rangeMult);
      const cx = current.x;
      const cy = current.y;
      this.enemies.children.each((obj) => {
        const candidate = obj as EnemyEntity;
        if (!candidate.active) return true;
        const uid = candidate.getData('uid') as number;
        if (visited.has(uid)) return true;
        const d = Phaser.Math.Distance.Between(cx, cy, candidate.x, candidate.y);
        if (d < bestDist) {
          bestDist = d;
          nextTarget = candidate;
        }
        return true;
      });
      current = nextTarget;
    }

    const bolt = this.add.graphics().setDepth(16);
    bolt.lineStyle(3, 0x38bdf8, 1);
    bolt.beginPath();
    bolt.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const midX = (prev.x + curr.x) / 2 + Phaser.Math.Between(-12, 12);
      const midY = (prev.y + curr.y) / 2 + Phaser.Math.Between(-12, 12);
      bolt.lineTo(midX, midY);
      bolt.lineTo(curr.x, curr.y);
    }
    bolt.strokePath();

    this.tweens.add({
      targets: bolt,
      alpha: 0,
      duration: 200,
      onComplete: () => bolt.destroy(),
    });
  }

  private updateProjectiles(): void {
    this.projectiles.children.each((obj) => {
      const proj = obj as ProjectileEntity;
      if (!proj.active) return true;
      if (this.elapsedMs >= proj.expiresAt) {
        proj.destroy();
      }
      return true;
    });
  }

  private handleProjectileHit(
    projObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody
  ): void {
    if (this.phase !== 'playing') return;
    const proj = projObj as ProjectileEntity;
    const enemy = enemyObj as EnemyEntity;
    if (!proj.active || !enemy.active) return;

    const uid = enemy.getData('uid') as number;
    if (proj.hitIds.has(uid)) return;
    proj.hitIds.add(uid);

    if (proj.kind === 'fireball' || proj.kind === 'scorch_orb') {
      const burnOnHit: OnHitPassiveKind[] = this.stats.elements.includes('fogo') ? ['burn'] : [];
      const prev = this.activeSkillOnHitPassives;
      this.activeSkillOnHitPassives = burnOnHit;
      try {
        if (proj.kind === 'scorch_orb') {
          this.spawnFusionBlast(proj.x, proj.y, proj.explosionRadius, 0xf97316, 0xfef08a);
          this.hitEnemiesInRadius(proj.x, proj.y, proj.explosionRadius, proj.damage, 0xfb923c);
        } else {
          this.detonateFireball(proj.x, proj.y, proj.explosionRadius, proj.damage);
        }
      } finally {
        this.activeSkillOnHitPassives = prev;
      }
      proj.destroy();
      return;
    }

    if (proj.freezeMs && proj.freezeMs > 0 && !enemy.archetype.isBoss && !enemy.isEventPillar) {
      enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + proj.freezeMs);
    }

    if (proj.slowMs > 0) {
      enemy.slowUntil = Math.max(enemy.slowUntil, this.elapsedMs + proj.slowMs);
    }
    if (proj.knockback > 0) {
      const resist = enemy.archetype.isBoss ? 0.25 : 1;
      const angle = Math.atan2(proj.body!.velocity.y, proj.body!.velocity.x);
      enemy.setVelocity(
        Math.cos(angle) * proj.knockback * resist,
        Math.sin(angle) * proj.knockback * resist
      );
      enemy.knockbackUntil = Math.max(enemy.knockbackUntil, this.elapsedMs + 160);
    }

    const hitColor =
      proj.kind === 'water_wave'
        ? 0x38bdf8
        : proj.kind === 'wind_blade'
          ? 0x2dd4bf
          : proj.kind === 'ice_shard'
            ? 0xbae6fd
            : proj.kind === 'plasma_bolt'
              ? 0xe879f9
              : 0xf8fafc;
    const projPassives: OnHitPassiveKind[] =
      proj.kind === 'ice_shard'
        ? ['ice_chill']
        : proj.kind === 'plasma_bolt'
          ? ([
              this.stats.elements.includes('fogo') ? 'burn' : null,
              this.stats.elements.includes('raio') ? 'electrified' : null,
            ].filter(Boolean) as OnHitPassiveKind[])
          : [];
    const prevPassives = this.activeSkillOnHitPassives;
    if (projPassives.length > 0) this.activeSkillOnHitPassives = projPassives;
    try {
      this.damageEnemy(enemy, proj.damage, hitColor, true, true, !proj.fromUltimate);
    } finally {
      this.activeSkillOnHitPassives = prevPassives;
    }
    proj.pierceLeft -= 1;
    if (proj.pierceLeft <= 0) {
      proj.destroy();
    }
  }

  private detonateFireball(x: number, y: number, radius: number, damage: number): void {
    spawnArtVfx(this, 'art_vfx_explosion', 'art_vfx_explosion_play', x, y, {
      scale: Math.max(1.2, radius / 42),
      depth: 16,
    });
    const blast = this.add
      .circle(x, y, 14, 0xf97316, 0.45)
      .setStrokeStyle(3, 0xfef08a, 0.95)
      .setDepth(15);
    this.tweens.add({
      targets: blast,
      scale: radius / 14,
      alpha: 0,
      duration: 240,
      onComplete: () => blast.destroy(),
    });

    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;
      const dist = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);
      if (dist <= radius + enemy.archetype.radius) {
        this.damageEnemy(enemy, damage, 0xfb923c, true);
      }
      return true;
    });
  }

  private damageEnemy(
    enemy: EnemyEntity,
    amount: number,
    color: number,
    showNumber: boolean,
    triggerElementals = true,
    grantUltimateCharge = !this.isFiringUltimate
  ): void {
    if (!enemy.active) return;

    let finalAmount = Math.max(1, Math.round(amount * this.stats.damageMultiplier));
    let finalColor = color;
    if (triggerElementals && this.stats.critChance > 0 && this.rng() < this.stats.critChance) {
      finalAmount = Math.round(finalAmount * 2);
      finalColor = 0xfef08a;
    }

    const baseDef = enemy.defense ?? enemy.archetype.defense ?? 0;
    const effectiveDef =
      enemy.bossArmorBuffUntilMs && this.elapsedMs < enemy.bossArmorBuffUntilMs
        ? Math.min(0.75, baseDef + 0.15)
        : baseDef;
    if (effectiveDef > 0) {
      finalAmount = applyEnemyDefense(finalAmount, effectiveDef);
    }

    enemy.hp -= finalAmount;
    if (enemy.paleMoonUntilMs && this.elapsedMs < enemy.paleMoonUntilMs) {
      enemy.paleMoonAccumDmg = (enemy.paleMoonAccumDmg ?? 0) + amount;
    }
    if (grantUltimateCharge && !this.isFiringUltimate) {
      addUltimateChargeFromDamage(this.stats, finalAmount);
    }
    enemy.setTintFill(0xffffff);
    enemy.hitFlashUntil = this.elapsedMs + 85;

    if (triggerElementals && !enemy.isEventPillar && this.activeSkillOnHitPassives.length > 0) {
      const passiveRes = applyOnHitPassiveEffects(
        this.activeSkillOnHitPassives,
        enemy.status,
        this.elapsedMs,
        {
          isBoss: enemy.archetype.isBoss,
          isElite: enemy.archetype.id === 'samurai',
        },
        this.rng
      );
      if (passiveRes.shouldChainLightning) {
        const originUid = (enemy.getData('uid') as number) || 0;
        const candidates: Array<{ id: number; x: number; y: number; entity: EnemyEntity }> = [];
        this.enemies.children.each((obj) => {
          const other = obj as EnemyEntity;
          if (!other.active || other.isEventPillar) return true;
          candidates.push({
            id: (other.getData('uid') as number) || 0,
            x: other.x,
            y: other.y,
            entity: other,
          });
          return true;
        });
        const targets = selectElectrifyChainTargets(enemy.x, enemy.y, originUid, candidates);
        const arcDmg = Math.max(3, Math.round(amount * ELECTRIFY_CHAIN_DAMAGE_RATIO));
        for (const t of targets) {
          const arc = this.add.graphics().setDepth(17);
          arc.lineStyle(2, 0x38bdf8, 0.9);
          arc.beginPath();
          arc.moveTo(enemy.x, enemy.y);
          arc.lineTo(t.entity.x, t.entity.y);
          arc.strokePath();
          this.tweens.add({
            targets: arc,
            alpha: 0,
            duration: 160,
            onComplete: () => arc.destroy(),
          });
          this.damageEnemy(t.entity, arcDmg, 0x38bdf8, true, false);
        }
      }
    }

    if (showNumber) {
      this.spawnDamageNumber(enemy.x, enemy.y - 12, finalAmount, finalColor);
    }

    if (enemy.hp <= 0) {
      const ex = enemy.x;
      const ey = enemy.y;
      const arch = enemy.archetype;
      const wasPillar = enemy.isEventPillar === true;
      const wasRogue = enemy.isEventRogue === true;
      enemy.destroy();

      this.stats.kills += 1;
      if (grantUltimateCharge && !this.isFiringUltimate && !wasPillar) {
        addUltimateChargeFromKill(this.stats, arch);
      }
      this.spawnXpOrb(ex, ey, arch.xpValue, arch.isBoss || arch.xpValue >= 24);

      if (arch.isBoss || this.rng() < 0.035) {
        this.spawnHealPickup(ex + 12, ey);
      }

      // Dynamic Event progress tracking
      if (this.activeEvent) {
        if (this.activeEvent.id === 'evt_kill_circle' && !wasPillar) {
          const d = Phaser.Math.Distance.Between(
            ex,
            ey,
            this.activeEvent.centerX,
            this.activeEvent.centerY
          );
          if (d <= this.activeEvent.radius) {
            this.activeEvent.progress += 1;
            if (this.activeEvent.progress >= this.activeEvent.target) {
              this.completeActiveEvent(ex, ey);
            }
          }
        } else if (this.activeEvent.id === 'evt_seal_pillars' && wasPillar) {
          this.activeEvent.progress += 1;
          if (this.activeEvent.progress >= this.activeEvent.target) {
            this.completeActiveEvent(ex, ey);
          }
        } else if (this.activeEvent.id === 'evt_rogue_cloak' && wasRogue) {
          this.activeEvent.progress += 1;
          this.completeActiveEvent(ex, ey);
        }
      }
    }
  }

  private spawnDamageNumber(x: number, y: number, amount: number, color: number): void {
    const hex = '#' + color.toString(16).padStart(6, '0');
    const txt = this.add
      .text(x + Phaser.Math.Between(-8, 8), y, `${amount}`, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: hex,
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(24);
    this.tweens.add({
      targets: txt,
      y: y - 24,
      alpha: 0,
      duration: 420,
      onComplete: () => txt.destroy(),
    });
  }

  private spawnXpOrb(x: number, y: number, value: number, large: boolean): void {
    const xpKey = resolveTextureKey(this, PICKUP_ART_MAP.xp.art, large ? 'xp_large' : 'xp_small');
    const orb = this.pickups.create(x, y, xpKey) as PickupEntity;
    if (xpKey === PICKUP_ART_MAP.xp.art) {
      orb.setScale(large ? 0.44 : 0.31);
    }
    orb.setDepth(6);
    orb.kind = 'xp';
    orb.value = value;
  }

  private spawnHealPickup(x: number, y: number): void {
    const healKey = resolveTextureKey(this, PICKUP_ART_MAP.heal.art, 'pickup_onigiri');
    const item = this.pickups.create(x, y, healKey) as PickupEntity;
    if (healKey === PICKUP_ART_MAP.heal.art) {
      item.setScale(0.425);
    }
    item.setDepth(6);
    item.kind = 'heal';
    item.value = 25;
  }

  private updatePickups(dt: number): void {
    const pullSpeed = 420;
    this.pickups.children.each((obj) => {
      const item = obj as PickupEntity;
      if (!item.active) return true;
      const dist = Phaser.Math.Distance.Between(item.x, item.y, this.player.x, this.player.y);
      if (dist <= this.stats.pickupRadius) {
        const angle = Phaser.Math.Angle.Between(item.x, item.y, this.player.x, this.player.y);
        item.x += Math.cos(angle) * pullSpeed * (dt / 1000);
        item.y += Math.sin(angle) * pullSpeed * (dt / 1000);
      }
      return true;
    });
  }

  private handlePickup(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    pickupObj: Phaser.Types.Physics.Arcade.GameObjectWithBody
  ): void {
    if (this.phase !== 'playing') return;
    const item = pickupObj as PickupEntity;
    if (!item.active) return;

    if (item.kind === 'heal') {
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + item.value);
      this.spawnDamageNumber(this.player.x, this.player.y - 20, item.value, 0x4ade80);
      item.destroy();
      return;
    }

    if (item.kind === 'sealed_scroll') {
      item.destroy();
      this.pendingSpecialScrolls += 1;
      this.openNextProgressionModal();
      return;
    }

    const prevRank = this.stats.rank;
    const levelsGained = addXp(this.stats, item.value);
    item.destroy();

    if (this.stats.rank !== prevRank) {
      const rankInfo = RANK_BY_ID[this.stats.rank];
      if (this.stats.rank === 'anbu') this.pendingGuaranteedAnbu = true;
      this.showBanner(`PATENTE PROMOVIDA: ${rankInfo.label.toUpperCase()}!`, rankInfo.color);
    }

    if (levelsGained > 0) {
      this.pendingLevelUps += levelsGained;
      this.openNextProgressionModal();
    }
  }

  private handlePlayerHit(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody
  ): void {
    const enemy = enemyObj as EnemyEntity;
    if (!enemy.active || enemy.isEventPillar) return;
    const rawDamage = enemy.scaledDamage || enemy.archetype.damage;
    if (rawDamage <= 0) return;
    this.damagePlayerAmount(rawDamage);
  }

  private damagePlayerAmount(rawDamage: number, slowMs = 0): void {
    if (this.phase !== 'playing') return;
    if (this.debugGodMode) return;
    if (this.elapsedMs < this.invulnUntilMs) return;
    if (rawDamage <= 0) return;

    this.invulnUntilMs = this.elapsedMs + PLAYER_BASE.invulnAfterHitMs;
    if (slowMs > 0) {
      this.playerSlowUntilMs = Math.max(this.playerSlowUntilMs, this.elapsedMs + slowMs);
    }

    // Defesa temporária ativada por passivas de Terra (Pele de Rocha) e Taijutsu (Corpo Férreo)
    const dmgMult = this.playerStatus.getIncomingDamageMultiplier(this.elapsedMs);
    let incoming = Math.max(1, Math.round(rawDamage * dmgMult));
    if (this.stats.shield > 0) {
      const absorbed = Math.min(this.stats.shield, incoming);
      this.stats.shield -= absorbed;
      incoming -= absorbed;
    }

    if (incoming > 0) {
      this.runConditions.noDamageStreakSec = 0;
      const interruptRes = this.castController.interrupt(
        slowMs > 0 ? 'control' : 'damage',
        this.elapsedMs
      );
      if (interruptRes.interrupted) {
        this.showCastInterruptedNotice();
      }
    }

    this.stats.hp = Math.max(0, this.stats.hp - incoming);
    this.cameras.main.shake(110, 0.006);
    this.spawnDamageNumber(
      this.player.x,
      this.player.y - 22,
      incoming > 0 ? incoming : 0,
      incoming > 0 ? 0xef4444 : 0xd97706
    );

    if (this.stats.hp > 0 && this.stats.hp <= this.stats.maxHp * 0.25) {
      this.runConditions.survivedLowHp = true;
      if (!this.lowHpToastShown) {
        this.lowHpToastShown = true;
        this.showBanner('Algo despertou em seu olhar...', '#e11d48');
      }
    }

    if (this.stats.hp <= 0) {
      this.triggerGameOver();
    }
  }

  private openNextProgressionModal(): void {
    if (
      this.phase !== 'playing' &&
      this.phase !== 'levelup' &&
      this.phase !== 'element_choice' &&
      this.phase !== 'special_card'
    ) {
      return;
    }

    while (getPendingElementChoices(this.stats) > 0) {
      const discovered = discoverNextElement(this.skills, this.stats, this.rng);
      if (!discovered) break;
      this.refreshHud();
      this.showBanner(
        `AFINIDADE DESCOBERTA: ${discovered.name.toUpperCase()} (${discovered.passiveName})!`,
        discovered.hex
      );
    }

    if (this.pendingSpecialScrolls > 0) {
      this.pendingSpecialScrolls -= 1;
      const specials = rollSpecialCardOptions(
        this.skills,
        this.stats,
        this.runConditions,
        3,
        this.rng
      );
      if (specials.length > 0) {
        this.phase = 'special_card';
        this.physics.world.pause();
        this.player.setVelocity(0, 0);
        this.currentSpecialOptions = specials;
        this.refreshHud();
        this.showSpecialCardOverlay(specials);
        return;
      }
    }

    if (this.pendingLevelUps <= 0) {
      this.phase = 'playing';
      this.physics.world.resume();
      this.refreshHud();
      return;
    }

    this.pendingLevelUps -= 1;
    const guaranteeAnbu = this.pendingGuaranteedAnbu;
    const guaranteeDual = this.pendingGuaranteedDual;
    const guaranteeTriple = this.pendingGuaranteedTriple;
    this.pendingGuaranteedAnbu = false;
    this.pendingGuaranteedDual = false;
    this.pendingGuaranteedTriple = false;
    const options = rollUpgradeOptions(this.skills, this.stats, 3, this.rng, {
      guaranteeAnbuTier: guaranteeAnbu,
      guaranteeDualFusion: guaranteeDual,
      guaranteeTripleFusion: guaranteeTriple,
    });
    if (options.length === 0) {
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 20);
      this.openNextProgressionModal();
      return;
    }

    this.phase = 'levelup';
    this.physics.world.pause();
    this.player.setVelocity(0, 0);
    this.currentUpgradeOptions = options;
    this.refreshHud();
    this.showLevelUpOverlay(options);
  }

  private selectSpecialCard(option: UpgradeOption): void {
    applyUpgrade(this.skills, this.stats, option.id);
    this.currentSpecialOptions = [];
    this.clearOverlay();
    if (option.id === 'summon_toad' && this.skills.summon_toad === 10) {
      this.showBanner('MODO SÁBIO DOS SAPOS ATIVADO!', '#facc15');
    } else if (option.id === 'summon_serpent' && this.skills.summon_serpent === 10) {
      this.showBanner('MODO SÁBIO DAS SERPENTES ATIVADO!', '#4ade80');
    }
    this.openNextProgressionModal();
  }

  private refuseSpecialCard(): void {
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 30);
    this.currentSpecialOptions = [];
    this.clearOverlay();
    this.showBanner('PERGAMINHO RECUSADO (+30 HP)', '#94a3b8');
    this.openNextProgressionModal();
  }

  private selectElement(el: ElementDefinition): void {
    chooseElement(this.skills, this.stats, el.id);
    this.currentElementOptions = [];
    this.clearOverlay();

    this.showBanner(`ELEMENTO ${el.name.toUpperCase()} — ${el.passiveName.toUpperCase()}!`, el.hex);
    this.openNextProgressionModal();
  }

  private selectUpgrade(option: UpgradeOption): void {
    applyUpgrade(this.skills, this.stats, option.id);
    this.currentUpgradeOptions = [];
    this.clearOverlay();
    this.openNextProgressionModal();
  }

  private triggerGameOver(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'gameover';
    this.physics.world.pause();
    this.player.setVelocity(0, 0);
    if (!this.debugEnabled) {
      this.saveData = recordRunResult({
        timeSec: this.elapsedMs / 1000,
        kills: this.stats.kills,
        level: this.stats.level,
      });
    }
    this.refreshHud();
    this.showGameOverOverlay();
  }

  private showBanner(text: string, color: string): void {
    this.activeBanners = this.activeBanners.filter((b) => b.active);
    if (this.activeBanners.length >= 3) {
      const oldest = this.activeBanners.shift();
      if (oldest && oldest.active) {
        this.tweens.killTweensOf(oldest);
        oldest.destroy();
      }
    }

    const skillsBottom = this.skillsHudText
      ? Math.ceil(this.skillsHudText.getBounds().bottom)
      : 76;
    const eventBottom =
      this.activeEvent && this.eventHudText && this.eventHudText.visible
        ? Math.ceil(this.eventHudText.getBounds().bottom)
        : 0;
    const baseY = Math.max(92, skillsBottom + 12, eventBottom + 10);

    let stackY = baseY;
    for (const b of this.activeBanners) {
      b.setY(stackY);
      stackY += Math.ceil(b.height) + 6;
    }

    const startY = stackY;
    const banner = this.add
      .text(this.scale.width / 2, startY, text, {
        fontSize: this.scale.width < 460 ? '13px' : '18px',
        fontStyle: 'bold',
        color,
        stroke: '#000000',
        strokeThickness: 4,
        align: 'center',
        wordWrap: { width: Math.max(200, this.scale.width - 28), useAdvancedWrap: true },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(150);
    this.activeBanners.push(banner);

    this.tweens.add({
      targets: banner,
      alpha: 0,
      delay: 1400,
      duration: 500,
      onComplete: () => {
        this.activeBanners = this.activeBanners.filter((b) => b !== banner);
        banner.destroy();
      },
    });
  }

  private refreshHud(): void {
    const w = this.scale.width;
    const xpRatio = Phaser.Math.Clamp(this.stats.xp / this.stats.xpToNext, 0, 1);
    this.xpBarFill.width = w * xpRatio;

    const hpRatio = Phaser.Math.Clamp(this.stats.hp / this.stats.maxHp, 0, 1);
    this.hpBarFill.width = this.hpBarMaxW * hpRatio;
    const shieldStr = this.stats.shield > 0 ? ` (+${Math.ceil(this.stats.shield)})` : '';
    this.hpText.setText(`${Math.ceil(this.stats.hp)}/${this.stats.maxHp}${shieldStr}`);

    const rankInfo = RANK_BY_ID[this.stats.rank];
    this.levelText.setColor(rankInfo.color);
    this.levelText.setText(`${rankInfo.label.toUpperCase()} • LVL ${this.stats.level}`);
    const diff = computeDifficultyState(this.elapsedMs / 1000, this.stats.level);
    this.timerText.setText(formatTime(this.elapsedMs / 1000));
    this.difficultyText.setText(`DIF ${diff.tier} • ${diff.tierLabel}`);
    this.killsText.setText(`KILLS: ${this.stats.kills}`);

    let activeBoss: EnemyEntity | null = null;
    this.enemies.children.each((obj) => {
      const e = obj as EnemyEntity;
      if (e.active && e.archetype.isBoss && !e.isEventPillar) {
        const eUid = (e.getData('uid') as number | undefined) ?? 0;
        const activeUid = activeBoss ? ((activeBoss.getData('uid') as number | undefined) ?? 0) : -1;
        if (!activeBoss || eUid > activeUid) activeBoss = e;
      }
      return true;
    });
    if (activeBoss) {
      const boss = activeBoss as EnemyEntity;
      const bossRatio = Phaser.Math.Clamp(boss.hp / Math.max(1, boss.maxHp), 0, 1);
      const effectiveDef =
        boss.bossArmorBuffUntilMs && this.elapsedMs < boss.bossArmorBuffUntilMs
          ? Math.min(0.75, boss.defense + 0.15)
          : boss.defense;
      const bossName = (boss.archetype.displayName ?? 'CHEFE').toUpperCase();
      this.bossBarBg.setVisible(true);
      this.bossBarFill.setVisible(true);
      this.bossBarFill.width = this.bossBarMaxW * bossRatio;
      this.bossBarText
        .setText(
          `${bossName}  ${Math.ceil(boss.hp)}/${boss.maxHp}  •  DEF ${Math.round(effectiveDef * 100)}%`
        )
        .setVisible(true);
    } else {
      this.bossBarBg.setVisible(false);
      this.bossBarFill.setVisible(false);
      this.bossBarText.setVisible(false);
    }

    const usedSlots = countActiveJutsus(this.skills);
    const maxSlots = getMaxJutsuSlots(this.stats.rank);
    const activeLines: string[] = [`Jutsus ${usedSlots}/${maxSlots}`, `Kunai Nv.${this.skills.kunai}`];
    if (this.stats.elements.length > 0) {
      const elNames = this.stats.elements.map((e) => ELEMENT_BY_ID[e].name).join('+');
      activeLines.push(`Elem: ${elNames}`);
    }
    if (this.skills.taijutsu_kick > 0) activeLines.push(`Taijutsu Nv.${this.skills.taijutsu_kick}`);
    if (this.skills.genjutsu_aura > 0) activeLines.push(`Genjutsu Nv.${this.skills.genjutsu_aura}`);
    if (this.skills.ninjutsu_clone > 0) activeLines.push(`Clone Nv.${this.skills.ninjutsu_clone}`);
    if (this.skills.passive_quick_seals > 0) {
      activeLines.push(`Selos -${Math.round(this.stats.castTimeReduction * 100)}%`);
    }
    const activeBuffs = this.playerStatus.getAllActive(this.elapsedMs);
    if (activeBuffs.length > 0) {
      const buffLabel = activeBuffs
        .map((b) => `${STATUS_EFFECT_SPECS[b.id].label.split(' ')[0]} x${b.stacks}`)
        .join(' • ');
      activeLines.push(`Buffs: ${buffLabel}`);
    }
    if (this.skills.ninjutsu_fireball > 0) activeLines.push(`Fogo Nv.${this.skills.ninjutsu_fireball}`);
    if (this.skills.ninjutsu_water_wave > 0) activeLines.push(`Água Nv.${this.skills.ninjutsu_water_wave}`);
    if (this.skills.ninjutsu_earth_spikes > 0) activeLines.push(`Terra Nv.${this.skills.ninjutsu_earth_spikes}`);
    if (this.skills.ninjutsu_lightning > 0) activeLines.push(`Raio Nv.${this.skills.ninjutsu_lightning}`);
    if (this.skills.ninjutsu_wind_blade > 0) activeLines.push(`Vento Nv.${this.skills.ninjutsu_wind_blade}`);
    if (this.skills.summon_toad > 0) {
      activeLines.push(this.skills.summon_toad >= 10 ? 'Sábio Sapo' : `Sapo Nv.${this.skills.summon_toad}`);
    }
    if (this.skills.summon_serpent > 0) {
      activeLines.push(
        this.skills.summon_serpent >= 10 ? 'Sábio Serpente' : `Serpente Nv.${this.skills.summon_serpent}`
      );
    }
    if (this.skills.eye_crimson > 0) activeLines.push(`Carmesim Nv.${this.skills.eye_crimson}`);
    if (this.skills.eye_mist > 0) activeLines.push(`Névoa Nv.${this.skills.eye_mist}`);
    if (this.skills.eye_astral > 0) activeLines.push(`Astral Nv.${this.skills.eye_astral}`);
    for (const fid of FUSION_SKILL_IDS) {
      if (this.skills[fid] > 0) {
        const shortName = SKILL_BY_ID[fid].name.replace('Fusão: ', '');
        activeLines.push(this.skills[fid] >= 10 ? `${shortName} MAX` : `${shortName} Nv.${this.skills[fid]}`);
      }
    }
    for (const aid of ANBU_SKILL_IDS) {
      if (this.skills[aid] > 0) {
        activeLines.push(`${SKILL_BY_ID[aid].name} Nv.${this.skills[aid]}`);
      }
    }
    for (const tid of TRIPLE_FUSION_SKILL_IDS) {
      if (this.skills[tid] > 0) {
        const shortName = SKILL_BY_ID[tid].name.replace('Fusão Tripla: ', '');
        activeLines.push(this.skills[tid] >= 10 ? `★${shortName} MAX` : `★${shortName} Nv.${this.skills[tid]}`);
      }
    }
    this.skillsHudText.setText(activeLines.join('  •  '));

    if (this.activeEvent) {
      const remSec = Math.max(0, Math.ceil((this.activeEvent.endsAtMs - this.elapsedMs) / 1000));
      const prog =
        this.activeEvent.target > 1
          ? ` (${this.activeEvent.progress}/${this.activeEvent.target})`
          : '';
      const skillsBottom = Math.ceil(this.skillsHudText.getBounds().bottom);
      this.eventHudText
        .setPosition(w / 2, w < 520 ? Math.max(76, skillsBottom + 6) : 52)
        .setColor(this.activeEvent.accentHex)
        .setText(`EVENTO: ${this.activeEvent.title}${prog}  •  ${remSec}s`)
        .setVisible(true);
    } else {
      this.eventHudText.setVisible(false);
    }

    const remainingDodge = Math.max(0, this.dodgeReadyAtMs - this.elapsedMs);
    if (remainingDodge <= 0) {
      this.dodgeBtnBg.setFillStyle(0x0ea5e9, 0.85);
      this.dodgeBtnLabel.setText('ESQUIVA\n[ESPAÇO]');
    } else {
      this.dodgeBtnBg.setFillStyle(0x1e293b, 0.75);
      this.dodgeBtnLabel.setText(`${(remainingDodge / 1000).toFixed(1)}s`);
    }

    const ultCharge = Math.floor(this.stats.ultimateCharge);
    const ultDef = getUltimateDefinition(this.skills, this.stats);
    if (ultCharge >= ULTIMATE_MAX_CHARGE) {
      this.ultimateBtnBg.setFillStyle(ultDef.color, 0.92);
      this.ultimateBtnBg.setStrokeStyle(3, 0xffffff);
      this.ultimateBtnLabel.setColor('#ffffff').setText('ULT\n[Q]');
    } else {
      this.ultimateBtnBg.setFillStyle(0x1e293b, 0.82);
      this.ultimateBtnBg.setStrokeStyle(3, ultDef.color);
      this.ultimateBtnLabel.setColor('#cbd5e1').setText(`ULT\n${ultCharge}%`);
    }
  }

  private showTitleOverlay(): void {
    this.clearOverlay();
    const w = this.scale.width;
    const h = this.scale.height;

    const backdrop = this.add.rectangle(w / 2, h / 2, w, h, 0x090d14, 0.84);
    const extras: Array<
      Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth
    > = [];
    if (this.textures.exists('art_hud_ribbon_banner')) {
      extras.push(
        this.add
          .image(w / 2, h / 2 - 125, 'art_hud_ribbon_banner')
          .setDisplaySize(Math.min(440, w - 36), 86)
          .setAlpha(0.92)
      );
    }
    if (this.textures.exists('art_shinobi')) {
      const heroPreview = this.add.sprite(w / 2, h / 2 - 186, 'art_shinobi').setScale(0.7);
      playAnimSafe(heroPreview, 'art_shinobi_idle_down');
      extras.push(heroPreview);
    }
    const title = this.add
      .text(w / 2, h / 2 - 125, 'SHINOBI SURVIVORS', {
        fontSize: Math.min(44, Math.max(26, w * 0.06)) + 'px',
        fontStyle: 'bold',
        color: '#f8fafc',
        stroke: '#ef4444',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(
        w / 2,
        h / 2 - 66,
        'Sobreviva às hordas com Kunai, Taijutsu, Genjutsu e Ninjutsu',
        {
          fontSize: '15px',
          color: '#cbd5e1',
          align: 'center',
          wordWrap: { width: Math.min(480, w - 40) },
        }
      )
      .setOrigin(0.5);

    const controls = this.add
      .text(
        w / 2,
        h / 2 - 10,
        'WASD / Setas ou Arraste na tela para mover  •  Espaço / Botão para Esquiva',
        {
          fontSize: '13px',
          color: '#94a3b8',
          align: 'center',
          wordWrap: { width: Math.min(500, w - 40) },
        }
      )
      .setOrigin(0.5);

    const btnBg = this.add
      .rectangle(w / 2, h / 2 + 65, 220, 54, 0xef4444, 1)
      .setStrokeStyle(2, 0xfca5a5)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(w / 2, h / 2 + 65, 'JOGAR', {
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    btnBg.on('pointerover', () => btnBg.setFillStyle(0xdc2626));
    btnBg.on('pointerout', () => btnBg.setFillStyle(0xef4444));
    btnBg.on('pointerdown', () => this.startNewRun());

    const recordStr =
      this.saveData.totalRuns > 0
        ? `Recorde: ${formatTime(this.saveData.bestTimeSec)}  •  ${this.saveData.bestKills} kills  •  Nível ${this.saveData.bestLevel}`
        : 'MVP v0.1 — Progresso salvo localmente no navegador';
    const recordText = this.add
      .text(w / 2, h / 2 + 128, recordStr, {
        fontSize: w < 420 ? '11px' : '13px',
        color: '#fbbf24',
        align: 'center',
        wordWrap: { width: Math.max(220, w - 28), useAdvancedWrap: true },
      })
      .setOrigin(0.5);

    this.registerOverlay([backdrop, ...extras, title, subtitle, controls, btnBg, btnText, recordText]);
  }

  private showElementChoiceOverlay(options: ElementDefinition[]): void {
    this.clearOverlay();
    const w = this.scale.width;
    const h = this.scale.height;
    const rankInfo = RANK_BY_ID[this.stats.rank];

    const headerY = Math.max(22, Math.min(48, Math.round(h * 0.09)));
    const backdrop = this.add.rectangle(w / 2, h / 2, w, h, 0x090d14, 0.84);
    const header = this.add
      .text(
        w / 2,
        headerY,
        `PATENTE ${rankInfo.label.toUpperCase()} — ESCOLHA SEU ${this.stats.elements.length + 1}º ELEMENTO`,
        {
          fontSize: Math.min(20, Math.max(13, Math.round(w * 0.032))) + 'px',
          fontStyle: 'bold',
          color: rankInfo.color,
        }
      )
      .setOrigin(0.5);

    this.registerOverlay([backdrop, header]);

    const top = headerY + 26;
    const bottom = h - 14;
    const availH = Math.max(120, bottom - top);
    const vertical = w < 720 && availH >= options.length * 64;
    const gap = vertical ? 8 : 10;

    const cardW = vertical
      ? Math.min(380, w - 28)
      : Math.min(185, Math.floor((w - 28 - gap * (options.length - 1)) / options.length));
    const cardH = vertical
      ? Math.max(58, Math.min(92, Math.floor((availH - gap * (options.length - 1)) / options.length)))
      : Math.min(210, availH);

    const compact = cardH < 95 || cardW < 165;
    const totalStackH = options.length * cardH + (options.length - 1) * gap;
    const stackStartY = top + Math.max(0, (availH - totalStackH) / 2) + cardH / 2;

    options.forEach((el, i) => {
      const cx = vertical ? w / 2 : w / 2 + (i - (options.length - 1) / 2) * (cardW + gap);
      const cy = vertical ? stackStartY + i * (cardH + gap) : top + availH / 2;

      const card = this.add
        .rectangle(cx, cy, cardW, cardH, 0x131b2b, 0.97)
        .setStrokeStyle(2.5, el.color, 0.95)
        .setInteractive({ useHandCursor: true });

      const pad = compact ? 8 : 12;
      const iconSize = compact ? 24 : 34;
      const hasIcons = this.textures.exists('art_jutsu_icons');
      const contentW = Math.max(80, cardW - pad * 2);
      const headerW = hasIcons ? Math.max(60, contentW - iconSize - 6) : contentW;
      const cardObjs: Array<
        Phaser.GameObjects.GameObject &
          Phaser.GameObjects.Components.ScrollFactor &
          Phaser.GameObjects.Components.Depth
      > = [card];
      if (hasIcons) {
        const icon = this.add
          .image(
            cx + cardW / 2 - pad - iconSize / 2,
            cy - cardH / 2 + pad + iconSize / 2,
            'art_jutsu_icons',
            getElementIconFrame(el.id)
          )
          .setDisplaySize(iconSize, iconSize);
        cardObjs.push(icon);
      }
      const badge = this.add.text(
        cx - cardW / 2 + pad,
        cy - cardH / 2 + (compact ? 6 : 10),
        `[${i + 1}] ${el.name.toUpperCase()} • ${el.passiveName}`,
        {
          fontSize: compact ? '10px' : '11px',
          fontStyle: 'bold',
          color: el.hex,
          wordWrap: { width: headerW, useAdvancedWrap: true },
        }
      );

      const desc = this.add.text(
        cx - cardW / 2 + pad,
        Math.max(badge.y + badge.height, hasIcons ? cy - cardH / 2 + pad + iconSize : 0) + (compact ? 3 : 7),
        el.passiveDescription,
        {
          fontSize: compact ? '10px' : '12px',
          color: '#cbd5e1',
          wordWrap: { width: contentW, useAdvancedWrap: true },
          lineSpacing: compact ? 1 : 3,
        }
      );

      card.on('pointerover', () => card.setFillStyle(0x1e293b, 1));
      card.on('pointerout', () => card.setFillStyle(0x131b2b, 0.97));
      card.on('pointerdown', () => this.selectElement(el));

      this.registerOverlay([...cardObjs, badge, desc]);
    });
  }

  private showSpecialCardOverlay(options: UpgradeOption[]): void {
    this.clearOverlay();
    const w = this.scale.width;
    const h = this.scale.height;

    const headerY = Math.max(22, Math.min(48, Math.round(h * 0.1)));
    const backdrop = this.add.rectangle(w / 2, h / 2, w, h, 0x090d14, 0.84);
    const header = this.add
      .text(w / 2, headerY, 'PERGAMINHO SELADO — CARDS ESPECIAIS', {
        fontSize: Math.min(21, Math.max(13, Math.round(w * 0.034))) + 'px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    this.registerOverlay([backdrop, header]);

    const top = headerY + 26;
    const bottom = h - 54;
    const availH = Math.max(120, bottom - top);
    const vertical = w < 540 && availH >= 230;
    const gap = vertical ? 8 : 14;

    const cardW = vertical
      ? Math.min(340, w - 32)
      : Math.min(220, Math.floor((w - 32 - gap * (options.length - 1)) / options.length));
    const cardH = vertical
      ? Math.max(68, Math.min(108, Math.floor((availH - gap * (options.length - 1)) / options.length)))
      : Math.min(205, availH);

    const compact = cardH < 96 || cardW < 185;
    const totalStackH = options.length * cardH + (options.length - 1) * gap;
    const stackStartY = top + Math.max(0, (availH - totalStackH) / 2) + cardH / 2;

    options.forEach((opt, i) => {
      const cx = vertical ? w / 2 : w / 2 + (i - (options.length - 1) / 2) * (cardW + gap);
      const cy = vertical ? stackStartY + i * (cardH + gap) : top + availH / 2;

      const card = this.add
        .rectangle(cx, cy, cardW, cardH, 0x161224, 0.98)
        .setStrokeStyle(3, opt.accentColor, 1)
        .setInteractive({ useHandCursor: true });

      const pad = compact ? 10 : 14;
      const iconSize = compact ? 24 : 34;
      const hasIcons = this.textures.exists('art_jutsu_icons');
      const contentW = Math.max(80, cardW - pad * 2);
      const headerW = hasIcons ? Math.max(60, contentW - iconSize - 6) : contentW;
      const cardObjs: Array<
        Phaser.GameObjects.GameObject &
          Phaser.GameObjects.Components.ScrollFactor &
          Phaser.GameObjects.Components.Depth
      > = [card];
      if (hasIcons) {
        const icon = this.add
          .image(
            cx + cardW / 2 - pad - iconSize / 2,
            cy - cardH / 2 + pad + iconSize / 2,
            'art_jutsu_icons',
            getSkillIconFrame(opt.id)
          )
          .setDisplaySize(iconSize, iconSize);
        cardObjs.push(icon);
      }
      const badge = this.add.text(
        cx - cardW / 2 + pad,
        cy - cardH / 2 + (compact ? 7 : 11),
        `[${i + 1}] ${opt.schoolLabel.toUpperCase()}`,
        {
          fontSize: compact ? '10px' : '11px',
          fontStyle: 'bold',
          color: '#' + opt.accentColor.toString(16).padStart(6, '0'),
          wordWrap: { width: headerW, useAdvancedWrap: true },
        }
      );

      const name = this.add.text(
        cx - cardW / 2 + pad,
        badge.y + badge.height + (compact ? 3 : 6),
        `${opt.name}  Nv.${opt.nextLevel}`,
        {
          fontSize: compact ? '13px' : '15px',
          fontStyle: 'bold',
          color: '#f8fafc',
          wordWrap: { width: headerW, useAdvancedWrap: true },
        }
      );

      const desc = this.add.text(
        cx - cardW / 2 + pad,
        Math.max(name.y + name.height, hasIcons ? cy - cardH / 2 + pad + iconSize : 0) + (compact ? 4 : 8),
        opt.description,
        {
          fontSize: compact ? '10px' : '12px',
          color: '#cbd5e1',
          wordWrap: { width: contentW, useAdvancedWrap: true },
          lineSpacing: compact ? 1 : 3,
        }
      );

      card.on('pointerover', () => card.setFillStyle(0x231b38, 1));
      card.on('pointerout', () => card.setFillStyle(0x161224, 0.98));
      card.on('pointerdown', () => this.selectSpecialCard(opt));

      this.registerOverlay([...cardObjs, badge, name, desc]);
    });

    // Refuse button (+30 HP)
    const refuseY = h - 26;
    const refuseBg = this.add
      .rectangle(w / 2, refuseY, 210, 32, 0x1e293b, 0.95)
      .setStrokeStyle(1.5, 0x64748b)
      .setInteractive({ useHandCursor: true });
    const refuseText = this.add
      .text(w / 2, refuseY, '[R] RECUSAR (+30 HP)', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#cbd5e1',
      })
      .setOrigin(0.5);
    refuseBg.on('pointerover', () => refuseBg.setFillStyle(0x334155, 1));
    refuseBg.on('pointerout', () => refuseBg.setFillStyle(0x1e293b, 0.95));
    refuseBg.on('pointerdown', () => this.refuseSpecialCard());
    this.registerOverlay([refuseBg, refuseText]);
  }

  private showLevelUpOverlay(options: UpgradeOption[]): void {
    this.clearOverlay();
    const w = this.scale.width;
    const h = this.scale.height;

    const headerY = Math.max(22, Math.min(54, Math.round(h * 0.11)));
    const backdrop = this.add.rectangle(w / 2, h / 2, w, h, 0x090d14, 0.78);
    const header = this.add
      .text(w / 2, headerY, `NÍVEL ${this.stats.level} — ESCOLHA UM PERGAMINHO`, {
        fontSize: Math.min(22, Math.max(14, Math.round(w * 0.036))) + 'px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    this.registerOverlay([backdrop, header]);

    const top = headerY + 26;
    const bottom = h - 16;
    const availH = Math.max(120, bottom - top);
    const narrow = w < 360;
    const vertical = w < 540 && availH >= 248;
    const gap = vertical ? (narrow ? 8 : 10) : 14;

    const cardW = vertical
      ? Math.min(340, w - (narrow ? 20 : 32))
      : Math.min(220, Math.floor((w - 32 - gap * (options.length - 1)) / options.length));
    const cardH = vertical
      ? Math.max(84, Math.min(136, Math.floor((availH - gap * (options.length - 1)) / options.length)))
      : Math.min(210, availH);

    const compact = narrow || cardH < 108 || cardW < 185;
    const totalStackH = options.length * cardH + (options.length - 1) * gap;
    const stackStartY = top + Math.max(0, (availH - totalStackH) / 2) + cardH / 2;

    options.forEach((opt, i) => {
      const cx = vertical ? w / 2 : w / 2 + (i - (options.length - 1) / 2) * (cardW + gap);
      const cy = vertical ? stackStartY + i * (cardH + gap) : top + availH / 2;

      const card = this.add
        .rectangle(cx, cy, cardW, cardH, 0x131b2b, 0.96)
        .setStrokeStyle(2.5, opt.accentColor, 0.95)
        .setInteractive({ useHandCursor: true });

      const pad = narrow ? 8 : compact ? 10 : 14;
      const iconSize = narrow ? 22 : compact ? 24 : 34;
      const hasIcons = this.textures.exists('art_jutsu_icons');
      const contentW = Math.max(80, cardW - pad * 2);
      const headerW = hasIcons ? Math.max(60, contentW - iconSize - 6) : contentW;
      const cardObjs: Array<
        Phaser.GameObjects.GameObject &
          Phaser.GameObjects.Components.ScrollFactor &
          Phaser.GameObjects.Components.Depth
      > = [card];
      if (hasIcons) {
        const icon = this.add
          .image(
            cx + cardW / 2 - pad - iconSize / 2,
            cy - cardH / 2 + pad + iconSize / 2,
            'art_jutsu_icons',
            getSkillIconFrame(opt.id)
          )
          .setDisplaySize(iconSize, iconSize);
        cardObjs.push(icon);
      }
      const badge = this.add
        .text(cx - cardW / 2 + pad, cy - cardH / 2 + (narrow ? 6 : compact ? 8 : 12), `[${i + 1}] ${opt.schoolLabel.toUpperCase()}`, {
          fontSize: narrow ? '9px' : compact ? '10px' : '11px',
          fontStyle: 'bold',
          color: '#' + opt.accentColor.toString(16).padStart(6, '0'),
          wordWrap: { width: headerW, useAdvancedWrap: true },
        });

      const name = this.add.text(
        cx - cardW / 2 + pad,
        badge.y + badge.height + (narrow ? 2 : compact ? 3 : 6),
        `${opt.name}  Nv.${opt.nextLevel}`,
        {
          fontSize: narrow ? '11.5px' : compact ? '13px' : '15px',
          fontStyle: 'bold',
          color: '#f8fafc',
          wordWrap: { width: headerW, useAdvancedWrap: true },
        }
      );

      const descY = Math.max(name.y + name.height, hasIcons ? cy - cardH / 2 + pad + iconSize : 0) + (narrow ? 3 : compact ? 4 : 8);
      const desc = this.add.text(
        cx - cardW / 2 + pad,
        descY,
        opt.description,
        {
          fontSize: narrow ? '10px' : compact ? '11px' : '13px',
          color: '#cbd5e1',
          wordWrap: { width: contentW, useAdvancedWrap: true },
          lineSpacing: narrow ? 0 : compact ? 1 : 3,
        }
      );

      // Guarantee description never overflows past the bottom of the card into the next card
      const maxDescH = Math.max(14, cy + cardH / 2 - pad - descY);
      if (desc.height > maxDescH) {
        const fitScale = Math.max(0.7, maxDescH / desc.height);
        desc.setScale(fitScale);
      }

      card.on('pointerover', () => card.setFillStyle(0x1e293b, 1));
      card.on('pointerout', () => card.setFillStyle(0x131b2b, 0.96));
      card.on('pointerdown', () => this.selectUpgrade(opt));

      this.registerOverlay([...cardObjs, badge, name, desc]);
    });
  }

  private showGameOverOverlay(): void {
    this.clearOverlay();
    const w = this.scale.width;
    const h = this.scale.height;

    const wrapW = Math.max(220, w - 28);
    const narrowOver = w < 420;
    const backdrop = this.add.rectangle(w / 2, h / 2, w, h, 0x090d14, 0.85);
    const heading = this.add
      .text(w / 2, h / 2 - 110, 'DERROTADO EM COMBATE', {
        fontSize: Math.min(34, Math.max(20, w * 0.05)) + 'px',
        fontStyle: 'bold',
        color: '#ef4444',
        align: 'center',
        wordWrap: { width: wrapW, useAdvancedWrap: true },
      })
      .setOrigin(0.5);

    const runSummary = this.add
      .text(
        w / 2,
        h / 2 - 42,
        `Tempo: ${formatTime(this.elapsedMs / 1000)}  •  Kills: ${this.stats.kills}  •  Nível: ${this.stats.level}`,
        {
          fontSize: narrowOver ? '13px' : '17px',
          fontStyle: 'bold',
          color: '#f8fafc',
          align: 'center',
          wordWrap: { width: wrapW, useAdvancedWrap: true },
        }
      )
      .setOrigin(0.5);

    const bestSummary = this.add
      .text(
        w / 2,
        h / 2 - 2,
        `Recorde pessoal: ${formatTime(this.saveData.bestTimeSec)}  •  ${this.saveData.bestKills} kills  •  Nível ${this.saveData.bestLevel}`,
        {
          fontSize: narrowOver ? '12px' : '14px',
          color: '#fbbf24',
          align: 'center',
          wordWrap: { width: wrapW, useAdvancedWrap: true },
        }
      )
      .setOrigin(0.5);

    const btnBg = this.add
      .rectangle(w / 2, h / 2 + 66, 230, 52, 0x22c55e, 1)
      .setStrokeStyle(2, 0x86efac)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(w / 2, h / 2 + 66, 'JOGAR NOVAMENTE', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#052e16',
      })
      .setOrigin(0.5);

    btnBg.on('pointerover', () => btnBg.setFillStyle(0x16a34a));
    btnBg.on('pointerout', () => btnBg.setFillStyle(0x22c55e));
    btnBg.on('pointerdown', () => this.startNewRun());

    this.registerOverlay([backdrop, heading, runSummary, bestSummary, btnBg, btnText]);
  }
}

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60)
    .toString()
    .padStart(2, '0');
  const secs = (s % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}
