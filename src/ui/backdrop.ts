/* Décors peints des menus, avec les mêmes dessins qu'en jeu : le paysage animé derrière l'écran titre,
   et un paysage fixe par monde sur la carte. */
import type { Theme } from '../sim/level';
import { drawSky } from '../render/sky';
import { SOIL_RES, soilTile } from '../render/textures';
import { THEMES } from '../render/themes';

/** Hauteur de l'horizon (part de l'écran) sur l'écran titre : le sol occupe le bas. */
export const HORIZON = 0.8;

/**
 * Peint dans `cv` le paysage d'un monde (ciel, plans lointains, sol), à sa taille affichée.
 * `scroll` fait défiler les plans, `time` anime nuages et lumières.
 */
export function paintScene(cv: HTMLCanvasElement, theme: Theme, horizon: number, time = 0, scroll = 0) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = cv.clientWidth;
  const H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const y = Math.round(H * horizon);
  drawSky(ctx, theme, W, H, scroll, 1, time, y);
  paintGround(ctx, theme, W, H, y);
}

/** Écran titre : le camping, qui défile doucement tant que l'écran est affiché. */
export function animateBackdrop(cv: HTMLCanvasElement) {
  const t0 = performance.now();
  const frame = (now: number) => {
    if (!cv.isConnected) return;
    const time = (now - t0) / 1000;
    paintScene(cv, 'camping', HORIZON, time, time * 8);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Terre sous une épaisse bande (herbe, neige, sable, trottoir), comme le sol des niveaux. */
function paintGround(ctx: CanvasRenderingContext2D, theme: Theme, W: number, H: number, horizon: number) {
  const art = THEMES[theme];
  const pat = ctx.createPattern(soilTile(theme), 'repeat')!;
  const k = 40 / SOIL_RES;
  pat.setTransform(new DOMMatrix([k, 0, 0, k, 0, horizon]));
  ctx.fillStyle = pat;
  ctx.fillRect(0, horizon, W, H - horizon);
  ctx.fillStyle = 'rgba(20,10,5,0.5)';
  ctx.fillRect(0, horizon + 8, W, 4);
  ctx.fillStyle = art.top;
  ctx.fillRect(0, horizon - 6, W, 14);
  ctx.fillStyle = art.topLight;
  ctx.fillRect(0, horizon - 6, W, 4);
}
