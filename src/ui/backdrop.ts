/* Décor vivant derrière l'écran titre : le ciel, les collines et le sol du camping, comme en jeu
   (mêmes dessins), avec les nuages qui dérivent lentement. */
import { drawSky, SKY_DIV } from '../render/sky';
import { GROUND_TEX, groundTile } from '../render/textures';
import { THEMES } from '../render/themes';

/** Hauteur de l'horizon (part de l'écran) : le sol occupe le bas. */
export const HORIZON = 0.8;

/** Peint le décor dans `cv` tant qu'il est affiché ; s'arrête seul quand il quitte la page. */
export function animateBackdrop(cv: HTMLCanvasElement) {
  const ctx = cv.getContext('2d')!;
  const t0 = performance.now();
  const frame = (now: number) => {
    if (!cv.isConnected) return;
    const w = Math.ceil(cv.clientWidth / SKY_DIV);
    const h = Math.ceil(cv.clientHeight / SKY_DIV);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    const time = (now - t0) / 1000;
    const horizon = Math.round(h * HORIZON);
    drawSky(ctx, 'camping', w, h, time * 0.4, time, horizon);
    paintGround(ctx, w, h, horizon);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Terre détaillée sous une épaisse bande d'herbe, comme le sol des niveaux. */
function paintGround(ctx: CanvasRenderingContext2D, w: number, h: number, horizon: number) {
  const art = THEMES.camping;
  const pat = ctx.createPattern(groundTile('camping'), 'repeat')!;
  // une tuile de 2 m fait ~44 px de ce petit canevas : même grain qu'en jeu à l'écran
  const k = 44 / (GROUND_TEX * 2);
  pat.setTransform(new DOMMatrix([k, 0, 0, k, 0, horizon]));
  ctx.fillStyle = pat;
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(0, horizon + 4, w, 2);
  ctx.fillStyle = art.top;
  ctx.fillRect(0, horizon - 3, w, 7);
  ctx.fillStyle = art.topLight;
  ctx.fillRect(0, horizon - 3, w, 2);
}
