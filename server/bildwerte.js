// Kennwerte eines Fotos: Ähnlichkeit (32 × 32 Graustufen) und Schärfe (0 scharf bis 1 unscharf)
import sharp from 'sharp';

const N = 32, MAX = 3;
/** Verkleinertes Graubild, daran werden Serienbilder und Kopien erkannt */
export const signature = (img) => img.clone().greyscale().resize(N, N, { fit: 'fill', kernel: 'cubic' }).blur(0.7).raw().toBuffer();

function match(a, b, dx, dy) {
  let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0;
  for (let y = Math.max(0, dy); y < Math.min(N, N + dy); y++) for (let x = Math.max(0, dx); x < Math.min(N, N + dx); x++) {
    const p = a[y * N + x], q = b[(y - dy) * N + x - dx];
    n++; sa += p; sb += q; aa += p * p; bb += q * q; ab += p * q;
  }
  const va = aa - sa * sa / n, vb = bb - sb * sb / n;
  if (va < n * 9 && vb < n * 9) return Math.abs(sa - sb) / n < 6 ? 1 : 0; // zwei fast einfarbige Bilder
  return va > 0 && vb > 0 ? (ab - sa * sb / n) / Math.sqrt(va * vb) : 0;
}
/** Übereinstimmung bis 1. Mit `shift` darf das Motiv etwas verrutscht sein, wie bei Aufnahmen aus der Hand. */
export function likeness(a, b, shift = false) {
  let best = match(a, b, 0, 0);
  if (shift && best < 0.995) for (let y = -MAX; y <= MAX; y++) for (let x = -MAX; x <= MAX; x++) if (x || y) { const v = match(a, b, x, y); if (v > best) best = v; }
  return best;
}

// Acht Messrichtungen im Abstand von rund 22 Grad, dazu die halbe Fensterbreite in Schritten
const DIRS = [[1, 0, 4], [0, 1, 4], [1, 1, 3], [1, -1, 3], [2, 1, 2], [2, -1, 2], [1, 2, 2], [1, -2, 2]];
/**
 * Unschärfe nach Crété u. a.: Ein scharfes Bild verliert beim Weichzeichnen viele Kontraste, ein unscharfes kaum noch welche.
 * Gemessen wird in Kacheln und in acht Richtungen. Es zählen die schärfsten Kacheln, damit ein weicher Hintergrund nicht stört,
 * und die schlechteste Richtung, damit auch Verwackeln auffällt.
 */
export async function blurriness(img) {
  const { data: g, info: { width: w, height: h } } = await img.clone().greyscale().resize(1024, 1024, { fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
  const T = 8, tw = Math.floor(w / T), th = Math.floor(h / T), out = [];
  if (tw < 16 || th < 16) return 0;
  for (let ty = 0; ty < T; ty++) for (let tx = 0; tx < T; tx++) {
    let worst = 0, power = 0;
    for (const [dx, dy, R] of DIRS) {
      const st = dy * w + dx, mx = (R + 1) * Math.abs(dx), my = (R + 1) * Math.abs(dy), x0 = tx * tw + mx, x1 = (tx + 1) * tw - mx, y0 = ty * th + my, y1 = (ty + 1) * th - my;
      let sum = 0, lost = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = y * w + x, d = Math.abs(g[i] - g[i - st]);
        const b = Math.abs(g[i + R * st] - g[i - (R + 1) * st]) / (2 * R + 1); // Differenz des Mittelwerts über die Nachbarn
        sum += d; lost += Math.max(0, d - b);
      }
      const n = (x1 - x0) * (y1 - y0); power = Math.max(power, sum / n); worst = Math.max(worst, sum ? 1 - lost / sum : 1);
    }
    out.push([worst, power]);
  }
  const rich = out.filter((t) => t[1] > 1.2).map((t) => t[0]).sort((a, b) => a - b);
  if (rich.length < 4) return -1; // zu wenig Zeichnung für ein Urteil, etwa Nachthimmel
  return rich[Math.floor(rich.length * 0.15)];
}
