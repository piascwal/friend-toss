/* Décor vivant derrière l'écran titre : le paysage et le sol du camping, comme en jeu (mêmes dessins),
   avec les nuages et les plans qui défilent lentement. */
import { drawSky } from '../render/sky';
import { SOIL_RES, soilTile } from '../render/textures';
import { THEMES } from '../render/themes';

/** Hauteur de l'horizon (part de l'écran) : le sol occupe le bas. */
export const HORIZON = 0.8;

/** Peint le décor dans `cv` tant qu'il est affiché ; s'arrête seul quand il quitte la page. */
export function animateBackdrop(cv: HTMLCanvasElement) {
  const ctx = cv.getContext('2d')!;
  const t0 = performance.now();
  const frame = (now: number) => {
    if (!cv.isConnected) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = cv.clientWidth;
    const H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const time = (now - t0) / 1000;
    const horizon = Math.round(H * HORIZON);
    drawSky(ctx, 'camping', W, H, time * 8, 1, time, horizon);
    paintGround(ctx, W, H, horizon);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Terre sous une épaisse bande d'herbe, comme le sol des niveaux. */
function paintGround(ctx: CanvasRenderingContext2D, W: number, H: number, horizon: number) {
  const art = THEMES.camping;
  const pat = ctx.createPattern(soilTile('camping'), 'repeat')!;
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
