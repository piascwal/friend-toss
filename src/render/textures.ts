/* Textures dessinées par le jeu : TNT, fissures et givre, sol. (Les modules sont dans blocks.ts.) */
import type { Theme } from '../sim/level';
import { canvas, lighten, px, rgb, rng, TEX } from './pixels';
import { THEMES } from './themes';

export function frost(ctx: CanvasRenderingContext2D, W: number, H: number, r: () => number) {
  ctx.fillStyle = 'rgba(150,225,255,0.5)';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < (W * H) / 8; i++)
    px(ctx, Math.floor(r() * W), Math.floor(r() * H), 'rgba(255,255,255,0.85)');
  px(ctx, 0, 0, '#ffffff', W, 1);
}

export function cracks(ctx: CanvasRenderingContext2D, W: number, H: number, stage: number, r: () => number) {
  const n = stage === 1 ? 2 : 5;
  for (let k = 0; k < n; k++) {
    let x = Math.floor(r() * W);
    let y = Math.floor(r() * H);
    const len = 4 + Math.floor(r() * (stage * 6));
    for (let i = 0; i < len; i++) {
      px(ctx, x, y, 'rgba(30,18,10,0.85)');
      x += r() < 0.5 ? 1 : -1;
      y += r() < 0.6 ? 1 : 0;
      if (x < 0 || y < 0 || x >= W || y >= H) break;
    }
  }
}

const crackCache = new Map<string, HTMLCanvasElement>();

/** Fissures (et givre) à poser sur l'image d'un objet. */
export function overlay(
  w: number,
  h: number,
  stage: number,
  frozen: boolean,
  seed: number,
): HTMLCanvasElement {
  const key = `${w}|${h}|${stage}|${frozen}|${seed % 7}`;
  const hit = crackCache.get(key);
  if (hit) return hit;
  const W = Math.max(3, Math.round(w * TEX * 1.5));
  const H = Math.max(3, Math.round(h * TEX * 1.5));
  const { c, ctx } = canvas(W, H);
  const r = rng(seed * 977 + W);
  if (frozen) {
    ctx.fillStyle = 'rgba(140,220,255,0.45)';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < (W * H) / 10; i++)
      px(ctx, Math.floor(r() * W), Math.floor(r() * H), 'rgba(255,255,255,0.8)');
  }
  if (stage > 0) cracks(ctx, W, H, stage, r);
  crackCache.set(key, c);
  return c;
}

const groundCache = new Map<string, HTMLCanvasElement>();

/** Pixels par mètre du sol : aussi fin que les modules, pour un décor de même niveau de détail. */
export const GROUND_TEX = TEX * 2;

/**
 * Motif du sol (tuile de 2 m, raccord parfait) : terre en strates douces, cailloux avec leur reflet,
 * radicelles ; pavés pour la ville. La bande d'herbe (neige, sable…) du dessus est dessinée à part.
 */
export function groundTile(theme: Theme): HTMLCanvasElement {
  const hit = groundCache.get(theme);
  if (hit) return hit;
  const t = THEMES[theme];
  const S = GROUND_TEX * 2;
  const { c, ctx } = canvas(S, S);
  const r = rng(theme.length * 99);
  const base = rgb(t.dirt);
  const dark = rgb(t.dirtDark);
  const lite = rgb(lighten(t.dirt, 22));
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      // strates : bandes ondulées qui se raccordent d'une tuile à l'autre
      const band = Math.sin(((y + Math.sin((x / S) * Math.PI * 2) * 3) / S) * Math.PI * 6);
      const k = band * 0.18 + (r() - 0.5) * 0.16;
      const col =
        k > 0 ? base.map((v, i) => v + (lite[i]! - v) * k) : base.map((v, i) => v + (dark[i]! - v) * -k);
      img.data.set([col[0]!, col[1]!, col[2]!, 255], (y * S + x) * 4);
    }
  ctx.putImageData(img, 0, 0);
  if (theme === 'ville') {
    // pavés décalés d'une rangée à l'autre, joints sombres
    const P = 16;
    for (let y = 0; y < S; y += P) {
      ctx.fillStyle = t.dirtDark;
      ctx.fillRect(0, y, S, 2);
      for (let x = (y / P) % 2 ? P : 0; x < S; x += P * 2) ctx.fillRect(x, y, 2, P);
      ctx.fillStyle = lighten(t.dirt, 14);
      ctx.fillRect(0, y + 2, S, 1);
    }
  } else {
    // cailloux : petits ronds plus sombres, avec un point de lumière en haut à gauche
    const pebble = `rgba(${dark.join(',')},0.75)`;
    for (let i = 0; i < 18; i++) {
      const x = Math.floor(r() * S);
      const y = Math.floor(r() * S);
      const s = 1 + Math.floor(r() * 3);
      for (let dy = -s; dy <= s; dy++)
        for (let dx = -s - 1; dx <= s + 1; dx++)
          if ((dx / (s + 1)) ** 2 + (dy / s) ** 2 <= 1) px(ctx, (x + dx + S) % S, (y + dy + S) % S, pebble);
      px(ctx, (x - 1 + S) % S, (y - Math.max(1, s - 1) + S) % S, lighten(t.dirt, 28));
    }
    // radicelles
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 6; i++) {
      let x = Math.floor(r() * S);
      let y = Math.floor(r() * S);
      for (let k = 0; k < 10; k++) {
        ctx.fillRect((x + S) % S, (y + S) % S, 1, 1);
        x += r() < 0.5 ? 1 : -1;
        y += 1;
      }
    }
  }
  groundCache.set(theme, c);
  return c;
}

const tntCache = new Map<number, HTMLCanvasElement>();

/** Caisse de TNT : rouge vif, cerclée de noir, bandeau jaune marqué « TNT » (bien visible de loin). */
export function tntTexture(stage: number): HTMLCanvasElement {
  const hit = tntCache.get(stage);
  if (hit) return hit;
  const S = TEX * 2;
  const { c, ctx } = canvas(S, S);
  px(ctx, 0, 0, '#1a1030', S, S);
  px(ctx, 2, 2, '#d8312b', S - 4, S - 4);
  px(ctx, 2, 2, '#ff6a4d', S - 4, 2);
  px(ctx, 2, S - 4, '#8a1712', S - 4, 2);
  for (let y = 6; y < S - 4; y += 6) px(ctx, 2, y, '#b3241f', S - 4, 1);
  // bandeau et lettres
  const by = Math.round(S / 2 - 5);
  px(ctx, 2, by, '#ffd23f', S - 4, 11);
  px(ctx, 2, by, '#fff2a8', S - 4, 1);
  const glyphs: Record<string, string[]> = {
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  };
  let x0 = Math.round(S / 2 - 9);
  for (const ch of 'TNT') {
    glyphs[ch]!.forEach((row, j) =>
      [...row].forEach((b, i) => b === '1' && px(ctx, x0 + i, by + 2 + j, '#1a1030')),
    );
    x0 += 6;
  }
  for (const [x, y] of [
    [4, 4],
    [S - 6, 4],
    [4, S - 6],
    [S - 6, S - 6],
  ])
    px(ctx, x!, y!, '#3b3b3b', 2, 2);
  if (stage > 0) cracks(ctx, S, S, stage + 1, rng(stage * 31));
  tntCache.set(stage, c);
  return c;
}
