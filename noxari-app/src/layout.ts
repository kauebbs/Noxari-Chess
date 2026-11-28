import { Platform, useWindowDimensions } from 'react-native';

/** Largura a partir da qual o app usa o layout de computador (navegador). */
export const DESKTOP_MIN_WIDTH = 1000;
/** Largura da barra lateral de navegação no computador. */
export const SIDEBAR_WIDTH = 232;

/** true no navegador com tela larga: barra lateral e telas de jogo/análise em duas colunas. */
export function useDesktop() {
  const { width, height } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH && height >= 560;
}
