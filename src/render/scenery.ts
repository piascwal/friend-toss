/* Le décor : paysage de fond (sky.ts), puis le sol en relief, les rochers et les plateformes, dessinés
   en style cartoon lisse : terre texturée qui fonce en profondeur, contour sombre, et une bordure épaisse
   (herbe avec ses brins, neige, sable ou trottoir) sur toutes les faces tournées vers le ciel. */
import { rockOutline, terrainSurface, type LevelDef, type Theme } from '../sim/level';
import { drawSky } from './sky';
import { SOIL_RES, soilTile } from './textures';
import { THEMES } from './themes';
import type { View } from './view';

type Pt = [number, number];

export class Scenery {
  private surface: Pt[] = [];
  private rocks: Pt[][] = [];

  constructor(
    private view: View,
    private level: LevelDef,
    private theme: Theme,
  ) {
    this.surface = terrainSurface(level);
    this.rocks = (level.rocks ?? []).map(rockOutline);
  }

  /** Paysage de fond (ciel, lointains, collines), en parallaxe. */
  drawBackground(time: number) {
    const v = this.view;
    drawSky(v.ctx, this.theme, v.W, v.H, v.cam.x, v.cam.s, time, v.sy(0));
  }

  /** Sol, plateformes et rochers. */
  drawGround() {
    const v = this.view;
    const ctx = v.ctx;
    const pts = this.surface;
    ctx.beginPath();
    ctx.moveTo(v.sx(pts[0]![0]), v.sy(pts[0]![1]));
    for (const [x, y] of pts) ctx.lineTo(v.sx(x), v.sy(y));
    ctx.lineTo(v.sx(pts.at(-1)![0]), v.H + 50);
    ctx.lineTo(v.sx(pts[0]![0]), v.H + 50);
    ctx.closePath();
    this.fillEarth(0, -6);
    this.rim([pts]);
    for (const g of this.level.ground ?? []) this.drawPlatform(g.x0, g.x1, g.top, g.bottom ?? -1);
    for (const r of this.rocks) this.drawRock(r);
  }

  /** Remplit le chemin courant de terre : motif, puis assombrissement avec la profondeur. */
  private fillEarth(top: number, bottom: number) {
    const v = this.view;
    const ctx = v.ctx;
    ctx.fillStyle = this.pattern();
    ctx.fill();
    const g = ctx.createLinearGradient(0, v.sy(top), 0, v.sy(bottom));
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(10,5,20,0.45)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,5,0.55)';
    ctx.lineWidth = Math.max(2, v.cam.s * 0.07);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  /** Rocher (pic, butte, îlot) : terre, contour, bordure sur les faces du dessus. */
  private drawRock(pts: Pt[]) {
    const v = this.view;
    const ctx = v.ctx;
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(v.sx(x), v.sy(y));
    ctx.closePath();
    const ys = pts.map((p) => p[1]);
    this.fillEarth(Math.max(...ys), Math.min(...ys) - 1);
    // faces du dessus (pente de moins de 50°), regroupées en traits continus
    const n = pts.length;
    const runs: Pt[][] = [];
    let run: Pt[] | null = null;
    for (let i = 0; i < n; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % n]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const up =
        len > 0 && Math.abs(b[1] - a[1]) / len < 0.77 && openAbove(pts, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      if (up) {
        if (!run) runs.push((run = [a]));
        run.push(b);
      } else run = null;
    }
    // le contour peut être parcouru de droite à gauche : la bordure, elle, va toujours vers la droite
    this.rim(runs.map((r) => (r[0]![0] > r.at(-1)![0] ? [...r].reverse() : r)));
  }

  /** Plateforme rectangulaire (estrade, falaise) : bloc de terre aux coins arrondis. */
  private drawPlatform(x0: number, x1: number, top: number, bottom: number) {
    const v = this.view;
    const ctx = v.ctx;
    const r = Math.min(0.7, (top - bottom) / 2, (x1 - x0) / 2);
    ctx.beginPath();
    ctx.roundRect(v.sx(x0), v.sy(top), (x1 - x0) * v.cam.s, (top - bottom) * v.cam.s, r * v.cam.s);
    this.fillEarth(top, bottom);
    this.rim([
      [
        [x0 + r * 0.6, top],
        [x1 - r * 0.6, top],
      ],
    ]);
  }

  /**
   * Bordure du dessus, le long de lignes (en mètres, de gauche à droite) : une bande épaisse et
   * arrondie, son liseré clair, et selon le monde des brins d'herbe, des bosses de neige ou des
   * grains de sable. Les brins sont tirés de la position dans le monde : ils ne bougent pas.
   */
  private rim(lines: Pt[][]) {
    const v = this.view;
    const ctx = v.ctx;
    const art = THEMES[this.theme];
    const s = v.cam.s;
    const trace = (dy = 0) => {
      ctx.beginPath();
      for (const line of lines)
        line.forEach(([x, y], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, v.sx(x), v.sy(y) + dy));
    };
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    trace(s * 0.06);
    ctx.strokeStyle = 'rgba(20,10,5,0.5)';
    ctx.lineWidth = s * 0.62;
    ctx.stroke();
    trace();
    ctx.strokeStyle = art.top;
    ctx.lineWidth = s * 0.5;
    ctx.stroke();
    trace(-s * 0.13);
    ctx.strokeStyle = art.topLight;
    ctx.lineWidth = s * 0.12;
    ctx.stroke();
    // détails posés le long de la bordure, tous les 0,2 m du monde
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1]!;
        const [bx, by] = line[i]!;
        const len = Math.hypot(bx - ax, by - ay);
        for (let d = (0.2 - (ax % 0.2) + 0.2) % 0.2; d < len; d += 0.2) {
          const x = ax + ((bx - ax) * d) / len;
          const y = ay + ((by - ay) * d) / len;
          const h = hash(Math.round(x * 5));
          if (v.sx(x) < -20 || v.sx(x) > v.W + 20) continue;
          detail(ctx, art.rim, v.sx(x), v.sy(y) - s * 0.2, s, h, art.top, art.topLight);
        }
      }
    ctx.restore();
  }

  /** Motif de terre, aligné sur le monde. */
  private pattern() {
    const v = this.view;
    const pat = v.ctx.createPattern(soilTile(this.theme), 'repeat')!;
    const k = v.cam.s / SOIL_RES;
    pat.setTransform(new DOMMatrix([k, 0, 0, k, v.sx(0), v.sy(0)]));
    return pat;
  }
}

/** Petit hasard fixe (0 à 1) tiré d'un entier. */
function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Un détail de bordure en (x, y) écran : brin d'herbe, bosse de neige, grain de sable, joint de trottoir. */
function detail(
  ctx: CanvasRenderingContext2D,
  rim: 'grass' | 'snow' | 'sand' | 'road',
  x: number,
  y: number,
  s: number,
  h: number,
  base: string,
  light: string,
) {
  if (rim === 'grass') {
    const tall = s * (0.16 + h * 0.2);
    const lean = (h - 0.5) * s * 0.14;
    ctx.fillStyle = h < 0.33 ? light : base;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.06, y + s * 0.02);
    ctx.quadraticCurveTo(x + lean * 0.3, y - tall * 0.6, x + lean, y - tall);
    ctx.quadraticCurveTo(x + lean * 0.4, y - tall * 0.4, x + s * 0.06, y + s * 0.02);
    ctx.fill();
  } else if (rim === 'snow') {
    if (h < 0.5) return;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.05, s * (0.12 + h * 0.08), s * 0.08, 0, Math.PI, 0);
    ctx.fill();
  } else if (rim === 'sand') {
    if (h < 0.6) return;
    ctx.fillStyle = 'rgba(160,110,40,0.45)';
    ctx.beginPath();
    ctx.arc(x, y + s * 0.22, s * 0.025, 0, 7);
    ctx.fill();
  } else if (h < 0.2) {
    // trottoir : joint entre deux dalles
    ctx.fillStyle = 'rgba(20,20,30,0.4)';
    ctx.fillRect(x, y + s * 0.06, Math.max(1, s * 0.03), s * 0.3);
  }
}

/** Le point (x, y) d'un bord est-il à l'air libre juste au-dessus (pas de rocher dans les 5 cm) ? */
function openAbove(pts: Pt[], x: number, y: number) {
  let inside = false;
  const py = y + 0.05;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!;
    const [xj, yj] = pts[j]!;
    if (yi > py !== yj > py && x < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return !inside;
}
