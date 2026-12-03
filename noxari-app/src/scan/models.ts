/**
 * Roda os modelos do scanner no aparelho (TensorFlow Lite, sem internet).
 * O módulo nativo só existe a partir do build com o scanner offline: sem ele, avisa em vez de quebrar.
 */
type Model = { run(input: ArrayBuffer[]): Promise<ArrayBuffer[]> };

let squares: Promise<Model> | null = null;
let corners: Promise<Model> | null = null;

function load(which: 'squares' | 'corners'): Promise<Model> {
  /* eslint-disable @typescript-eslint/no-var-requires */
  const { loadTensorflowModel } = require('react-native-fast-tflite') as typeof import('react-native-fast-tflite');
  const asset = which === 'squares' ? require('../../assets/models/squares.tflite') : require('../../assets/models/corners.tflite');
  /* eslint-enable @typescript-eslint/no-var-requires */
  return loadTensorflowModel(asset, []) as unknown as Promise<Model>;
}

export class ModelUnavailable extends Error {}

async function get(which: 'squares' | 'corners'): Promise<Model> {
  try {
    if (which === 'squares') return await (squares ??= load('squares'));
    return await (corners ??= load('corners'));
  } catch (e) {
    if (which === 'squares') squares = null;
    else corners = null;
    throw new ModelUnavailable(String((e as any)?.message ?? e));
  }
}

/** [1,256,256,3] NHWC → 8 números (x,y de TL,TR,BR,BL, de 0 a 1). */
export async function runCorners(input: Float32Array): Promise<Float32Array> {
  const m = await get('corners');
  const [out] = await m.run([input.buffer as ArrayBuffer]);
  return new Float32Array(out);
}

/** [64,112,72,3] NHWC → 64×13 notas por casa. */
export async function runSquares(input: Float32Array): Promise<Float32Array> {
  const m = await get('squares');
  const [out] = await m.run([input.buffer as ArrayBuffer]);
  return new Float32Array(out);
}

/** Dá uma pausa para a tela desenhar o "lendo…" antes da conta pesada. */
export const yieldToUI = () => new Promise<void>((r) => setTimeout(r, 30));
