/* Paysage de fond de chaque monde, dessiné en style lisse à pleine résolution : dégradé de ciel,
   soleil ou lune avec son halo, nuages moelleux, puis trois plans en parallaxe (lointain, milieu,
   proche) séparés par une brume légère qui donne la profondeur. Chaque monde a ses silhouettes. */
import type { Theme } from '../sim/level';
import { THEMES } from './themes';

type Ctx = CanvasRenderingContext2D;

/** Petit hasard fixe (0 à 1) tiré d'un entier. */
function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Relief doux : somme de sinus (même valeur pour un même x, quelle que soit la caméra). */
function ridge(x: number, seed: number) {
  return (
    Math.sin(x * 0.004 + seed) * 0.5 +
    Math.sin(x * 0.011 + seed * 2.3) * 0.3 +
    Math.sin(x * 0.027 + seed * 5.1) * 0.2
  );
}

/**
 * Dessine le fond sur tout l'écran (W × H px), l'horizon (le sol, y = 0 du monde) étant à `horizon` px.
 * `camX` et `camS` (position et échelle de la caméra) décalent les plans à des vitesses différentes.
 */
export function drawSky(
  ctx: Ctx,
  theme: Theme,
  W: number,
  H: number,
  camX: number,
  camS: number,
  time: number,
  horizon: number,
) {
  const t = THEMES[theme];
  const base = Math.max(horizon, H * 0.55);
  const g = ctx.createLinearGradient(0, 0, 0, base);
  g.addColorStop(0, t.sky[0]);
  g.addColorStop(0.6, t.sky[1]);
  g.addColorStop(1, t.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  const scroll = camX * camS;
  // la hauteur des plans dépend de l'écran, pas du zoom : le fond reste stable quand on zoome
  const unit = Math.min(H, W * 0.6);
  sun(ctx, theme, W, H, time);
  if (!t.night) clouds(ctx, W, H, scroll * 0.04, time, theme === 'festival' ? '#ffd6e8' : '#ffffff');
  const P = PAINTERS[theme];
  P.far(ctx, W, base, unit, scroll * 0.08, time);
  haze(ctx, W, base, unit, t.sky[2], 0.35);
  P.mid(ctx, W, base, unit, scroll * 0.2, time);
  haze(ctx, W, base, unit, t.sky[2], 0.2);
  P.near(ctx, W, base, unit, scroll * 0.42, time);
}

/** Brume : un voile de la couleur de l'horizon, plus dense en bas. */
function haze(ctx: Ctx, W: number, base: number, unit: number, col: string, k: number) {
  const g = ctx.createLinearGradient(0, base - unit * 0.5, 0, base);
  g.addColorStop(0, col + '00');
  g.addColorStop(
    1,
    col +
      Math.round(k * 255)
        .toString(16)
        .padStart(2, '0'),
  );
  ctx.fillStyle = g;
  ctx.fillRect(-20, base - unit * 0.5, W + 40, unit * 0.5 + 40);
}

/** Soleil (ou lune) avec un grand halo doux. */
function sun(ctx: Ctx, theme: Theme, W: number, H: number, time: number) {
  const night = THEMES[theme].night;
  const x = W * 0.78;
  const y = theme === 'festival' ? H * 0.46 : H * 0.17;
  const r = Math.min(W, H) * (theme === 'festival' ? 0.11 : 0.07);
  const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 5);
  glow.addColorStop(
    0,
    night
      ? 'rgba(220,215,255,0.35)'
      : theme === 'festival'
        ? 'rgba(255,190,120,0.6)'
        : 'rgba(255,250,210,0.6)',
  );
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  ctx.fillStyle = night ? '#fff6d8' : theme === 'festival' ? '#ffd49a' : '#fffbe6';
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(x - r, y - r, r * 2, r * 2);
  // la nuit, un croissant : le disque moins un rond décalé (le ciel reste visible au travers)
  if (night) ctx.arc(x + r * 0.45, y - r * 0.2, r * 0.9, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
  if (night) {
    // quelques étoiles discrètes, en haut seulement
    ctx.fillStyle = 'rgba(230,225,255,0.5)';
    for (let i = 0; i < 18; i++) {
      const sx = hash(i) * W;
      const sy = hash(i + 50) * H * 0.35;
      const tw = 0.6 + Math.sin(time * 1.5 + i) * 0.4;
      ctx.globalAlpha = tw * 0.6;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

/** Nuages moelleux : quelques boules blanches sur une ombre bleutée, qui dérivent lentement. */
function clouds(ctx: Ctx, W: number, H: number, scroll: number, time: number, col: string) {
  const span = W * 1.6;
  for (let i = 0; i < 6; i++) {
    const size = Math.min(W, H) * (0.07 + hash(i + 3) * 0.06);
    const x = ((((hash(i) * span - scroll + time * (6 + i * 2)) % span) + span) % span) - W * 0.3;
    const y = H * (0.08 + hash(i + 9) * 0.25);
    const blobs: [number, number, number][] = [
      [0, 0, 1],
      [0.9, -0.35, 1.2],
      [1.9, -0.1, 1],
      [2.6, 0.15, 0.75],
      [-0.7, 0.2, 0.7],
    ];
    for (const [c, dy] of [
      ['rgba(150,170,210,0.35)', size * 0.22],
      [col, 0],
    ] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      for (const [bx, by, br] of blobs) {
        ctx.moveTo(x + bx * size + br * size, y + by * size + dy);
        ctx.arc(x + bx * size, y + by * size + dy, br * size, 0, Math.PI * 2);
      }
      ctx.rect(x - 0.7 * size, y + dy, 3.3 * size, size * 0.7);
      ctx.fill();
    }
  }
}

/* ------------------------------------------------------------ silhouettes */

/** Remplit une crête (hauteur `h(x)` au-dessus de la base) jusqu'en bas, en dégradé vertical. */
function hill(
  ctx: Ctx,
  W: number,
  base: number,
  top: string,
  bottom: string,
  h: (x: number) => number,
  peak: number,
) {
  ctx.beginPath();
  ctx.moveTo(-20, base + 40);
  for (let x = -20; x <= W + 20; x += 6) ctx.lineTo(x, base - h(x));
  ctx.lineTo(W + 20, base + 40);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, base - peak, 0, base);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fill();
}

/** Sapin en silhouette (trois étages), pied en (x, y), haut de `h`. */
function pine(ctx: Ctx, x: number, y: number, h: number, col: string) {
  ctx.fillStyle = col;
  ctx.fillRect(x - h * 0.04, y - h * 0.15, h * 0.08, h * 0.2);
  for (let k = 0; k < 3; k++) {
    const w = h * (0.42 - k * 0.1);
    const by = y - h * 0.1 - k * h * 0.25;
    ctx.beginPath();
    ctx.moveTo(x - w, by);
    ctx.lineTo(x, by - h * 0.45);
    ctx.lineTo(x + w, by);
    ctx.fill();
  }
}

/** Arbres régulièrement posés sur une crête (mêmes arbres au même endroit quand la caméra bouge). */
function forest(
  ctx: Ctx,
  W: number,
  base: number,
  h: (x: number) => number,
  scroll: number,
  step: number,
  size: number,
  col: string,
  draw = pine,
) {
  const first = Math.floor((scroll - 40) / step);
  for (let k = first; k * step - scroll < W + 40; k++) {
    if (hash(k) < 0.25) continue;
    const x = k * step - scroll + (hash(k + 7) - 0.5) * step * 0.6;
    draw(ctx, x, base - h(x) + size * 0.08, size * (0.7 + hash(k + 3) * 0.6), col);
  }
}

/** Palmier en silhouette : tronc courbé et palmes. */
function palm(ctx: Ctx, x: number, y: number, h: number, col: string) {
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = h * 0.06;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + h * 0.2, y - h * 0.5, x + h * 0.1, y - h);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.6;
    ctx.beginPath();
    ctx.ellipse(
      x + h * 0.1 + Math.cos(a) * h * 0.25,
      y - h + Math.sin(a) * h * 0.12 + h * 0.05,
      h * 0.28,
      h * 0.06,
      a * 0.6,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

interface Painter {
  far: (ctx: Ctx, W: number, base: number, unit: number, scroll: number, time: number) => void;
  mid: (ctx: Ctx, W: number, base: number, unit: number, scroll: number, time: number) => void;
  near: (ctx: Ctx, W: number, base: number, unit: number, scroll: number, time: number) => void;
}

/** Immeubles en silhouette, fenêtres allumées au hasard. */
function skyline(
  ctx: Ctx,
  W: number,
  base: number,
  unit: number,
  scroll: number,
  step: number,
  hMax: number,
  col: string,
  lit: number,
) {
  const first = Math.floor((scroll - step) / step);
  for (let k = first; k * step - scroll < W + step; k++) {
    const x = k * step - scroll;
    const h = unit * hMax * (0.4 + hash(k) * 0.6);
    const w = step * (0.75 + hash(k + 1) * 0.2);
    ctx.fillStyle = col;
    ctx.fillRect(x, base - h, w, h + 40);
    if (!lit) continue;
    const win = Math.max(3, unit * 0.012);
    for (let wy = base - h + win * 2; wy < base - win * 2; wy += win * 2.6)
      for (let wx = x + win; wx < x + w - win * 1.5; wx += win * 2.2)
        if (hash(Math.round(wx * 3 + wy * 7)) < lit) {
          ctx.fillStyle = 'rgba(255,214,120,0.75)';
          ctx.fillRect(wx, wy, win, win * 1.3);
        }
  }
}

const PAINTERS: Record<Theme, Painter> = {
  camping: {
    far: (ctx, W, base, u, s) =>
      hill(ctx, W, base, '#8fb8c8', '#b8d8d8', (x) => u * (0.34 + ridge(x + s, 1) * 0.12), u * 0.46),
    mid: (ctx, W, base, u, s) => {
      const h = (x: number) => u * (0.16 + ridge(x + s, 4) * 0.06);
      hill(ctx, W, base, '#5f9e6e', '#7fb27e', h, u * 0.22);
      forest(ctx, W, base, h, s, u * 0.07, u * 0.12, '#4c8a5c');
    },
    near: (ctx, W, base, u, s) => {
      const h = (x: number) => u * (0.06 + Math.max(0, ridge(x + s, 9)) * 0.07);
      hill(ctx, W, base, '#3f7d4a', '#356b3f', h, u * 0.13);
      forest(ctx, W, base, h, s, u * 0.11, u * 0.17, '#2f6a3c');
    },
  },
  festival: {
    far: (ctx, W, base, u, s) =>
      hill(ctx, W, base, '#6a4a9a', '#b06aa0', (x) => u * (0.3 + ridge(x + s, 2) * 0.12), u * 0.42),
    mid: (ctx, W, base, u, s, time) => {
      // projecteurs de la scène : de grands faisceaux qui balaient le ciel
      for (let i = 0; i < 3; i++) {
        const x = (((((i * 0.37 + 0.2) * W * 1.5 - s) % (W * 1.5)) + W * 1.5) % (W * 1.5)) - W * 0.25;
        const a = Math.sin(time * 0.6 + i * 2) * 0.35;
        const g = ctx.createLinearGradient(x, base, x, base - u * 0.9);
        g.addColorStop(0, 'rgba(255,240,200,0.22)');
        g.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, base - u * 0.2);
        ctx.lineTo(x + Math.sin(a - 0.1) * u, base - u * 0.2 - Math.cos(a - 0.1) * u);
        ctx.lineTo(x + Math.sin(a + 0.1) * u, base - u * 0.2 - Math.cos(a + 0.1) * u);
        ctx.fill();
      }
      const h = (x: number) => u * (0.1 + ridge(x + s, 5) * 0.03);
      hill(ctx, W, base, '#5a3a78', '#6a4482', h, u * 0.14);
      // chapiteaux rayés, avec leur fanion
      const step = u * 0.55;
      for (let k = Math.floor((s - step) / step); k * step - s < W + step; k++) {
        if (hash(k) < 0.35) continue;
        const x = k * step - s + (hash(k + 5) - 0.5) * step * 0.4;
        const w = u * (0.07 + hash(k + 2) * 0.05);
        const foot = base - h(x) + 4;
        const wall = foot - w * 0.7;
        const tip = wall - w * 0.9;
        // murs à rayures verticales
        for (let st = 0; st < 6; st++) {
          ctx.fillStyle = st % 2 ? '#9a4a78' : '#c77a9a';
          ctx.fillRect(x - w + (st * w) / 3, wall, w / 3 + 0.5, foot - wall);
        }
        // toit pointu, rayé en éventail
        for (let st = 0; st < 6; st++) {
          ctx.fillStyle = st % 2 ? '#8a3c6c' : '#b86a8e';
          ctx.beginPath();
          ctx.moveTo(x, tip);
          ctx.lineTo(x - w + (st * w) / 3, wall);
          ctx.lineTo(x - w + ((st + 1) * w) / 3, wall);
          ctx.fill();
        }
        ctx.strokeStyle = '#5a2a50';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, tip);
        ctx.lineTo(x, tip - w * 0.35);
        ctx.stroke();
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath();
        ctx.moveTo(x, tip - w * 0.35);
        ctx.lineTo(x + w * 0.3, tip - w * 0.27);
        ctx.lineTo(x, tip - w * 0.19);
        ctx.fill();
      }
    },
    near: (ctx, W, base, u, s) =>
      hill(
        ctx,
        W,
        base,
        '#3e2858',
        '#33204a',
        (x) => u * (0.05 + Math.max(0, ridge(x + s, 7)) * 0.05),
        u * 0.1,
      ),
  },
  montagne: {
    far: (ctx, W, base, u, s) => {
      const h = (x: number) =>
        u * (0.42 + Math.abs((((x + s) / (u * 0.55)) % 2) - 1) * -0.2 + ridge(x + s, 3) * 0.08);
      hill(ctx, W, base, '#c6d6ea', '#e4eef8', h, u * 0.6);
      // neige des sommets
      ctx.save();
      ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 6) ctx.lineTo(x, base - h(x));
      ctx.lineTo(W + 20, base - u * 0.33);
      ctx.lineTo(-20, base - u * 0.33);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill();
      ctx.restore();
    },
    mid: (ctx, W, base, u, s) => {
      const h = (x: number) => u * (0.2 + ridge(x + s, 6) * 0.08);
      hill(ctx, W, base, '#93a9c0', '#b2c3d4', h, u * 0.3);
      forest(ctx, W, base, h, s, u * 0.06, u * 0.1, '#6f8aa0');
    },
    near: (ctx, W, base, u, s) => {
      const h = (x: number) => u * (0.07 + Math.max(0, ridge(x + s, 8)) * 0.06);
      hill(ctx, W, base, '#e8f2fb', '#d2e2f0', h, u * 0.13);
      forest(ctx, W, base, h, s, u * 0.12, u * 0.17, '#4f6e80');
    },
  },
  plage: {
    far: (ctx, W, base, u, s, time) => {
      // la mer, jusqu'à l'horizon, avec ses reflets qui scintillent
      const sea = base - u * 0.2;
      const g = ctx.createLinearGradient(0, sea, 0, base);
      g.addColorStop(0, '#2a9fd8');
      g.addColorStop(1, '#7fd3e8');
      ctx.fillStyle = g;
      ctx.fillRect(-20, sea, W + 40, base - sea + 40);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < 40; i++) {
        const x =
          ((((hash(i) * W * 1.2 - s * 0.5 + Math.sin(time + i) * 6) % (W * 1.2)) + W * 1.2) % (W * 1.2)) -
          W * 0.1;
        const y = sea + 6 + hash(i + 40) * (base - sea - 10);
        ctx.fillRect(x, y, 10 + hash(i + 80) * 18, 2);
      }
      // îles au loin
      hill(
        ctx,
        W,
        sea + 2,
        '#5fa8c8',
        '#7fc0d8',
        (x) => u * Math.max(0, ridge(x + s, 2) * 0.12 - 0.02),
        u * 0.1,
      );
    },
    mid: (ctx, W, base, u, s) => {
      const h = (x: number) => u * (0.05 + Math.max(0, ridge(x + s, 5)) * 0.04);
      hill(ctx, W, base, '#f0d08a', '#e2bd72', h, u * 0.09);
      forest(ctx, W, base, h, s, u * 0.34, u * 0.13, '#4f9a7a', palm);
    },
    near: (ctx, W, base, u, s) =>
      hill(
        ctx,
        W,
        base,
        '#e8c477',
        '#d9b066',
        (x) => u * (0.03 + Math.max(0, ridge(x + s, 9)) * 0.03),
        u * 0.06,
      ),
  },
  ville: {
    far: (ctx, W, base, u, s) => skyline(ctx, W, base, u, s, u * 0.09, 0.55, '#2a2160', 0.05),
    mid: (ctx, W, base, u, s) => skyline(ctx, W, base, u, s, u * 0.13, 0.4, '#211a4c', 0.12),
    near: (ctx, W, base, u, s) => skyline(ctx, W, base, u, s, u * 0.18, 0.18, '#17123a', 0.03),
  },
};
