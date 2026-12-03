import { Platform } from 'react-native';
import { cornerInput, CORNER_IN, decodeJpeg, decodeSquares, defaultCorners, guessWhiteSide, orderCorners, Pt, RGBA, squareCrops } from './vision';
import { ModelUnavailable, runCorners, runSquares, yieldToUI } from './models';

/**
 * Reconhecimento de tabuleiro por foto, 100% no aparelho (sem internet):
 *   1. um modelo pequeno acha os 4 cantos do tabuleiro (a pessoa pode arrastar para corrigir);
 *   2. a foto é "endireitada" e cortada em 64 casas;
 *   3. outro modelo diz o que tem em cada casa (vazia ou uma das 12 peças).
 * Os dois foram treinados com fotos reais de tabuleiros (pasta train/ do projeto).
 */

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
 * Abre a câmera (ou a galeria) e devolve a foto já reduzida (lado maior 1024 px) em base64.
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
  const opts = { mediaTypes: ['images'] as any, quality: 1, allowsEditing: false };
  const res = source === 'camera' ? await picker.launchCameraAsync(opts) : await picker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  const big = Math.max(a.width ?? 0, a.height ?? 0);
  const resize = big > 1024 ? [{ resize: (a.width ?? 0) >= (a.height ?? 0) ? { width: 1024 } : { height: 1024 } }] : [];
  const out = await manip.manipulateAsync(a.uri, resize, { compress: 0.85, format: manip.SaveFormat.JPEG, base64: true });
  if (!out.base64) throw new ScanError('Não foi possível preparar a foto.');
  return { uri: out.uri, base64: out.base64.replace(/^data:image\/\w+;base64,/, '') };
}

// ---------- Leitura ----------

export type Side = 'bottom' | 'top' | 'left' | 'right';

const unavailable = (e: unknown) =>
  e instanceof ModelUnavailable
    ? new ScanError(
        Platform.OS === 'web'
          ? 'Não consegui carregar o leitor de peças no navegador. Confira a internet e tente de novo.'
          : 'Essa versão do app ainda não tem o leitor de peças. Gere um build novo no EAS para usar o escaneamento.',
      )
    : new ScanError(`Não consegui ler a foto (${String((e as any)?.message ?? e).slice(0, 120)}).`);

export function loadPhoto(base64: string): RGBA {
  try {
    return decodeJpeg(base64);
  } catch (e) {
    throw new ScanError('Não consegui abrir essa imagem. Tente outra foto.');
  }
}

/** Sugere os 4 cantos (TL, TR, BR, BL) em pixels da foto. Se o modelo falhar, devolve a foto inteira. */
export async function findCorners(img: RGBA): Promise<Pt[]> {
  try {
    await yieldToUI();
    const { input, scale } = cornerInput(img);
    const out = await runCorners(input);
    const pts: Pt[] = [0, 1, 2, 3].map((i) => [(out[i * 2] * CORNER_IN) / scale, (out[i * 2 + 1] * CORNER_IN) / scale]);
    // canto fora da foto ou quadrilátero minúsculo = palpite ruim
    const area = Math.abs(
      pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % 4][1] - pts[(i + 1) % 4][0] * p[1], 0) / 2,
    );
    if (area < img.width * img.height * 0.05) return defaultCorners(img.width, img.height);
    return orderCorners(pts.map(([x, y]) => [Math.min(Math.max(x, 0), img.width - 1), Math.min(Math.max(y, 0), img.height - 1)] as Pt));
  } catch (e) {
    if (e instanceof ModelUnavailable) throw unavailable(e);
    return defaultCorners(img.width, img.height);
  }
}

/** Lê as peças dentro dos cantos dados. Devolve a grade como vista na foto e o lado provável das brancas. */
export async function readPieces(img: RGBA, corners: Pt[]): Promise<{ rows: string[][]; whiteSide: Side; unsure: number }> {
  try {
    await yieldToUI();
    const crops = squareCrops(img, orderCorners(corners));
    await yieldToUI();
    const logits = await runSquares(crops);
    const { rows, conf } = decodeSquares(logits);
    return { rows, whiteSide: guessWhiteSide(rows), unsure: conf.filter((c) => c < 0.6).length };
  } catch (e) {
    throw unavailable(e);
  }
}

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

