import Phaser from 'phaser';

export function registerGameTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('player_shinobi')) return;

  createGroundTile(scene);
  createPlayerTexture(scene);
  createBanditTexture(scene);
  createKunoichiTexture(scene);
  createSamuraiTexture(scene);
  createOniBossTexture(scene);
  createKunaiTexture(scene);
  createFireballTexture(scene);
  createWaterWaveTexture(scene);
  createWindBladeTexture(scene);
  createXpOrbTexture(scene, 'xp_small', 0x38bdf8, 0xe0f2fe, 12);
  createXpOrbTexture(scene, 'xp_large', 0xfacc15, 0xfef9c3, 18);
  createHealTexture(scene);
  createSmokeTexture(scene);
  createEventPillarTexture(scene);
  createNinjaHoundTexture(scene);
  createGrannyCatTexture(scene);
  createRogueCloakTexture(scene);
  createSealedScrollTexture(scene);
  createSummonToadTexture(scene);
  createSummonSerpentTexture(scene);
  createLogBombTexture(scene);
  createIceShardTexture(scene);
  createScorchOrbTexture(scene);
  createPlasmaBoltTexture(scene);
}

function createGroundTile(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  const size = 128;
  g.fillStyle(0x131922, 1);
  g.fillRect(0, 0, size, size);

  g.lineStyle(1, 0x1e293b, 0.85);
  g.strokeRect(0, 0, size, size);
  g.lineStyle(1, 0x1a2332, 0.55);
  g.lineBetween(size / 2, 0, size / 2, size);
  g.lineBetween(0, size / 2, size, size / 2);

  g.fillStyle(0x233044, 0.5);
  g.fillCircle(24, 28, 2);
  g.fillCircle(96, 84, 2.5);
  g.fillCircle(44, 104, 1.5);

  g.generateTexture('arena_tile', size, size);
  g.destroy();
}

function createPlayerTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  const s = 44;
  const cx = s / 2;
  const cy = s / 2;

  // Shadow
  g.fillStyle(0x000000, 0.35);
  g.fillEllipse(cx, cy + 16, 26, 10);

  // Flowing red scarf tail
  g.fillStyle(0xef4444, 1);
  g.fillTriangle(cx - 8, cy + 2, cx - 20, cy + 10, cx - 12, cy + 14);

  // Shinobi cloak body
  g.fillStyle(0x1e3a5f, 1);
  g.fillRoundedRect(cx - 12, cy - 10, 24, 24, 8);
  g.lineStyle(2, 0x60a5fa, 0.9);
  g.strokeRoundedRect(cx - 12, cy - 10, 24, 24, 8);

  // Headband (red with steel plate)
  g.fillStyle(0xef4444, 1);
  g.fillRect(cx - 12, cy - 8, 24, 6);
  g.fillStyle(0xcbd5e1, 1);
  g.fillRoundedRect(cx - 6, cy - 8, 12, 6, 2);

  // Glowing eyes
  g.fillStyle(0xfef08a, 1);
  g.fillCircle(cx - 4, cy + 2, 2.2);
  g.fillCircle(cx + 4, cy + 2, 2.2);

  g.generateTexture('player_shinobi', s, s);
  g.destroy();
}

function createBanditTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  const s = 34;
  const cx = s / 2;
  const cy = s / 2;

  g.fillStyle(0x7f1d1d, 1);
  g.fillCircle(cx, cy, 13);
  g.lineStyle(2, 0xf87171, 0.9);
  g.strokeCircle(cx, cy, 13);

  g.fillStyle(0x1f2937, 1);
  g.fillRect(cx - 10, cy - 4, 20, 6);
  g.fillStyle(0xfef2f2, 1);
  g.fillCircle(cx - 4, cy - 1, 2);
  g.fillCircle(cx + 4, cy - 1, 2);

  g.generateTexture('enemy_bandit', s, s);
  g.destroy();
}

function createKunoichiTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  const s = 32;
  const cx = s / 2;
  const cy = s / 2;

  g.fillStyle(0x581c87, 1);
  g.fillTriangle(cx, 3, s - 4, s - 5, 4, s - 5);
  g.lineStyle(2, 0xc084fc, 0.95);
  g.strokeTriangle(cx, 3, s - 4, s - 5, 4, s - 5);

  g.fillStyle(0xfde047, 1);
  g.fillCircle(cx - 3, cy + 2, 1.8);
  g.fillCircle(cx + 3, cy + 2, 1.8);

  g.generateTexture('enemy_kunoichi', s, s);
  g.destroy();
}

function createSamuraiTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  const s = 44;
  const cx = s / 2;
  const cy = s / 2;

  g.fillStyle(0x334155, 1);
  g.fillRoundedRect(cx - 16, cy - 14, 32, 28, 6);
  g.lineStyle(2.5, 0xf59e0b, 0.95);
  g.strokeRoundedRect(cx - 16, cy - 14, 32, 28, 6);

  // Helmet horns
  g.fillStyle(0xfbbf24, 1);
  g.fillTriangle(cx - 12, cy - 12, cx - 18, cy - 20, cx - 5, cy - 14);
  g.fillTriangle(cx + 12, cy - 12, cx + 18, cy - 20, cx + 5, cy - 14);

  g.fillStyle(0xef4444, 1);
  g.fillRect(cx - 8, cy - 2, 16, 4);

  g.generateTexture('enemy_samurai', s, s);
  g.destroy();
}

function createOniBossTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  const s = 68;
  const cx = s / 2;
  const cy = s / 2;

  g.fillStyle(0x991b1b, 1);
  g.fillCircle(cx, cy + 2, 26);
  g.lineStyle(3.5, 0xfbbf24, 1);
  g.strokeCircle(cx, cy + 2, 26);

  // Oni horns
  g.fillStyle(0xfef08a, 1);
  g.fillTriangle(cx - 14, cy - 16, cx - 24, cy - 32, cx - 5, cy - 22);
  g.fillTriangle(cx + 14, cy - 16, cx + 24, cy - 32, cx + 5, cy - 22);

  // Angry eyes
  g.fillStyle(0xfef08a, 1);
  g.fillCircle(cx - 9, cy - 2, 4);
  g.fillCircle(cx + 9, cy - 2, 4);
  g.fillStyle(0x0f172a, 1);
  g.fillRect(cx - 12, cy + 10, 24, 5);

  g.generateTexture('enemy_oni_boss', s, s);
  g.destroy();
}

function createKunaiTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xe2e8f0, 1);
  g.fillTriangle(24, 8, 8, 2, 8, 14);
  g.fillStyle(0x475569, 1);
  g.fillRect(2, 6, 7, 4);
  g.lineStyle(1.5, 0xef4444, 1);
  g.strokeCircle(3, 8, 2.5);
  g.generateTexture('proj_kunai', 26, 16);
  g.destroy();
}

function createFireballTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xf97316, 0.9);
  g.fillCircle(14, 14, 12);
  g.fillStyle(0xfef08a, 1);
  g.fillCircle(14, 14, 6);
  g.generateTexture('proj_fireball', 28, 28);
  g.destroy();
}

function createWaterWaveTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0x0ea5e9, 0.88);
  g.fillRoundedRect(2, 3, 24, 30, 10);
  g.lineStyle(2.5, 0xbae6fd, 0.95);
  g.strokeRoundedRect(2, 3, 24, 30, 10);
  g.fillStyle(0xe0f2fe, 0.8);
  g.fillCircle(17, 12, 4);
  g.fillCircle(19, 24, 3);
  g.generateTexture('proj_water_wave', 28, 36);
  g.destroy();
}

function createWindBladeTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0x2dd4bf, 0.92);
  g.fillTriangle(30, 12, 4, 2, 12, 12);
  g.fillTriangle(30, 12, 4, 22, 12, 12);
  g.lineStyle(2, 0xccfbf1, 1);
  g.lineBetween(10, 12, 28, 12);
  g.generateTexture('proj_wind_blade', 32, 24);
  g.destroy();
}

function createXpOrbTexture(
  scene: Phaser.Scene,
  key: string,
  outer: number,
  inner: number,
  size: number
): void {
  const g = scene.add.graphics();
  const c = size / 2;
  g.fillStyle(outer, 0.95);
  g.fillCircle(c, c, c - 1);
  g.fillStyle(inner, 1);
  g.fillCircle(c - 1, c - 1, Math.max(2, c * 0.42));
  g.generateTexture(key, size, size);
  g.destroy();
}

function createHealTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xf8fafc, 1);
  g.fillTriangle(12, 2, 22, 20, 2, 20);
  g.fillStyle(0x16a34a, 1);
  g.fillRect(8, 14, 8, 6);
  g.lineStyle(1.5, 0x22c55e, 1);
  g.strokeTriangle(12, 2, 22, 20, 2, 20);
  g.generateTexture('pickup_onigiri', 24, 24);
  g.destroy();
}

function createSmokeTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xe2e8f0, 0.7);
  g.fillCircle(10, 10, 9);
  g.generateTexture('fx_smoke', 20, 20);
  g.destroy();
}

function createEventPillarTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0x4c1d95, 1);
  g.fillRoundedRect(6, 4, 24, 36, 5);
  g.lineStyle(2.5, 0xc084fc, 1);
  g.strokeRoundedRect(6, 4, 24, 36, 5);
  g.fillStyle(0xfef08a, 0.95);
  g.fillCircle(18, 16, 4);
  g.fillRect(15, 23, 6, 10);
  g.generateTexture('evt_pillar', 36, 44);
  g.destroy();
}

function createNinjaHoundTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0x38bdf8, 1);
  g.fillEllipse(18, 19, 24, 16);
  g.fillTriangle(8, 12, 14, 3, 17, 13);
  g.fillTriangle(28, 12, 22, 3, 19, 13);
  g.fillStyle(0xef4444, 1);
  g.fillRect(10, 14, 16, 4);
  g.fillStyle(0xf8fafc, 1);
  g.fillCircle(14, 19, 2);
  g.fillCircle(22, 19, 2);
  g.generateTexture('evt_hound', 36, 32);
  g.destroy();
}

function createGrannyCatTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xfbbf24, 1);
  g.fillCircle(16, 18, 11);
  g.fillTriangle(7, 13, 10, 3, 15, 10);
  g.fillTriangle(25, 13, 22, 3, 17, 10);
  g.fillStyle(0xef4444, 1);
  g.fillRect(9, 24, 14, 3);
  g.fillStyle(0x0f172a, 1);
  g.fillCircle(12, 17, 2);
  g.fillCircle(20, 17, 2);
  g.generateTexture('evt_cat', 32, 32);
  g.destroy();
}

function createRogueCloakTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  const s = 54;
  const cx = s / 2;
  const cy = s / 2;
  g.fillStyle(0x111827, 1);
  g.fillRoundedRect(cx - 18, cy - 18, 36, 36, 10);
  g.lineStyle(3, 0xef4444, 1);
  g.strokeRoundedRect(cx - 18, cy - 18, 36, 36, 10);
  g.fillStyle(0xdc2626, 1);
  g.fillCircle(cx - 8, cy + 7, 4);
  g.fillCircle(cx + 8, cy + 7, 4);
  g.fillStyle(0xfef08a, 1);
  g.fillCircle(cx - 6, cy - 4, 3);
  g.fillCircle(cx + 6, cy - 4, 3);
  g.generateTexture('evt_rogue', s, s);
  g.destroy();
}

function createSealedScrollTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xfef3c7, 1);
  g.fillRoundedRect(5, 8, 22, 14, 3);
  g.fillStyle(0xd97706, 1);
  g.fillRect(3, 6, 4, 18);
  g.fillRect(25, 6, 4, 18);
  g.fillStyle(0xe11d48, 1);
  g.fillRect(14, 8, 4, 14);
  g.generateTexture('pickup_sealed_scroll', 32, 30);
  g.destroy();
}

function createSummonToadTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0x10b981, 1);
  g.fillEllipse(18, 20, 26, 20);
  g.lineStyle(2, 0x6ee7b7, 1);
  g.strokeEllipse(18, 20, 26, 20);
  g.fillStyle(0xfef08a, 1);
  g.fillCircle(12, 12, 4);
  g.fillCircle(24, 12, 4);
  g.fillStyle(0x0f172a, 1);
  g.fillCircle(12, 12, 2);
  g.fillCircle(24, 12, 2);
  g.generateTexture('summon_toad', 36, 34);
  g.destroy();
}

function createSummonSerpentTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0x7c3aed, 1);
  g.fillEllipse(18, 16, 28, 16);
  g.lineStyle(2, 0xc4b5fd, 1);
  g.strokeEllipse(18, 16, 28, 16);
  g.fillStyle(0x4ade80, 1);
  g.fillCircle(25, 13, 2.5);
  g.fillCircle(25, 19, 2.5);
  g.generateTexture('summon_serpent', 36, 32);
  g.destroy();
}

function createLogBombTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0x92400e, 1);
  g.fillRoundedRect(4, 8, 24, 14, 4);
  g.lineStyle(2, 0xd97706, 1);
  g.strokeRoundedRect(4, 8, 24, 14, 4);
  g.fillStyle(0xfef2f2, 1);
  g.fillRect(13, 6, 6, 18);
  g.fillStyle(0xef4444, 1);
  g.fillCircle(16, 15, 2.5);
  g.generateTexture('fx_log_bomb', 32, 30);
  g.destroy();
}

function createIceShardTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xbae6fd, 1);
  g.fillTriangle(26, 8, 2, 2, 2, 14);
  g.lineStyle(1.5, 0x38bdf8, 1);
  g.strokeTriangle(26, 8, 2, 2, 2, 14);
  g.generateTexture('proj_ice_shard', 28, 16);
  g.destroy();
}

function createScorchOrbTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xf97316, 0.9);
  g.fillCircle(12, 12, 11);
  g.fillStyle(0xfef08a, 1);
  g.fillCircle(12, 12, 6);
  g.generateTexture('proj_scorch_orb', 24, 24);
  g.destroy();
}

function createPlasmaBoltTexture(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xe879f9, 0.95);
  g.fillRoundedRect(2, 3, 28, 10, 5);
  g.fillStyle(0xfef9c3, 1);
  g.fillRoundedRect(6, 5, 20, 6, 3);
  g.generateTexture('proj_plasma_bolt', 32, 16);
  g.destroy();
}
