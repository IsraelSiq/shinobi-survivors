import Phaser from 'phaser';
import {
  ELEMENT_BY_ID,
  ENEMY_ARCHETYPES,
  PLAYER_BASE,
  RANK_BY_ID,
  WORLD_SIZE,
  getDualFusionName,
} from '../config';
import { loadSaveData, recordRunResult } from '../storage';
import { registerGameTextures } from '../textures';
import type {
  ElementDefinition,
  EnemyArchetype,
  PlayerStats,
  SaveData,
  SkillLevels,
  UpgradeOption,
} from '../types';
import {
  addXp,
  applyUpgrade,
  chooseElement,
  countActiveJutsus,
  createInitialPlayerStats,
  createInitialSkillLevels,
  getAvailableElementChoices,
  getMaxJutsuSlots,
  getPendingElementChoices,
  rollUpgradeOptions,
} from '../upgrades';

type GamePhase = 'title' | 'playing' | 'levelup' | 'element_choice' | 'gameover';

interface EnemyEntity extends Phaser.Physics.Arcade.Sprite {
  archetype: EnemyArchetype;
  hp: number;
  maxHp: number;
  slowUntil: number;
  stunUntil: number;
  burnUntil: number;
  nextBurnTickMs: number;
  knockbackUntil: number;
  hitFlashUntil: number;
}

interface ProjectileEntity extends Phaser.Physics.Arcade.Sprite {
  kind: 'kunai' | 'fireball' | 'water_wave' | 'wind_blade';
  damage: number;
  pierceLeft: number;
  explosionRadius: number;
  knockback: number;
  slowMs: number;
  expiresAt: number;
  hitIds: Set<number>;
}

interface PickupEntity extends Phaser.Physics.Arcade.Sprite {
  kind: 'xp' | 'heal';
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

  private enemies!: Phaser.Physics.Arcade.Group;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;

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
  private nextKunaiMs = 0;
  private nextTaijutsuMs = 1200;
  private nextGenjutsuTickMs = 0;
  private nextCloneFireMs = 1100;
  private nextFireballMs = 1500;
  private nextWaterWaveMs = 1600;
  private nextEarthSpikesMs = 1700;
  private nextLightningMs = 1800;
  private nextWindBladeMs = 1300;
  private nextWaterRegenMs = 500;
  private nextEarthShieldMs = 0;
  private cloneSprites: Phaser.GameObjects.Image[] = [];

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
  private killsText!: Phaser.GameObjects.Text;
  private skillsHudText!: Phaser.GameObjects.Text;
  private dodgeBtnBg!: Phaser.GameObjects.Arc;
  private dodgeBtnLabel!: Phaser.GameObjects.Text;

  private overlayObjects: Phaser.GameObjects.GameObject[] = [];
  private currentUpgradeOptions: UpgradeOption[] = [];
  private currentElementOptions: ElementDefinition[] = [];
  private pendingLevelUps = 0;

  constructor() {
    super('GameScene');
  }

  create(): void {
    registerGameTextures(this);
    this.saveData = loadSaveData();
    this.stats = createInitialPlayerStats();
    this.skills = createInitialSkillLevels();

    this.physics.world.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);

    // Repeating dojo stone ground
    this.add
      .tileSprite(WORLD_SIZE / 2, WORLD_SIZE / 2, WORLD_SIZE, WORLD_SIZE, 'arena_tile')
      .setDepth(0);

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

    // Player
    this.player = this.physics.add
      .sprite(WORLD_SIZE / 2, WORLD_SIZE / 2, 'player_shinobi')
      .setDepth(10)
      .setCollideWorldBounds(true);
    this.player.setCircle(14, 8, 8);

    // Groups
    this.enemies = this.physics.add.group();
    this.projectiles = this.physics.add.group();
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
      this.pickups,
      this.handlePickup as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );

    // Camera
    this.cameras.main.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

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
    };

    this.setupVirtualJoystick();
    this.buildHud();

    this.scale.on('resize', () => this.layoutUi());
    this.layoutUi();
    this.showTitleOverlay();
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

    this.killsText = this.add
      .text(0, 24, 'KILLS: 0', {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fbbf24',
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
    return Phaser.Math.Distance.Between(x, y, this.dodgeBtnBg.x, this.dodgeBtnBg.y) <= 44;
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
    this.timerText.setPosition(narrow ? Math.max(w / 2, 16 + this.hpBarBg.width + 44) : w / 2, 22);
    this.killsText.setFontSize(narrow ? '13px' : '15px');
    this.killsText.setPosition(w - 16, 24);
    this.dodgeBtnBg.setPosition(w - 58, h - 62);
    this.dodgeBtnLabel.setPosition(w - 58, h - 62);

    this.refreshHud();
    if (this.phase === 'title') this.showTitleOverlay();
    else if (this.phase === 'element_choice') this.showElementChoiceOverlay(this.currentElementOptions);
    else if (this.phase === 'levelup') this.showLevelUpOverlay(this.currentUpgradeOptions);
    else if (this.phase === 'gameover') this.showGameOverOverlay();
  }

  private startNewRun(): void {
    this.clearEntities();
    this.clearOverlay();

    this.stats = createInitialPlayerStats();
    this.skills = createInitialSkillLevels();
    this.elapsedMs = 0;
    this.nextSpawnMs = 400;
    this.nextBossSec = 60;
    this.nextKunaiMs = 200;
    this.nextTaijutsuMs = 1000;
    this.nextGenjutsuTickMs = 0;
    this.nextCloneFireMs = 1100;
    this.nextFireballMs = 1200;
    this.nextWaterWaveMs = 1300;
    this.nextEarthSpikesMs = 1500;
    this.nextLightningMs = 1400;
    this.nextWindBladeMs = 1100;
    this.nextWaterRegenMs = 500;
    this.nextEarthShieldMs = 0;
    this.invulnUntilMs = 0;
    this.dodgeReadyAtMs = 0;
    this.dodgeEndAtMs = 0;
    this.pendingLevelUps = 0;
    this.currentElementOptions = [];
    this.currentUpgradeOptions = [];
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
    this.enemies.clear(true, true);
    this.projectiles.clear(true, true);
    this.pickups.clear(true, true);
    for (const clone of this.cloneSprites) {
      clone.destroy();
    }
    this.cloneSprites = [];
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

    this.updateElementalPassives();
    this.updateMovement();
    this.updateSpawning();
    this.updateEnemies();
    this.updateSkills();
    this.updateProjectiles();
    this.updatePickups(dt);
    this.refreshHud();
  }

  private updateElementalPassives(): void {
    // Água — Fluxo Vital: +2 HP/s
    if (this.stats.elements.includes('agua') && this.elapsedMs >= this.nextWaterRegenMs) {
      this.nextWaterRegenMs = this.elapsedMs + 500;
      if (this.stats.hp < this.stats.maxHp) {
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 1);
      }
    }

    // Terra — Pele de Rocha: escudo recarrega periodicamente após dano
    if (
      this.stats.elements.includes('terra') &&
      this.stats.maxShield > 0 &&
      this.stats.shield < this.stats.maxShield &&
      this.elapsedMs >= this.nextEarthShieldMs
    ) {
      this.stats.shield = this.stats.maxShield;
      this.spawnDamageNumber(this.player.x, this.player.y - 26, this.stats.maxShield, 0xd97706);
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
      this.player.setFlipX(mx < 0);
    }

    this.player.setVelocity(mx * this.stats.moveSpeed, my * this.stats.moveSpeed);
  }

  private tryDodge(): void {
    if (this.elapsedMs < this.dodgeReadyAtMs) return;
    this.dodgeReadyAtMs = this.elapsedMs + this.stats.dodgeCooldownMs;
    this.dodgeEndAtMs = this.elapsedMs + PLAYER_BASE.dodgeDurationMs;
    this.invulnUntilMs = Math.max(this.invulnUntilMs, this.dodgeEndAtMs + 140);
    this.dodgeDir.copy(this.lastMoveDir);

    // Smoke-bomb puff at departure point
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

    if (sec >= this.nextBossSec) {
      this.nextBossSec += 60;
      this.spawnEnemy(ENEMY_ARCHETYPES.oni_boss, 1 + sec / 120);
      this.showBanner('ONI CHEFE CHEGOU!', '#fbbf24');
    }

    if (this.elapsedMs < this.nextSpawnMs) return;

    const maxEnemies = Math.min(130, 28 + Math.floor(sec * 1.1));
    const spawnInterval = Math.max(220, 920 - sec * 6.5);
    this.nextSpawnMs = this.elapsedMs + spawnInterval;

    if (this.enemies.countActive(true) >= maxEnemies) return;

    const packSize = sec > 75 ? 3 : sec > 30 ? 2 : 1;
    const hpScale = 1 + sec / 95;

    for (let i = 0; i < packSize; i++) {
      const roll = Math.random();
      let archetype = ENEMY_ARCHETYPES.bandit;
      if (sec > 35 && roll < 0.24) archetype = ENEMY_ARCHETYPES.samurai;
      else if (sec > 15 && roll < 0.52) archetype = ENEMY_ARCHETYPES.kunoichi;
      this.spawnEnemy(archetype, hpScale);
    }
  }

  private spawnEnemy(archetype: EnemyArchetype, hpScale: number): void {
    const cam = this.cameras.main;
    const spawnDist = Math.max(cam.width, cam.height) * 0.56 + 70;
    const angle = Math.random() * Math.PI * 2;
    const x = Phaser.Math.Clamp(this.player.x + Math.cos(angle) * spawnDist, 40, WORLD_SIZE - 40);
    const y = Phaser.Math.Clamp(this.player.y + Math.sin(angle) * spawnDist, 40, WORLD_SIZE - 40);

    const enemy = this.enemies.create(x, y, archetype.textureKey) as EnemyEntity;
    enemy.setDepth(archetype.isBoss ? 9 : 7);
    enemy.setData('uid', this.nextEnemyUid++);
    enemy.archetype = archetype;
    enemy.maxHp = Math.round(archetype.hp * hpScale);
    enemy.hp = enemy.maxHp;
    enemy.slowUntil = 0;
    enemy.stunUntil = 0;
    enemy.burnUntil = 0;
    enemy.nextBurnTickMs = 0;
    enemy.knockbackUntil = 0;
    enemy.hitFlashUntil = 0;
    enemy.setCircle(
      archetype.radius,
      enemy.width / 2 - archetype.radius,
      enemy.height / 2 - archetype.radius
    );
  }

  private updateEnemies(): void {
    this.enemies.children.each((obj) => {
      const enemy = obj as EnemyEntity;
      if (!enemy.active) return true;

      if (enemy.hitFlashUntil > 0 && this.elapsedMs >= enemy.hitFlashUntil) {
        enemy.hitFlashUntil = 0;
        enemy.clearTint();
      }

      // Fogo — Queimadura (DoT)
      if (enemy.burnUntil > this.elapsedMs && this.elapsedMs >= enemy.nextBurnTickMs) {
        enemy.nextBurnTickMs = this.elapsedMs + 500;
        const burnDmg = Math.max(4, Math.round(5 + this.stats.level * 0.6));
        this.damageEnemy(enemy, burnDmg, 0xfb923c, true, false);
        if (!enemy.active) return true;
      }

      if (this.elapsedMs < enemy.stunUntil) {
        enemy.setVelocity(0, 0);
        return true;
      }

      if (this.elapsedMs < enemy.knockbackUntil) return true;

      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
      const slowFactor = this.elapsedMs < enemy.slowUntil ? 0.52 : 1;
      const speed = enemy.archetype.speed * slowFactor;
      enemy.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      enemy.setFlipX(this.player.x < enemy.x);
      return true;
    });
  }

  private getSkillCooldownMult(): number {
    return this.stats.elements.includes('raio') ? 0.85 : 1;
  }

  private getRangeMult(): number {
    return this.stats.elements.includes('vento') ? 1.15 : 1;
  }

  private updateSkills(): void {
    const cdMult = this.getSkillCooldownMult();

    // 1. Arma Base: Kunai Veloz (Nv. 1..10)
    if (this.elapsedMs >= this.nextKunaiMs) {
      const lvl = this.skills.kunai;
      const cooldown = Math.round(Math.max(220, 620 - (lvl - 1) * 44) * cdMult);
      this.nextKunaiMs = this.elapsedMs + cooldown;
      this.fireKunai(lvl);
    }

    // 2. Taijutsu: Chute Furacão (melee shockwave + knockback)
    if (this.skills.taijutsu_kick > 0 && this.elapsedMs >= this.nextTaijutsuMs) {
      const lvl = this.skills.taijutsu_kick;
      const cooldown = Math.round(Math.max(850, 1950 - (lvl - 1) * 115) * cdMult);
      this.nextTaijutsuMs = this.elapsedMs + cooldown;
      this.triggerTaijutsuKick(lvl);
    }

    // 3. Genjutsu: Domínio da Névoa (aura sem projétil)
    if (this.skills.genjutsu_aura > 0) {
      const lvl = this.skills.genjutsu_aura;
      const radius = 92 + (lvl - 1) * 16;
      this.genjutsuRing.setVisible(true).setPosition(this.player.x, this.player.y).setRadius(radius);
      const pulseScale = 0.92 + Math.sin(this.elapsedMs * 0.006) * 0.08;
      this.genjutsuPulse
        .setVisible(true)
        .setPosition(this.player.x, this.player.y)
        .setRadius(radius * pulseScale);

      if (this.elapsedMs >= this.nextGenjutsuTickMs) {
        this.nextGenjutsuTickMs = this.elapsedMs + Math.round(340 * cdMult);
        const tickDamage = Math.round(7 + lvl * 3.8);
        this.enemies.children.each((obj) => {
          const enemy = obj as EnemyEntity;
          if (!enemy.active) return true;
          const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
          if (dist <= radius + enemy.archetype.radius) {
            enemy.slowUntil = this.elapsedMs + 650;
            this.damageEnemy(enemy, tickDamage, 0xc084fc, false);
          }
          return true;
        });
      }
    }

    // 4. Ninjutsu: Clone das Sombras
    if (this.skills.ninjutsu_clone > 0) {
      this.updateShadowClones(this.skills.ninjutsu_clone, cdMult);
    }

    // 5. Ninjutsu (Fogo): Bola de Fogo
    if (this.skills.ninjutsu_fireball > 0 && this.elapsedMs >= this.nextFireballMs) {
      const lvl = this.skills.ninjutsu_fireball;
      const cooldown = Math.round(Math.max(1050, 2450 - (lvl - 1) * 150) * cdMult);
      this.nextFireballMs = this.elapsedMs + cooldown;
      this.fireFireball(lvl);
    }

    // 6. Ninjutsu (Água): Onda Torrencial
    if (this.skills.ninjutsu_water_wave > 0 && this.elapsedMs >= this.nextWaterWaveMs) {
      const lvl = this.skills.ninjutsu_water_wave;
      const cooldown = Math.round(Math.max(1000, 2250 - (lvl - 1) * 135) * cdMult);
      this.nextWaterWaveMs = this.elapsedMs + cooldown;
      this.fireWaterWave(lvl);
    }

    // 7. Ninjutsu (Terra): Estacas de Rocha
    if (this.skills.ninjutsu_earth_spikes > 0 && this.elapsedMs >= this.nextEarthSpikesMs) {
      const lvl = this.skills.ninjutsu_earth_spikes;
      const cooldown = Math.round(Math.max(1150, 2500 - (lvl - 1) * 145) * cdMult);
      this.nextEarthSpikesMs = this.elapsedMs + cooldown;
      this.triggerEarthSpikes(lvl);
    }

    // 8. Ninjutsu (Raio): Raio em Cadeia
    if (this.skills.ninjutsu_lightning > 0 && this.elapsedMs >= this.nextLightningMs) {
      const lvl = this.skills.ninjutsu_lightning;
      const cooldown = Math.round(Math.max(950, 2350 - (lvl - 1) * 145) * cdMult);
      this.nextLightningMs = this.elapsedMs + cooldown;
      this.triggerChainLightning(lvl);
    }

    // 9. Ninjutsu (Vento): Lâmina de Vento
    if (this.skills.ninjutsu_wind_blade > 0 && this.elapsedMs >= this.nextWindBladeMs) {
      const lvl = this.skills.ninjutsu_wind_blade;
      const cooldown = Math.round(Math.max(700, 1700 - (lvl - 1) * 110) * cdMult);
      this.nextWindBladeMs = this.elapsedMs + cooldown;
      this.fireWindBlade(lvl);
    }
  }

  private updateShadowClones(lvl: number, cdMult: number): void {
    const desiredCount = lvl >= 10 ? 4 : lvl >= 7 ? 3 : lvl >= 4 ? 2 : 1;
    while (this.cloneSprites.length < desiredCount) {
      const clone = this.add
        .image(this.player.x, this.player.y, 'player_shinobi')
        .setAlpha(0.62)
        .setTint(0x93c5fd)
        .setScale(0.84)
        .setDepth(9);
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
      const proj = this.projectiles.create(clone.x, clone.y, 'proj_kunai') as ProjectileEntity;
      proj.setDepth(12);
      proj.setRotation(angle);
      proj.setTint(0x93c5fd);
      proj.kind = 'kunai';
      proj.damage = damage;
      proj.pierceLeft = pierce;
      proj.explosionRadius = 0;
      proj.knockback = 0;
      proj.slowMs = 0;
      proj.expiresAt = this.elapsedMs + 1250;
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
    const damage = Math.round(14 + (lvl - 1) * 4.8);
    const spread = 0.14;

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spread;
      const angle = baseAngle + offset;
      const proj = this.projectiles.create(
        this.player.x,
        this.player.y,
        'proj_kunai'
      ) as ProjectileEntity;
      proj.setDepth(12);
      proj.setRotation(angle);
      proj.kind = 'kunai';
      proj.damage = damage;
      proj.pierceLeft = pierce;
      proj.explosionRadius = 0;
      proj.knockback = 0;
      proj.slowMs = 0;
      proj.expiresAt = this.elapsedMs + Math.round(1400 * this.getRangeMult());
      proj.hitIds = new Set();
      proj.setVelocity(Math.cos(angle) * 560, Math.sin(angle) * 560);
    }
  }

  private triggerTaijutsuKick(lvl: number): void {
    const radius = 84 + (lvl - 1) * 16;
    const damage = Math.round(24 + (lvl - 1) * 11);
    const knockback = 250 + (lvl - 1) * 45;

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
    const proj = this.projectiles.create(
      this.player.x,
      this.player.y,
      'proj_fireball'
    ) as ProjectileEntity;
    proj.setDepth(12);
    proj.setScale(1 + (lvl - 1) * 0.08);
    proj.kind = 'fireball';
    proj.damage = Math.round(32 + (lvl - 1) * 12);
    proj.pierceLeft = 1;
    proj.explosionRadius = 78 + (lvl - 1) * 12;
    proj.knockback = 0;
    proj.slowMs = 0;
    proj.expiresAt = this.elapsedMs + 1900;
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
      const proj = this.projectiles.create(
        this.player.x,
        this.player.y,
        'proj_water_wave'
      ) as ProjectileEntity;
      proj.setDepth(12);
      proj.setRotation(angle);
      proj.setScale(1 + (lvl - 1) * 0.06);
      proj.kind = 'water_wave';
      proj.damage = damage;
      proj.pierceLeft = pierce;
      proj.explosionRadius = 0;
      proj.knockback = 180 + lvl * 18;
      proj.slowMs = 1500;
      proj.expiresAt = this.elapsedMs + 1650;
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
      const proj = this.projectiles.create(
        this.player.x,
        this.player.y,
        'proj_wind_blade'
      ) as ProjectileEntity;
      proj.setDepth(12);
      proj.setRotation(angle);
      proj.kind = 'wind_blade';
      proj.damage = damage;
      proj.pierceLeft = pierce;
      proj.explosionRadius = 0;
      proj.knockback = 0;
      proj.slowMs = 0;
      proj.expiresAt = this.elapsedMs + 1500;
      proj.hitIds = new Set();
      proj.setVelocity(Math.cos(angle) * 660, Math.sin(angle) * 660);
    }
  }

  private triggerChainLightning(lvl: number): void {
    const first = this.findNearestEnemy(520);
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
      let bestDist = 230;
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

    if (proj.kind === 'fireball') {
      this.detonateFireball(proj.x, proj.y, proj.explosionRadius, proj.damage);
      proj.destroy();
      return;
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
      proj.kind === 'water_wave' ? 0x38bdf8 : proj.kind === 'wind_blade' ? 0x2dd4bf : 0xf8fafc;
    this.damageEnemy(enemy, proj.damage, hitColor, true);
    proj.pierceLeft -= 1;
    if (proj.pierceLeft <= 0) {
      proj.destroy();
    }
  }

  private detonateFireball(x: number, y: number, radius: number, damage: number): void {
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
    triggerElementals = true
  ): void {
    if (!enemy.active) return;
    enemy.hp -= amount;
    enemy.setTintFill(0xffffff);
    enemy.hitFlashUntil = this.elapsedMs + 85;

    if (triggerElementals) {
      if (this.stats.elements.includes('fogo')) {
        enemy.burnUntil = this.elapsedMs + 3000;
        if (enemy.nextBurnTickMs <= this.elapsedMs) {
          enemy.nextBurnTickMs = this.elapsedMs + 500;
        }
      }
      if (
        this.stats.elements.includes('raio') &&
        !enemy.archetype.isBoss &&
        Math.random() < 0.18
      ) {
        enemy.stunUntil = Math.max(enemy.stunUntil, this.elapsedMs + 500);
      }
    }

    if (showNumber) {
      this.spawnDamageNumber(enemy.x, enemy.y - 12, amount, color);
    }

    if (enemy.hp <= 0) {
      const ex = enemy.x;
      const ey = enemy.y;
      const arch = enemy.archetype;
      enemy.destroy();

      this.stats.kills += 1;
      this.spawnXpOrb(ex, ey, arch.xpValue, arch.isBoss || arch.xpValue >= 24);

      if (arch.isBoss || Math.random() < 0.035) {
        this.spawnHealPickup(ex + 12, ey);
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
      .setDepth(30);
    this.tweens.add({
      targets: txt,
      y: y - 24,
      alpha: 0,
      duration: 420,
      onComplete: () => txt.destroy(),
    });
  }

  private spawnXpOrb(x: number, y: number, value: number, large: boolean): void {
    const orb = this.pickups.create(x, y, large ? 'xp_large' : 'xp_small') as PickupEntity;
    orb.setDepth(6);
    orb.kind = 'xp';
    orb.value = value;
  }

  private spawnHealPickup(x: number, y: number): void {
    const item = this.pickups.create(x, y, 'pickup_onigiri') as PickupEntity;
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

    const prevRank = this.stats.rank;
    const levelsGained = addXp(this.stats, item.value);
    item.destroy();

    if (this.stats.rank !== prevRank) {
      const rankInfo = RANK_BY_ID[this.stats.rank];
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
    if (this.phase !== 'playing') return;
    if (this.elapsedMs < this.invulnUntilMs) return;
    const enemy = enemyObj as EnemyEntity;
    if (!enemy.active) return;

    this.invulnUntilMs = this.elapsedMs + PLAYER_BASE.invulnAfterHitMs;

    // Terra — Pele de Rocha: -18% dano recebido + escudo absorvedor
    let incoming = enemy.archetype.damage;
    if (this.stats.elements.includes('terra')) {
      incoming = Math.max(1, Math.round(incoming * 0.82));
      this.nextEarthShieldMs = this.elapsedMs + PLAYER_BASE.earthShieldRechargeMs;
      if (this.stats.shield > 0) {
        const absorbed = Math.min(this.stats.shield, incoming);
        this.stats.shield -= absorbed;
        incoming -= absorbed;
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

    if (this.stats.hp <= 0) {
      this.triggerGameOver();
    }
  }

  private openNextProgressionModal(): void {
    if (this.phase !== 'playing' && this.phase !== 'levelup' && this.phase !== 'element_choice') {
      return;
    }

    if (getPendingElementChoices(this.stats) > 0) {
      const elementOptions = getAvailableElementChoices(this.stats);
      if (elementOptions.length > 0) {
        this.phase = 'element_choice';
        this.physics.world.pause();
        this.player.setVelocity(0, 0);
        this.currentElementOptions = elementOptions;
        this.refreshHud();
        this.showElementChoiceOverlay(elementOptions);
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
    const options = rollUpgradeOptions(this.skills, this.stats, 3);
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

  private selectElement(el: ElementDefinition): void {
    chooseElement(this.skills, this.stats, el.id);
    this.currentElementOptions = [];
    this.clearOverlay();

    if (this.stats.elements.length === 2) {
      const fusion = getDualFusionName(this.stats.elements[0], this.stats.elements[1]);
      if (fusion) {
        this.showBanner(`FUSÃO DUPLA DESBLOQUEADA: ${fusion.toUpperCase()}!`, '#facc15');
      }
    } else {
      this.showBanner(`ELEMENTO ${el.name.toUpperCase()} — ${el.passiveName.toUpperCase()}!`, el.hex);
    }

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
    this.saveData = recordRunResult({
      timeSec: this.elapsedMs / 1000,
      kills: this.stats.kills,
      level: this.stats.level,
    });
    this.refreshHud();
    this.showGameOverOverlay();
  }

  private showBanner(text: string, color: string): void {
    const banner = this.add
      .text(this.scale.width / 2, 74, text, {
        fontSize: '20px',
        fontStyle: 'bold',
        color,
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(150);
    this.tweens.add({
      targets: banner,
      y: 54,
      alpha: 0,
      delay: 1400,
      duration: 500,
      onComplete: () => banner.destroy(),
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
    this.timerText.setText(formatTime(this.elapsedMs / 1000));
    this.killsText.setText(`KILLS: ${this.stats.kills}`);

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
    if (this.skills.ninjutsu_fireball > 0) activeLines.push(`Fogo Nv.${this.skills.ninjutsu_fireball}`);
    if (this.skills.ninjutsu_water_wave > 0) activeLines.push(`Água Nv.${this.skills.ninjutsu_water_wave}`);
    if (this.skills.ninjutsu_earth_spikes > 0) activeLines.push(`Terra Nv.${this.skills.ninjutsu_earth_spikes}`);
    if (this.skills.ninjutsu_lightning > 0) activeLines.push(`Raio Nv.${this.skills.ninjutsu_lightning}`);
    if (this.skills.ninjutsu_wind_blade > 0) activeLines.push(`Vento Nv.${this.skills.ninjutsu_wind_blade}`);
    this.skillsHudText.setText(activeLines.join('  •  '));

    const remainingDodge = Math.max(0, this.dodgeReadyAtMs - this.elapsedMs);
    if (remainingDodge <= 0) {
      this.dodgeBtnBg.setFillStyle(0x0ea5e9, 0.85);
      this.dodgeBtnLabel.setText('ESQUIVA\n[ESPAÇO]');
    } else {
      this.dodgeBtnBg.setFillStyle(0x1e293b, 0.75);
      this.dodgeBtnLabel.setText(`${(remainingDodge / 1000).toFixed(1)}s`);
    }
  }

  private showTitleOverlay(): void {
    this.clearOverlay();
    const w = this.scale.width;
    const h = this.scale.height;

    const backdrop = this.add.rectangle(w / 2, h / 2, w, h, 0x090d14, 0.84);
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
        fontSize: '13px',
        color: '#fbbf24',
      })
      .setOrigin(0.5);

    this.registerOverlay([backdrop, title, subtitle, controls, btnBg, btnText, recordText]);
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
      const contentW = Math.max(80, cardW - pad * 2);
      const badge = this.add.text(
        cx - cardW / 2 + pad,
        cy - cardH / 2 + (compact ? 6 : 10),
        `[${i + 1}] ${el.name.toUpperCase()} • ${el.passiveName}`,
        {
          fontSize: compact ? '10px' : '11px',
          fontStyle: 'bold',
          color: el.hex,
          wordWrap: { width: contentW, useAdvancedWrap: true },
        }
      );

      const desc = this.add.text(
        cx - cardW / 2 + pad,
        badge.y + badge.height + (compact ? 3 : 7),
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

      this.registerOverlay([card, badge, desc]);
    });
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
    const vertical = w < 540 && availH >= 248;
    const gap = vertical ? 10 : 14;

    const cardW = vertical
      ? Math.min(340, w - 32)
      : Math.min(220, Math.floor((w - 32 - gap * (options.length - 1)) / options.length));
    const cardH = vertical
      ? Math.max(76, Math.min(116, Math.floor((availH - gap * (options.length - 1)) / options.length)))
      : Math.min(210, availH);

    const compact = cardH < 100 || cardW < 185;
    const totalStackH = options.length * cardH + (options.length - 1) * gap;
    const stackStartY = top + Math.max(0, (availH - totalStackH) / 2) + cardH / 2;

    options.forEach((opt, i) => {
      const cx = vertical ? w / 2 : w / 2 + (i - (options.length - 1) / 2) * (cardW + gap);
      const cy = vertical ? stackStartY + i * (cardH + gap) : top + availH / 2;

      const card = this.add
        .rectangle(cx, cy, cardW, cardH, 0x131b2b, 0.96)
        .setStrokeStyle(2.5, opt.accentColor, 0.95)
        .setInteractive({ useHandCursor: true });

      const pad = compact ? 10 : 14;
      const contentW = Math.max(80, cardW - pad * 2);
      const badge = this.add
        .text(cx - cardW / 2 + pad, cy - cardH / 2 + (compact ? 8 : 12), `[${i + 1}] ${opt.schoolLabel.toUpperCase()}`, {
          fontSize: compact ? '10px' : '11px',
          fontStyle: 'bold',
          color: '#' + opt.accentColor.toString(16).padStart(6, '0'),
        });

      const name = this.add.text(
        cx - cardW / 2 + pad,
        badge.y + badge.height + (compact ? 3 : 6),
        `${opt.name}  Nv.${opt.nextLevel}`,
        {
          fontSize: compact ? '13px' : '15px',
          fontStyle: 'bold',
          color: '#f8fafc',
          wordWrap: { width: contentW, useAdvancedWrap: true },
        }
      );

      const desc = this.add.text(
        cx - cardW / 2 + pad,
        name.y + name.height + (compact ? 4 : 8),
        opt.description,
        {
          fontSize: compact ? '11px' : '13px',
          color: '#cbd5e1',
          wordWrap: { width: contentW, useAdvancedWrap: true },
          lineSpacing: compact ? 1 : 3,
        }
      );

      card.on('pointerover', () => card.setFillStyle(0x1e293b, 1));
      card.on('pointerout', () => card.setFillStyle(0x131b2b, 0.96));
      card.on('pointerdown', () => this.selectUpgrade(opt));

      this.registerOverlay([card, badge, name, desc]);
    });
  }

  private showGameOverOverlay(): void {
    this.clearOverlay();
    const w = this.scale.width;
    const h = this.scale.height;

    const backdrop = this.add.rectangle(w / 2, h / 2, w, h, 0x090d14, 0.85);
    const heading = this.add
      .text(w / 2, h / 2 - 110, 'DERROTADO EM COMBATE', {
        fontSize: Math.min(34, Math.max(22, w * 0.05)) + 'px',
        fontStyle: 'bold',
        color: '#ef4444',
      })
      .setOrigin(0.5);

    const runSummary = this.add
      .text(
        w / 2,
        h / 2 - 42,
        `Tempo: ${formatTime(this.elapsedMs / 1000)}   •   Kills: ${this.stats.kills}   •   Nível: ${this.stats.level}`,
        {
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#f8fafc',
        }
      )
      .setOrigin(0.5);

    const bestSummary = this.add
      .text(
        w / 2,
        h / 2 - 6,
        `Recorde pessoal: ${formatTime(this.saveData.bestTimeSec)}  •  ${this.saveData.bestKills} kills  •  Nível ${this.saveData.bestLevel}`,
        {
          fontSize: '14px',
          color: '#fbbf24',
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
