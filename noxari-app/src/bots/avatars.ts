import type { ImageSourcePropType } from 'react-native';

/**
 * Ícones dos bots do elenco (`src/bots/roster.ts`). Enquanto um bot não tem ícone aqui, ele aparece
 * com as iniciais sobre a cor dele.
 *
 * Para colocar um ícone: salve o PNG quadrado (512×512 é bom) em `assets/bots/<id>.png` e adicione
 * uma linha, por exemplo:
 *   bia: require('../../assets/bots/bia.png'),
 */
export const BOT_AVATARS: Partial<Record<string, ImageSourcePropType>> = {};
