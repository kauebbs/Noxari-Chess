/**
 * Visão do scanner, em JS puro (igual no Android e na web).
 * A geometria aqui é a MESMA do treino (train/common.py): se mudar um lado, mude o outro.
 *
 * Cantos do tabuleiro: TL, TR, BR, BL na imagem = (0,0),(8,0),(8,8),(0,8) em "unidades de casa".
 * Cada casa (linha r a partir do topo da imagem, coluna c) é recortada de u∈[c-0.4, c+1.4],
 * v∈[r-1.5, r+1.3] em 72×112 px: sobra espaço em cima para peças altas vistas em perspectiva.
 */
import jpeg from 'jpeg-js';

export type Pt = [number, number];
export type RGBA = { data: Uint8Array; width: number; height: number };

export const CLASSES = ['.', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];
export const CW = 72;
export const CH = 112;
const STEP = 0.025;
const U0 = -0.4;
const V0 = -1.5;
export const CORNER_IN = 256;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

// ---------------- Decodificação ----------------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = (() => {
  const t = new Uint8Array(256);
  for (let i = 0; i < B64.length; i++) t[B64.charCodeAt(i)] = i;
  t['-'.charCodeAt(0)] = 62;
  t['_'.charCodeAt(0)] = 63;
  return t;
})();

export function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/^data:[^,]*,/, '').replace(/[^A-Za-z0-9+/\-_]/g, '');
  const n = Math.floor((clean.length * 3) / 4);
  const out = new Uint8Array(n);
  let o = 0;
  for (let i = 0; i + 3 < clean.length + 3 && o < n; i += 4) {
    const a = LOOKUP[clean.charCodeAt(i)];
    const b = LOOKUP[clean.charCodeAt(i + 1)];
    const c = LOOKUP[clean.charCodeAt(i + 2)];
    const d = LOOKUP[clean.charCodeAt(i + 3)];
    const v = (a << 18) | (b << 12) | (c << 6) | d;
    out[o++] = (v >> 16) & 255;
    if (o < n) out[o++] = (v >> 8) & 255;
    if (o < n) out[o++] = v & 255;
  }
  return out;
}

export function decodeJpeg(b64: string): RGBA {
  const img = jpeg.decode(base64ToBytes(b64), { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 512 });
  return { data: img.data as Uint8Array, width: img.width, height: img.height };
}

// ---------------- Homografia ----------------

/** Resolve A·x = b (8×8) por eliminação de Gauss com pivô parcial. */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    [M[col], M[piv]] = [M[piv], M[col]];
    const p = M[col][col] || 1e-12;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col] / p;
      if (f) for (let k = col; k <= n; k++) M[r][k] -= f * M[col][k];
    }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-12));
}

/** Homografia que leva (u,v) do tabuleiro (0..8) para pixels da imagem. Devolve 9 números (linha a linha). */
export function homography(corners: Pt[]): number[] {
  const src: Pt[] = [
    [0, 0],
    [8, 0],
    [8, 8],
    [0, 8],
  ];
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = src[i];
    const [x, y] = corners[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]);
    b.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]);
    b.push(y);
  }
  const h = solve(A, b);
  return [...h, 1];
}

export function project(H: number[], u: number, v: number): Pt {
  const d = H[6] * u + H[7] * v + H[8];
  return [(H[0] * u + H[1] * v + H[2]) / d, (H[3] * u + H[4] * v + H[5]) / d];
}

// ---------------- Amostragem ----------------

/** Bilinear com borda replicada; escreve RGB normalizado (ImageNet) em out[o..o+2]. */
function sample(img: RGBA, x: number, y: number, out: Float32Array, o: number) {
  const { data, width: w, height: h } = img;
  // mesma convenção do cv2.remap: pixel inteiro = centro do pixel
  if (x < 0) x = 0;
  else if (x > w - 1) x = w - 1;
  if (y < 0) y = 0;
  else if (y > h - 1) y = h - 1;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x0 < w - 1 ? x0 + 1 : x0;
  const y1 = y0 < h - 1 ? y0 + 1 : y0;
  const fx = x - x0;
  const fy = y - y0;
  const i00 = (y0 * w + x0) * 4;
  const i01 = (y0 * w + x1) * 4;
  const i10 = (y1 * w + x0) * 4;
  const i11 = (y1 * w + x1) * 4;
  for (let ch = 0; ch < 3; ch++) {
    const top = data[i00 + ch] + (data[i01 + ch] - data[i00 + ch]) * fx;
    const bot = data[i10 + ch] + (data[i11 + ch] - data[i10 + ch]) * fx;
    const v = (top + (bot - top) * fy) / 255;
    out[o + ch] = (v - MEAN[ch]) / STD[ch];
  }
}

/** Os 64 recortes das casas, NHWC [64, 112, 72, 3], normalizados. */
export function squareCrops(img: RGBA, corners: Pt[]): Float32Array {
  const H = homography(corners);
  const out = new Float32Array(64 * CH * CW * 3);
  let o = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      for (let j = 0; j < CH; j++) {
        const v = (j + 0.5) * STEP + r + V0;
        for (let i = 0; i < CW; i++) {
          const u = (i + 0.5) * STEP + c + U0;
          const d = H[6] * u + H[7] * v + H[8];
          sample(img, (H[0] * u + H[1] * v + H[2]) / d, (H[3] * u + H[4] * v + H[5]) / d, out, o);
          o += 3;
        }
      }
    }
  }
  return out;
}

/** Entrada do detector de cantos: imagem encaixada (lado maior = 256) no canto superior esquerdo, NHWC. */
export function cornerInput(img: RGBA): { input: Float32Array; scale: number } {
  const scale = CORNER_IN / Math.max(img.width, img.height);
  const out = new Float32Array(CORNER_IN * CORNER_IN * 3);
  const gray = [(0.5 - MEAN[0]) / STD[0], (0.5 - MEAN[1]) / STD[1], (0.5 - MEAN[2]) / STD[2]];
  let o = 0;
  for (let y = 0; y < CORNER_IN; y++) {
    for (let x = 0; x < CORNER_IN; x++) {
      // mesma conta do cv2.resize (INTER_LINEAR): centro do pixel
      const sx = (x + 0.5) / scale - 0.5;
      const sy = (y + 0.5) / scale - 0.5;
      if ((x + 0.5) / scale > img.width || (y + 0.5) / scale > img.height) {
        out[o] = gray[0];
        out[o + 1] = gray[1];
        out[o + 2] = gray[2];
      } else sample(img, sx, sy, out, o);
      o += 3;
    }
  }
  return { input: out, scale };
}

/** NHWC → NCHW (para o onnxruntime da web). */
export function toNCHW(nhwc: Float32Array, n: number, h: number, w: number): Float32Array {
  const out = new Float32Array(nhwc.length);
  const plane = h * w;
  for (let b = 0; b < n; b++) {
    const base = b * plane * 3;
    for (let p = 0; p < plane; p++) {
      out[base + p] = nhwc[base + p * 3];
      out[base + plane + p] = nhwc[base + p * 3 + 1];
      out[base + 2 * plane + p] = nhwc[base + p * 3 + 2];
    }
  }
  return out;
}

// ---------------- Pós-processamento ----------------

/** Coloca 4 pontos na ordem TL, TR, BR, BL (pela posição na imagem). */
export function orderCorners(pts: Pt[]): Pt[] {
  const cx = pts.reduce((s, p) => s + p[0], 0) / 4;
  const cy = pts.reduce((s, p) => s + p[1], 0) / 4;
  const sorted = [...pts].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  // atan2 com y para baixo: ordem horária começando perto de "esquerda"; gira para começar no TL (menor x+y)
  let k = 0;
  for (let i = 1; i < 4; i++) if (sorted[i][0] + sorted[i][1] < sorted[k][0] + sorted[k][1]) k = i;
  return [0, 1, 2, 3].map((i) => sorted[(k + i) % 4]);
}

/** Cantos-padrão quando o detector não ajuda: a imagem inteira com uma pequena margem. */
export function defaultCorners(w: number, h: number): Pt[] {
  const m = Math.min(w, h) * 0.04;
  return [
    [m, m],
    [w - m, m],
    [w - m, h - m],
    [m, h - m],
  ];
}

/** Softmax por casa → grade (linha 0 = topo da imagem) e a confiança de cada casa. */
export function decodeSquares(logits: Float32Array): { rows: string[][]; conf: number[] } {
  const rows: string[][] = [];
  const conf: number[] = [];
  for (let s = 0; s < 64; s++) {
    let best = 0;
    let max = -Infinity;
    for (let k = 0; k < 13; k++) if (logits[s * 13 + k] > max) (max = logits[s * 13 + k]), (best = k);
    let sum = 0;
    for (let k = 0; k < 13; k++) sum += Math.exp(logits[s * 13 + k] - max);
    conf.push(1 / sum);
    if (s % 8 === 0) rows.push([]);
    rows[rows.length - 1].push(CLASSES[best]);
  }
  return { rows, conf };
}

/** De que lado da foto estão as brancas: compara o centro das peças brancas com o das pretas. */
export function guessWhiteSide(rows: string[][]): 'bottom' | 'top' | 'left' | 'right' {
  let wr = 0, wc = 0, wn = 0, br = 0, bc = 0, bn = 0;
  rows.forEach((row, r) =>
    row.forEach((p, c) => {
      if (p === '.') return;
      // peões e rei pesam mais: dizem melhor de que lado cada um começou
      const wgt = 'PpKk'.includes(p) ? 2 : 1;
      if (p === p.toUpperCase()) (wr += r * wgt), (wc += c * wgt), (wn += wgt);
      else (br += r * wgt), (bc += c * wgt), (bn += wgt);
    }),
  );
  if (!wn || !bn) return 'bottom';
  const dr = wr / wn - br / bn;
  const dc = wc / wn - bc / bn;
  if (Math.abs(dc) > Math.abs(dr) * 1.5) return dc > 0 ? 'right' : 'left';
  return dr >= 0 ? 'bottom' : 'top';
}
