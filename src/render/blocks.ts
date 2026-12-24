/* Modules de construction dessinés en style cartoon lisse : formes bien arrondies, contour épais de la
   couleur du matériau, volume (lumière en haut, ombre en bas, liseré clair tout autour) et matière
   lisible d'un coup d'œil : veines et nœuds du bois, facettes de la pierre, reflets de la glace,
   métal brossé et boulons. Chaque image est peinte une fois, à haute résolution, puis réutilisée. */
import { FRAME, type Mat, type Shape } from '../sim/defs';
import { rng } from './pixels';

/** Pixels par mètre des images de modules (lissées à l'affichage). */
const RES = 72;

interface Look {
  /** Clair (haut), base, sombre (bas), contour. */
  light: string;
  base: string;
  dark: string;
  line: string;
  alpha?: number;
}

const LOOKS: Partial<Record<Mat, Look>> = {
  wood: { light: '#f7c77e', base: '#d9913f', dark: '#a85f22', line: '#5a2d0c' },
  ice: { light: '#e9fbff', base: '#9fe2f6', dark: '#5fb6dc', line: '#2b7fae', alpha: 0.82 },
  stone: { light: '#dad6cf', base: '#a8a39b', dark: '#77726b', line: '#3d3934' },
  metal: { light: '#f2f6fa', base: '#a9b5c2', dark: '#6b7786', line: '#2b333d' },
};

const cache = new Map<string, HTMLCanvasElement>();

function surface(W: number, H: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(4, Math.round(W));
  c.height = Math.max(4, Math.round(H));
  return { c, ctx: c.getContext('2d')! };
}

/** Image d'un module de `w` × `h` mètres, abîmé selon `stage` (0 à 2), éventuellement gelé. */
export function blockTexture(
  mat: Mat,
  w: number,
  h: number,
  shape: Shape,
  stage: number,
  frozen: boolean,
): HTMLCanvasElement {
  const key = `${mat}|${w.toFixed(2)}|${h.toFixed(2)}|${shape}|${stage}|${frozen}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = Math.round(w * RES);
  const H = Math.round(h * RES);
  const { c, ctx } = surface(W, H);
  const look = LOOKS[mat] ?? LOOKS.wood!;
  const lw = Math.max(3, Math.min(7, Math.min(W, H) * 0.09));
  const r = rng(Math.round(w * 977 + h * 131) + mat.length * 7 + shape.length);
  const path = () => outline(ctx, shape, W, H, lw / 2);
  ctx.save();
  path();
  ctx.clip('evenodd');
  ctx.globalAlpha = look.alpha ?? 1;
  // fond : dégradé du clair (haut) au sombre (bas)
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, look.light);
  g.addColorStop(0.35, look.base);
  g.addColorStop(1, look.dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  matter(ctx, mat, shape, W, H, look, r);
  // volume : liseré clair tout autour, reflet en haut, ombre en bas
  ctx.lineWidth = lw * 2.2;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  path();
  ctx.stroke();
  const v = ctx.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, 'rgba(255,255,255,0.35)');
  v.addColorStop(0.18, 'rgba(255,255,255,0)');
  v.addColorStop(0.75, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  if (stage > 0) cracks(ctx, W, H, stage, r);
  if (frozen) frost(ctx, W, H, r);
  ctx.restore();
  // contour épais, de la couleur sombre du matériau
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = look.line;
  path();
  ctx.stroke();
  cache.set(key, c);
  return c;
}

/** Trace la forme (inset de `m` px) : rectangle très arrondi, rond, triangle arrondi ou cadre creux. */
function outline(ctx: CanvasRenderingContext2D, shape: Shape, W: number, H: number, m: number) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.ellipse(W / 2, H / 2, W / 2 - m, H / 2 - m, 0, 0, Math.PI * 2);
    return;
  }
  if (shape === 'triangle') {
    const rr = Math.min(W, H) * 0.12;
    ctx.moveTo(W / 2, m);
    ctx.arcTo(W - m, H - m, m, H - m, rr);
    ctx.arcTo(m, H - m, W / 2, m, rr);
    ctx.arcTo(W / 2, m, W - m, H - m, rr);
    ctx.closePath();
    return;
  }
  const rad = Math.min(W, H) * 0.24;
  ctx.roundRect(m, m, W - 2 * m, H - 2 * m, rad);
  if (shape === 'frame') {
    const t = Math.min(W, H) * FRAME;
    ctx.roundRect(t, t, W - 2 * t, H - 2 * t, Math.max(2, rad - t));
  }
}

/** La matière, peinte dans la forme. */
function matter(
  ctx: CanvasRenderingContext2D,
  mat: Mat,
  shape: Shape,
  W: number,
  H: number,
  look: Look,
  r: () => number,
) {
  const S = Math.min(W, H);
  if (mat === 'wood') {
    if (shape === 'circle') {
      // bout de rondin : cernes concentriques
      ctx.strokeStyle = 'rgba(122,62,18,0.45)';
      ctx.lineWidth = Math.max(1.5, S * 0.025);
      for (let k = 0.2; k < 0.95; k += 0.16) {
        ctx.beginPath();
        ctx.ellipse(
          W / 2 + (r() - 0.5) * 3,
          H / 2 + (r() - 0.5) * 3,
          (W / 2) * k,
          (H / 2) * k,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      return;
    }
    // veines ondulées dans le sens de la longueur, et un ou deux nœuds
    const vertical = H > W * 1.15;
    const L = vertical ? H : W;
    const n = Math.max(2, Math.round(S / 9));
    ctx.lineWidth = Math.max(1.2, S * 0.03);
    for (let i = 0; i < n; i++) {
      const across = ((i + 0.5) / n) * S + (r() - 0.5) * 4;
      const amp = S * (0.03 + r() * 0.05);
      const ph = r() * 6;
      ctx.strokeStyle = r() < 0.5 ? 'rgba(122,62,18,0.42)' : 'rgba(255,220,160,0.35)';
      ctx.beginPath();
      for (let u = 0; u <= L; u += 6) {
        const a = across + Math.sin(u / (L * 0.18) + ph) * amp;
        if (vertical) ctx.lineTo(a, u);
        else ctx.lineTo(u, a);
      }
      ctx.stroke();
    }
    const knots = L > S * 2.5 ? 1 + Math.floor(r() * 2) : r() < 0.4 ? 1 : 0;
    for (let k = 0; k < knots; k++) {
      const u = L * (0.2 + r() * 0.6);
      const a = S * (0.3 + r() * 0.4);
      const [x, y] = vertical ? [a, u] : [u, a];
      for (let ring = 3; ring >= 1; ring--) {
        ctx.fillStyle = ring === 1 ? '#6e3a12' : `rgba(122,62,18,${0.18 * ring})`;
        ctx.beginPath();
        ctx.ellipse(
          x,
          y,
          S * 0.05 * ring * (vertical ? 0.8 : 1.6),
          S * 0.05 * ring * (vertical ? 1.6 : 0.8),
          0,
          0,
          7,
        );
        ctx.fill();
      }
    }
    return;
  }
  if (mat === 'stone') {
    // facettes claires et sombres, éclats et piqûres
    for (let i = 0; i < 6 + (W * H) / 4000; i++) {
      const x = r() * W;
      const y = r() * H;
      const s = S * (0.18 + r() * 0.3);
      ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(40,36,32,0.12)';
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + r() * 0.5;
        ctx.lineTo(x + Math.cos(a) * s * (0.6 + r() * 0.4), y + Math.sin(a) * s * (0.6 + r() * 0.4));
      }
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(40,36,32,0.25)';
    for (let i = 0; i < (W * H) / 220; i++) ctx.fillRect(r() * W, r() * H, 1.6, 1.6);
    return;
  }
  if (mat === 'ice') {
    // reflets en biais et petites bulles
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (const [k, t] of [
      [0.22, 0.12],
      [0.36, 0.05],
    ] as const) {
      const x0 = W * k;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + S * t * 4, 0);
      ctx.lineTo(x0 + S * t * 4 - H * 0.6, H);
      ctx.lineTo(x0 - H * 0.6, H);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < (W * H) / 1800; i++) {
      ctx.beginPath();
      ctx.arc(r() * W, r() * H, 1.5 + r() * 2.5, 0, 7);
      ctx.stroke();
    }
    return;
  }
  // métal brossé : fines rayures, bande de reflet, boulons
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  const horiz = W >= H;
  for (let i = 0; i < (horiz ? H : W); i += 3) {
    if (horiz) ctx.fillRect(0, i, W, 1);
    else ctx.fillRect(i, 0, 1, H);
  }
  const band = ctx.createLinearGradient(0, 0, 0, H);
  band.addColorStop(0.15, 'rgba(255,255,255,0)');
  band.addColorStop(0.28, 'rgba(255,255,255,0.45)');
  band.addColorStop(0.4, 'rgba(255,255,255,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, H);
  if (shape === 'box') {
    const m = S * 0.22;
    const bolts = Math.max(2, Math.round((horiz ? W : H) / (S * 1.6)));
    for (let i = 0; i < bolts; i++) {
      const u = m + ((horiz ? W : H) - 2 * m) * (bolts === 1 ? 0.5 : i / (bolts - 1));
      for (const a of [m, S - m]) bolt(ctx, horiz ? u : a, horiz ? a : u, S * 0.07, look);
    }
  }
}

function bolt(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, look: Look) {
  ctx.fillStyle = look.line;
  ctx.beginPath();
  ctx.arc(x, y, s, 0, 7);
  ctx.fill();
  ctx.fillStyle = look.light;
  ctx.beginPath();
  ctx.arc(x - s * 0.25, y - s * 0.25, s * 0.55, 0, 7);
  ctx.fill();
}

/** Fissures : traits brisés sombres, bordés d'un liseré clair. */
function cracks(ctx: CanvasRenderingContext2D, W: number, H: number, stage: number, r: () => number) {
  const n = stage === 1 ? 2 : 4;
  ctx.lineJoin = 'round';
  for (let k = 0; k < n; k++) {
    const pts: [number, number][] = [];
    let x = r() * W;
    let y = r() < 0.5 ? 0 : H;
    const steps = 4 + Math.floor(r() * 3) * stage;
    for (let i = 0; i < steps; i++) {
      pts.push([x, y]);
      x += (r() - 0.5) * Math.min(W, H) * 0.6;
      y += (y < H / 2 ? 1 : -1) * (H / steps) * (0.6 + r() * 0.8);
    }
    for (const [col, wdt, dy] of [
      ['rgba(255,255,255,0.5)', 3, 1.5],
      ['rgba(30,18,10,0.8)', 2.2, 0],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = wdt;
      ctx.beginPath();
      for (const [px, py] of pts) ctx.lineTo(px, py + dy);
      ctx.stroke();
    }
  }
}

/** Givre : voile bleuté et éclats blancs. */
function frost(ctx: CanvasRenderingContext2D, W: number, H: number, r: () => number) {
  ctx.fillStyle = 'rgba(150,225,255,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < (W * H) / 300; i++) {
    const x = r() * W;
    const y = r() * H;
    ctx.fillRect(x - 2, y, 5, 1.2);
    ctx.fillRect(x, y - 2, 1.2, 5);
  }
}

/** Fissures et givre à poser sur l'image d'un objet de la banque. */
export function wearOverlay(w: number, h: number, stage: number, frozen: boolean, seed: number) {
  const key = `o|${w.toFixed(2)}|${h.toFixed(2)}|${stage}|${frozen}|${seed % 7}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = Math.round(w * RES);
  const H = Math.round(h * RES);
  const { c, ctx } = surface(W, H);
  const r = rng(seed * 977 + W);
  if (frozen) frost(ctx, W, H, r);
  if (stage > 0) cracks(ctx, W, H, stage, r);
  cache.set(key, c);
  return c;
}

/** Caisse de TNT : bois rouge cerclé, grande étiquette « TNT » bien visible de loin. */
export function tntTexture(stage: number): HTMLCanvasElement {
  const key = `tnt|${stage}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = RES * 1.3;
  const { c, ctx } = surface(S, S);
  const lw = 5;
  const r = rng(77);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(lw / 2, lw / 2, S - lw, S - lw, S * 0.16);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#ff6b52');
  g.addColorStop(0.4, '#e0322a');
  g.addColorStop(1, '#9e1712');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  // planches
  ctx.fillStyle = 'rgba(90,10,8,0.45)';
  for (let y = S / 4; y < S; y += S / 4) ctx.fillRect(0, y - 1.5, S, 3);
  // étiquette
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = '#3a0a06';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(S * 0.12, S * 0.32, S * 0.76, S * 0.36, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c8170f';
  ctx.font = `${Math.round(S * 0.3)}px "Lilita One", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TNT', S / 2, S / 2 + 2);
  if (stage > 0) cracks(ctx, S, S, stage, r);
  ctx.restore();
  ctx.lineWidth = lw;
  ctx.strokeStyle = '#3a0a06';
  ctx.beginPath();
  ctx.roundRect(lw / 2, lw / 2, S - lw, S - lw, S * 0.16);
  ctx.stroke();
  cache.set(key, c);
  return c;
}
