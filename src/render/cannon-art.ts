/* Le canon, peint en style lisse : fût en fonte cerclé de laiton, affût en bois, roues à rayons. */

/** Pixels par mètre des images du canon (lissées à l'affichage). */
const CT = 64;

/** Dimensions du canon (m). Le fût va de BACK (culasse) à MOUTH (bouche) le long de son axe. */
export const CANNON_ART = {
  back: -0.9,
  mouth: 3.1,
  /** Hauteur du fût (la bouche s'évase un peu plus). */
  barrel: 1.5,
  /** Ouverture de la bouche : assez grande pour qu'une grosse tête en sorte. */
  bore: 1.3,
  wheel: 1.6,
  carriage: { w: 2.8, h: 1.25 },
};

let cannonParts: { barrel: HTMLCanvasElement; carriage: HTMLCanvasElement; wheel: HTMLCanvasElement } | null =
  null;

/** Canon peint en style lisse : fût en fonte avec son reflet, cerclé de laiton, grande bouche ouverte,
    affût en bois, roues à rayons. */
export function cannonArt() {
  if (cannonParts) return cannonParts;
  const A = CANNON_ART;
  const lw = 4;
  // fût, dessiné couché : culasse à gauche, bouche à droite
  const BW = Math.round((A.mouth - A.back) * CT);
  const BH = Math.round(A.barrel * 1.12 * CT);
  const b = surface(BW, BH);
  const g = b.ctx;
  const mid = BH / 2;
  const half = (t: number) => (t > 0.82 ? 0.34 + (t - 0.82) * 0.9 : 0.4 - t * 0.06) * BH;
  g.beginPath();
  g.moveTo(BW * 0.06, mid - half(0.06));
  for (let k = 0.06; k <= 0.98; k += 0.02) g.lineTo(BW * k, mid - half(k));
  g.lineTo(BW * 0.98, mid + half(0.98));
  for (let k = 0.98; k >= 0.06; k -= 0.02) g.lineTo(BW * k, mid + half(k));
  g.arc(BW * 0.06, mid, half(0.06), Math.PI / 2, -Math.PI / 2);
  g.closePath();
  const iron = g.createLinearGradient(0, mid - half(0), 0, mid + half(0));
  iron.addColorStop(0, '#8d97a6');
  iron.addColorStop(0.22, '#e6ecf3');
  iron.addColorStop(0.38, '#5a6372');
  iron.addColorStop(1, '#1f242c');
  g.fillStyle = iron;
  g.fill();
  g.lineWidth = lw;
  g.strokeStyle = '#14171c';
  g.stroke();
  // cerclages de laiton
  for (const k of [0.14, 0.44, 0.74]) {
    const x = BW * k;
    const h = half(k) + 3;
    const brass = g.createLinearGradient(0, mid - h, 0, mid + h);
    brass.addColorStop(0, '#fff0a8');
    brass.addColorStop(0.3, '#e7b43c');
    brass.addColorStop(1, '#7a5208');
    g.fillStyle = brass;
    g.beginPath();
    g.roundRect(x - CT * 0.09, mid - h, CT * 0.18, h * 2, 6);
    g.fill();
    g.stroke();
  }
  // bouche vue de trois quarts : un ovale cerclé de laiton, noir à l'intérieur
  const mx = BW * 0.96;
  const ry = (A.bore / 2) * CT + 4;
  g.fillStyle = '#e7b43c';
  g.beginPath();
  g.ellipse(mx, mid, CT * 0.16, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#0b0b0e';
  g.beginPath();
  g.ellipse(mx, mid, CT * 0.09, ry - 7, 0, 0, Math.PI * 2);
  g.fill();
  // affût en bois, trapèze aux coins arrondis
  const CW = Math.round(A.carriage.w * CT);
  const CH = Math.round(A.carriage.h * CT);
  const a = surface(CW, CH);
  const ac = a.ctx;
  ac.beginPath();
  ac.moveTo(CW * 0.22, lw);
  ac.lineTo(CW * 0.78, lw);
  ac.lineTo(CW - lw, CH - lw);
  ac.lineTo(lw, CH - lw);
  ac.closePath();
  const wood = ac.createLinearGradient(0, 0, 0, CH);
  wood.addColorStop(0, '#f3bd73');
  wood.addColorStop(0.4, '#c97f38');
  wood.addColorStop(1, '#8a4f1e');
  ac.fillStyle = wood;
  ac.fill();
  ac.strokeStyle = 'rgba(110,55,15,0.5)';
  ac.lineWidth = 2;
  for (let y = CH * 0.3; y < CH; y += CH * 0.22) {
    ac.beginPath();
    ac.moveTo(CW * 0.1, y);
    ac.lineTo(CW * 0.9, y);
    ac.stroke();
  }
  ac.lineJoin = 'round';
  ac.lineWidth = lw;
  ac.strokeStyle = '#4a2408';
  ac.beginPath();
  ac.moveTo(CW * 0.22, lw);
  ac.lineTo(CW * 0.78, lw);
  ac.lineTo(CW - lw, CH - lw);
  ac.lineTo(lw, CH - lw);
  ac.closePath();
  ac.stroke();
  // roue : jante de fer, bois, rayons, moyeu de laiton
  const WD = Math.round(A.wheel * CT);
  const w = surface(WD, WD);
  const wc = w.ctx;
  const R = WD / 2;
  const disc = (rad: number, fill: string | CanvasGradient) => {
    wc.fillStyle = fill;
    wc.beginPath();
    wc.arc(R, R, rad, 0, Math.PI * 2);
    wc.fill();
  };
  disc(R - 1, '#14171c');
  disc(R - 5, '#7c8796');
  disc(R - 10, '#5a2d0c');
  disc(R - 13, '#c97f38');
  disc(R - 19, '#8a4f1e');
  wc.strokeStyle = '#c97f38';
  wc.lineWidth = CT * 0.13;
  wc.lineCap = 'round';
  for (let k = 0; k < 8; k++) {
    const an = (k / 8) * Math.PI * 2;
    wc.beginPath();
    wc.moveTo(R, R);
    wc.lineTo(R + Math.cos(an) * (R - 16), R + Math.sin(an) * (R - 16));
    wc.stroke();
  }
  disc(CT * 0.2, '#4a2408');
  disc(CT * 0.15, '#e7b43c');
  cannonParts = { barrel: b.c, carriage: a.c, wheel: w.c };
  return cannonParts;
}

function surface(W: number, H: number) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return { c, ctx: c.getContext('2d')! };
}

export const CANNON_TEX = CT;

let cannonUrl = '';

/** Image du canon (guide, titre) : le canon dessiné à plat, en grand. */
export function cannonImage(): string {
  if (cannonUrl) return cannonUrl;
  const S = 1;
  const c = document.createElement('canvas');
  c.width = Math.round(5.2 * CT * S);
  c.height = Math.round(4 * CT * S);
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  // repère : pivot du canon à 1,8 m du bord gauche, sol en bas
  const m = (v: number) => v * CT * S;
  drawCannonParts(
    (img, x, y, w, h, angle) => {
      g.save();
      g.translate(m(1.8 + x), c.height - m(y));
      g.rotate(-angle);
      g.drawImage(img, -m(w) / 2, -m(h) / 2, m(w), m(h));
      g.restore();
    },
    0.5,
    0,
  );
  cannonUrl = c.toDataURL();
  return cannonUrl;
}

/** Hauteur du pivot du fût au-dessus du sol (m). */
export const PIVOT_Y = 2;

type Draw = (img: CanvasImageSource, x: number, y: number, w: number, h: number, angle: number) => void;

/**
 * Dessine le canon (roue arrière, affût, fût, roue avant) autour de son pivot en (0, PIVOT_Y), le fût
 * tourné de `angle` et reculé de `back` mètres. Partagé entre le jeu et l'image du guide.
 */
export function drawCannonParts(draw: Draw, angle: number, back: number) {
  const A = CANNON_ART;
  const art = cannonArt();
  const r = A.wheel / 2;
  draw(art.wheel, -1.05, r, A.wheel, A.wheel, 0);
  draw(art.carriage, -0.2, PIVOT_Y - A.carriage.h / 2 - 0.1, A.carriage.w, A.carriage.h, 0);
  const axis = (A.back + A.mouth) / 2 - back;
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  draw(art.barrel, dir.x * axis, PIVOT_Y + dir.y * axis, A.mouth - A.back, A.barrel * 1.12, angle);
  draw(art.wheel, 0.75, r, A.wheel, A.wheel, 0);
}
