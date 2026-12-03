/**
 * Web: os mesmos modelos em ONNX, rodando no navegador (onnxruntime-web, carregado sob demanda).
 */
import { CH, CORNER_IN, CW, toNCHW } from './vision';

const ORT_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.3/dist/ort.min.js';
type Session = { run(feeds: Record<string, unknown>): Promise<Record<string, { data: Float32Array }>> };

let ortP: Promise<any> | null = null;
function ort(): Promise<any> {
  return (ortP ??= new Promise((resolve, reject) => {
    const w = window as any;
    if (w.ort) return resolve(w.ort);
    const s = document.createElement('script');
    s.src = ORT_URL;
    s.onload = () => {
      w.ort.env.wasm.numThreads = 1;
      resolve(w.ort);
    };
    s.onerror = () => {
      ortP = null;
      reject(new ModelUnavailable('Não consegui baixar o leitor de imagens. Confira a internet.'));
    };
    document.head.appendChild(s);
  }));
}

export class ModelUnavailable extends Error {}

const sessions: Record<string, Promise<Session> | undefined> = {};
function session(which: 'squares' | 'corners'): Promise<Session> {
  return (sessions[which] ??= (async () => {
    const o = await ort();
    /* eslint-disable @typescript-eslint/no-var-requires */
    const asset = which === 'squares' ? require('../../assets/models/squares.h.onnx') : require('../../assets/models/corners.h.onnx');
    /* eslint-enable @typescript-eslint/no-var-requires */
    const url = typeof asset === 'string' ? asset : (asset?.uri ?? asset?.default ?? asset);
    return o.InferenceSession.create(url, { executionProviders: ['wasm'] });
  })().catch((e) => {
    sessions[which] = undefined;
    throw e instanceof ModelUnavailable ? e : new ModelUnavailable(String(e?.message ?? e));
  }));
}

export async function runCorners(input: Float32Array): Promise<Float32Array> {
  const o = await ort();
  const s = await session('corners');
  const t = new o.Tensor('float32', toNCHW(input, 1, CORNER_IN, CORNER_IN), [1, 3, CORNER_IN, CORNER_IN]);
  const r = await s.run({ input: t });
  return r.output.data;
}

export async function runSquares(input: Float32Array): Promise<Float32Array> {
  const o = await ort();
  const s = await session('squares');
  const t = new o.Tensor('float32', toNCHW(input, 64, CH, CW), [64, 3, CH, CW]);
  const r = await s.run({ input: t });
  return r.output.data;
}

export const yieldToUI = () => new Promise<void>((r) => setTimeout(r, 30));
