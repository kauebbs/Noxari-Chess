import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';

/**
 * Nox, a capivara da Noxari Chess. As poses são recortes sem fundo (PNG transparente) da arte oficial,
 * feitos com IA de remoção de fundo; os avatares `av_*` são redondos. Use sempre por aqui, para a
 * mascote ficar igual em todo lugar.
 */
export const MASCOT = {
  hero: { src: require('../../assets/mascote/hero.png'), ratio: 1.0465 },
  festa: { src: require('../../assets/mascote/festa.png'), ratio: 0.9887 },
  pensa: { src: require('../../assets/mascote/pensa.png'), ratio: 0.8995 },
  rei: { src: require('../../assets/mascote/rei.png'), ratio: 0.887 },
  tonta: { src: require('../../assets/mascote/tonta.png'), ratio: 1.1863 },
  oculos: { src: require('../../assets/mascote/oculos.png'), ratio: 1.0498 },
  livro: { src: require('../../assets/mascote/livro.png'), ratio: 1.0583 },
  trofeu: { src: require('../../assets/mascote/trofeu.png'), ratio: 1.2592 },
  triste: { src: require('../../assets/mascote/triste.png'), ratio: 0.9116 },
  dorme: { src: require('../../assets/mascote/dorme.png'), ratio: 1.4384 },
  lupa: { src: require('../../assets/mascote/lupa.png'), ratio: 1.0931 },
  ensina: { src: require('../../assets/mascote/ensina.png'), ratio: 1.3905 },
  av_festa: { src: require('../../assets/mascote/av_festa.png'), ratio: 1 },
  av_livro: { src: require('../../assets/mascote/av_livro.png'), ratio: 1 },
  av_oculos: { src: require('../../assets/mascote/av_oculos.png'), ratio: 1 },
};
export type MascotPose = keyof typeof MASCOT;

/** A mascote numa pose, sem fundo. A largura sai da proporção da arte. */
export function Mascot({
  pose,
  height,
  radius,
  style,
}: {
  pose: MascotPose;
  height: number;
  /** Só para os avatares redondos (`av_*`): passe height / 2. */
  radius?: number;
  style?: StyleProp<ImageStyle>;
}) {
  const m = MASCOT[pose];
  return (
    <Image
      source={m.src}
      style={[{ height, width: height * m.ratio, borderRadius: radius ?? 0 }, style]}
      resizeMode="contain"
      accessible={false}
    />
  );
}
