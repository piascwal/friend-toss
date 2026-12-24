/* Texture de la terre (sol, rochers, îlots), peinte en style lisse : taches douces de tons voisins,
   cailloux arrondis avec leur reflet, radicelles ; pavés pour la ville. Une tuile de 2 m qui se raccorde. */
import type { Theme } from '../sim/level';
import { lighten, rng } from './pixels';
import { THEMES } from './themes';

/** Pixels par mètre de la texture de terre. */
export const SOIL_RES = 64;

const cache = new Map<Theme, HTMLCanvasElement>();

export function soilTile(theme: Theme): HTMLCanvasElement {
  const hit = cache.get(theme);
  if (hit) return hit;
  const t = THEMES[theme];
  const S = SOIL_RES * 2;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d')!;
  const r = rng(theme.length * 99 + 5);
  ctx.fillStyle = t.dirt;
  ctx.fillRect(0, 0, S, S);
  // dessine un motif aux quatre coins de la tuile, pour qu'elle se raccorde parfaitement
  const wrap = (draw: (x: number, y: number) => void, x: number, y: number) => {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) draw(x + dx, y + dy);
  };
  // taches douces, plus claires ou plus sombres
  for (let i = 0; i < 14; i++) {
    const x = r() * S;
    const y = r() * S;
    const rad = S * (0.12 + r() * 0.18);
    const col = r() < 0.5 ? t.dirtDark : lighten(t.dirt, 18);
    wrap(
      (X, Y) => {
        const g = ctx.createRadialGradient(X, Y, 0, X, Y, rad);
        g.addColorStop(0, col + '88');
        g.addColorStop(1, col + '00');
        ctx.fillStyle = g;
        ctx.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
      },
      x,
      y,
    );
  }
  if (theme === 'ville') {
    // pavés arrondis, joints sombres
    const P = S / 4;
    for (let row = 0; row < 4; row++)
      for (let col = -1; col < 4; col++) {
        const x = col * P + (row % 2) * (P / 2);
        ctx.strokeStyle = t.dirtDark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x + 2, row * P + 2, P - 4, P - 4, 6);
        ctx.stroke();
      }
  } else {
    // cailloux arrondis, ombrés, avec un point de lumière
    for (let i = 0; i < 16; i++) {
      const x = r() * S;
      const y = r() * S;
      const rx = 2 + r() * 5;
      const ry = rx * (0.6 + r() * 0.3);
      wrap(
        (X, Y) => {
          ctx.fillStyle = t.dirtDark;
          ctx.beginPath();
          ctx.ellipse(X, Y, rx, ry, r() * 0.6, 0, 7);
          ctx.fill();
          ctx.fillStyle = lighten(t.dirt, 30) + 'aa';
          ctx.beginPath();
          ctx.ellipse(X - rx * 0.25, Y - ry * 0.3, rx * 0.45, ry * 0.35, 0, 0, 7);
          ctx.fill();
        },
        x,
        y,
      );
    }
    // radicelles fines
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const x = r() * S;
      const y = r() * S;
      wrap(
        (X, Y) => {
          ctx.beginPath();
          ctx.moveTo(X, Y);
          ctx.bezierCurveTo(X + 6, Y + 6, X - 4, Y + 12, X + 3, Y + 20);
          ctx.stroke();
        },
        x,
        y,
      );
    }
  }
  cache.set(theme, c);
  return c;
}
