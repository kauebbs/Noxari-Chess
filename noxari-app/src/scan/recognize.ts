import { Platform } from 'react-native';
import { firebaseApp } from '../online/firebase';

/**
 * Reconhecimento de tabuleiro por foto: a imagem vai para o Gemini (Firebase AI Logic, plano
 * gratuito do Firebase) e volta como a posição das peças. A pessoa sempre confere e corrige na tela
 * de edição antes de analisar, porque a IA de imagem pode errar uma peça ou outra.
 *
 * Para funcionar: no console do Firebase, entre em "AI Logic" e ative a "Gemini Developer API".
 */

/** Modelos tentados em ordem (se um não existir mais, tenta o próximo). */
const MODELS = ['gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash'];

export interface ScanResult {
  /** Parte das peças de um FEN, já do ponto de vista das brancas (8ª fileira primeiro). */
  placement: string;
  /** false quando a IA não achou um tabuleiro na foto. */
  boardFound: boolean;
}

export class ScanError extends Error {}

// ---------- Foto ----------

/** O seletor de imagens e o redimensionador são módulos nativos: só existem no build novo. */
function nativeImageModules() {
  if (Platform.OS !== 'web') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const core = require('expo-modules-core');
      const ok = core?.requireOptionalNativeModule?.('ExponentImagePicker') && core?.requireOptionalNativeModule?.('ExpoImageManipulator');
      if (!ok) return null;
    } catch {
      return null;
    }
  }
  /* eslint-disable @typescript-eslint/no-var-requires */
  const picker = require('expo-image-picker') as typeof import('expo-image-picker');
  const manip = require('expo-image-manipulator') as typeof import('expo-image-manipulator');
  /* eslint-enable @typescript-eslint/no-var-requires */
  return { picker, manip };
}

export const cameraAvailable = () => nativeImageModules() !== null;

/**
 * Abre a câmera (ou a galeria) e devolve a foto já reduzida (lado maior 1280 px) em base64.
 * Null = a pessoa cancelou.
 */
export async function pickBoardPhoto(source: 'camera' | 'library'): Promise<{ uri: string; base64: string } | null> {
  const mods = nativeImageModules();
  if (!mods) throw new ScanError('Essa versão do app ainda não tem câmera. Gere um build novo no EAS para usar o escaneamento.');
  const { picker, manip } = mods;

  if (source === 'camera') {
    const perm = await picker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new ScanError('Sem permissão para usar a câmera. Libere nas configurações do aparelho.');
  }
  const opts = { mediaTypes: ['images'] as any, quality: 1, allowsEditing: Platform.OS !== 'web', aspect: [1, 1] as [number, number] };
  const res = source === 'camera' ? await picker.launchCameraAsync(opts) : await picker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  const big = Math.max(a.width ?? 0, a.height ?? 0);
  const resize = big > 1280 ? [{ resize: (a.width ?? 0) >= (a.height ?? 0) ? { width: 1280 } : { height: 1280 } }] : [];
  const out = await manip.manipulateAsync(a.uri, resize, { compress: 0.75, format: manip.SaveFormat.JPEG, base64: true });
  if (!out.base64) throw new ScanError('Não foi possível preparar a foto.');
  return { uri: out.uri, base64: out.base64.replace(/^data:image\/\w+;base64,/, '') };
}

// ---------- IA ----------

const PROMPT = `You are reading a photo or screenshot of a chess board.
Return the position exactly as it appears in the image.

- "rows": exactly 8 strings, one per row of squares as seen in the image, from the TOP row of the image to the BOTTOM row.
  Each string has exactly 8 characters, from the LEFT square to the RIGHT square.
  Use K Q R B N P for white pieces, k q r b n p for black pieces and . for an empty square.
- "white_side": which edge of the image is closest to White's home side (where most white pieces started): "bottom", "top", "left" or "right".
- "board_found": false if there is no chess board in the image.

Look carefully at each square. Tell bishops from pawns and queens from kings by their shape (the king has a cross on top, the queen a crown). Do not invent pieces.`;

type Side = 'bottom' | 'top' | 'left' | 'right';

/** Põe a grade como vista na foto no ponto de vista das brancas (brancas embaixo). */
export function orientGrid(rows: string[][], whiteSide: Side): string[][] {
  const g = (r: number, c: number) => rows[r]?.[c] ?? '.';
  const out: string[][] = [];
  for (let i = 0; i < 8; i++) {
    out.push([]);
    for (let j = 0; j < 8; j++) {
      out[i].push(
        whiteSide === 'bottom' ? g(i, j) : whiteSide === 'top' ? g(7 - i, 7 - j) : whiteSide === 'left' ? g(j, 7 - i) : g(7 - j, i)
      );
    }
  }
  return out;
}

export function gridToPlacement(grid: string[][]): string {
  return grid
    .map((row) => {
      let s = '';
      let empty = 0;
      for (const ch of row) {
        if (ch === '.') empty++;
        else {
          if (empty) s += empty;
          empty = 0;
          s += ch;
        }
      }
      return s + (empty ? empty : '');
    })
    .join('/');
}

const normalizeRow = (r: unknown) => {
  const chars = String(r ?? '')
    .replace(/[^KQRBNPkqrbnp.1-8]/g, '')
    .replace(/[1-8]/g, (d) => '.'.repeat(Number(d)))
    .split('');
  while (chars.length < 8) chars.push('.');
  return chars.slice(0, 8);
};

function friendlyError(e: any): ScanError {
  const msg = String(e?.message ?? e ?? '');
  const status = e?.customErrorData?.status;
  if (e?.code === 'api-not-enabled' || /not been used|is disabled|API_NOT_ENABLED|firebasevertexai/i.test(msg))
    return new ScanError('O reconhecimento ainda não está ativado. No console do Firebase, abra "AI Logic" e ative a Gemini Developer API.');
  if (status === 429 || /quota|RESOURCE_EXHAUSTED|429/i.test(msg))
    return new ScanError('O limite grátis de hoje acabou. Monte a posição à mão ou tente amanhã.');
  if (e?.code === 'fetch-error' || /network|fetch/i.test(msg)) return new ScanError('Sem conexão com a internet. O escaneamento precisa de internet.');
  return new ScanError(`Não consegui ler a foto (${msg.slice(0, 120)}).`);
}

/** Manda a foto para o Gemini e devolve a posição (do ponto de vista das brancas). */
export async function recognizeBoard(base64: string): Promise<ScanResult> {
  /* eslint-disable @typescript-eslint/no-var-requires */
  const { getAI, getGenerativeModel, GoogleAIBackend, Schema } = require('firebase/ai') as typeof import('firebase/ai');
  /* eslint-enable @typescript-eslint/no-var-requires */
  let ai: ReturnType<typeof getAI>;
  try {
    ai = getAI(firebaseApp(), { backend: new GoogleAIBackend() });
  } catch (e) {
    throw friendlyError(e);
  }
  const schema = Schema.object({
    properties: {
      rows: Schema.array({ items: Schema.string() }),
      white_side: Schema.enumString({ enum: ['bottom', 'top', 'left', 'right'] }),
      board_found: Schema.boolean(),
    },
  });

  let lastErr: any = null;
  for (const model of MODELS) {
    try {
      const m = getGenerativeModel(ai, {
        model,
        generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0 },
      });
      const res = await m.generateContent([PROMPT, { type: 'inlineData', inlineData: { data: base64, mimeType: 'image/jpeg' } }]);
      const data = JSON.parse(res.response.text());
      if (data.board_found === false) return { placement: '8/8/8/8/8/8/8/8', boardFound: false };
      const rows = (Array.isArray(data.rows) ? data.rows : []).slice(0, 8).map(normalizeRow);
      while (rows.length < 8) rows.push('........'.split(''));
      const side: Side = ['bottom', 'top', 'left', 'right'].includes(data.white_side) ? data.white_side : 'bottom';
      return { placement: gridToPlacement(orientGrid(rows, side)), boardFound: true };
    } catch (e: any) {
      lastErr = e;
      // Modelo que não existe (mais): tenta o próximo da lista
      const status = e?.customErrorData?.status;
      if (status === 404 || /not found|is not supported|NOT_FOUND/i.test(String(e?.message))) continue;
      throw friendlyError(e);
    }
  }
  throw friendlyError(lastErr);
}
