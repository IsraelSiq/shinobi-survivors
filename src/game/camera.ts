export interface CameraZoomConfig {
  minZoom: number;
  maxZoom: number;
  minViewportDim: number;
  maxViewportDim: number;
}

export const DEFAULT_CAMERA_ZOOM_CONFIG: Readonly<CameraZoomConfig> = {
  minZoom: 1.25,
  maxZoom: 1.75,
  minViewportDim: 360,
  maxViewportDim: 1080,
};

/**
 * Computes a closer camera zoom so the shinobi, enemies, and attacks read clearly
 * on both desktop monitors and narrower viewports without shrinking the arena too far.
 */
export function computeCameraZoom(
  viewportWidth: number,
  viewportHeight: number,
  config: Readonly<CameraZoomConfig> = DEFAULT_CAMERA_ZOOM_CONFIG
): number {
  const minDim = Math.max(1, Math.min(viewportWidth, viewportHeight));
  const span = Math.max(1, config.maxViewportDim - config.minViewportDim);
  const t = Math.max(0, Math.min(1, (minDim - config.minViewportDim) / span));
  const raw = config.minZoom + t * (config.maxZoom - config.minZoom);
  return Math.round(raw * 100) / 100;
}

/**
 * Returns a spawn radius from the camera center that is always strictly outside
 * the visible zoomed viewport (diagonal half-extent + margin), avoiding pop-in
 * while keeping enemies close enough to enter combat promptly.
 */
export function computeOffscreenSpawnDistance(
  worldViewWidth: number,
  worldViewHeight: number,
  margin = 80
): number {
  const halfW = Math.max(0, worldViewWidth) * 0.5;
  const halfH = Math.max(0, worldViewHeight) * 0.5;
  return Math.ceil(Math.hypot(halfW, halfH) + Math.max(0, margin));
}

/**
 * Converts a world coordinate to screen-space pixels given the zoomed camera's worldView and zoom.
 */
export function worldToScreenPosition(
  worldX: number,
  worldY: number,
  worldViewX: number,
  worldViewY: number,
  zoom: number
): { x: number; y: number } {
  return {
    x: (worldX - worldViewX) * zoom,
    y: (worldY - worldViewY) * zoom,
  };
}
