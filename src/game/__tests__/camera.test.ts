import { describe, expect, it } from 'vitest';
import {
  computeCameraZoom,
  computeOffscreenSpawnDistance,
  worldToScreenPosition,
} from '../camera';

describe('camera zoom & offscreen spawn helpers', () => {
  it('applies closer zoom on desktop while staying within bounds on narrow screens', () => {
    const mobileZoom = computeCameraZoom(320, 568);
    const hdZoom = computeCameraZoom(1280, 720);
    const fullHdZoom = computeCameraZoom(1920, 1080);

    expect(mobileZoom).toBe(1.25);
    expect(hdZoom).toBeGreaterThanOrEqual(1.45);
    expect(hdZoom).toBeLessThanOrEqual(1.65);
    expect(fullHdZoom).toBe(1.75);
  });

  it('spawns enemies strictly outside the zoomed visible diagonal', () => {
    const zoom = computeCameraZoom(1280, 720);
    const worldW = 1280 / zoom;
    const worldH = 720 / zoom;
    const dist = computeOffscreenSpawnDistance(worldW, worldH, 80);
    const cornerDist = Math.hypot(worldW / 2, worldH / 2);

    expect(dist).toBeGreaterThan(cornerDist + 70);
    expect(dist).toBeLessThan(Math.hypot(1280 / 2, 720 / 2) + 80);
  });

  it('maps world coordinates to screen coordinates accounting for camera zoom', () => {
    const pos = worldToScreenPosition(500, 400, 300, 250, 1.5);
    expect(pos.x).toBeCloseTo(300, 5);
    expect(pos.y).toBeCloseTo(225, 5);
  });
});
