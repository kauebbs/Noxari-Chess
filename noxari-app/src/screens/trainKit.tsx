import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Mascot, MascotPose } from '../components/Mascot';
import { colors, fonts, themed } from '../theme';

/** Peças comuns das telas de treino (aberturas e táticas). */

export function useBoardSize(reserved = 330) {
  const { width, height } = useWindowDimensions();
  return Math.max(240, Math.floor(Math.min(width - 24, height - reserved, 560) / 8) * 8);
}

export type BubbleTone = 'neutral' | 'good' | 'bad';

/** Balão da capivara: título curto + uma frase. */
export function TrainBubble({ pose, tone = 'neutral', title, text }: { pose: MascotPose; tone?: BubbleTone; title: string; text?: string }) {
  const border = tone === 'good' ? colors.red : tone === 'bad' ? colors.danger : colors.border;
  return (
    <View style={k.row}>
      <Mascot pose={pose} height={64} />
      <View style={[k.bubble, { borderColor: border }]}>
        <Text style={[k.title, tone === 'good' && { color: colors.redDark }, tone === 'bad' && { color: colors.danger }]}>{title}</Text>
        {text ? <Text style={k.text}>{text}</Text> : null}
      </View>
    </View>
  );
}

export function ProgressBar({ value, color = colors.red, height = 8 }: { value: number; color?: string; height?: number }) {
  return (
    <View style={[k.track, { height, borderRadius: height }]}>
      <View style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

/** Número grande + legenda (ex.: rating, sequência). */
export function Stat({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <View style={k.stat}>
      <Text style={[k.statValue, color ? { color } : null]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={k.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** "1. e4 e5 2. Nf3" a partir de uma lista de lances em SAN. */
export function formatMoves(sans: string[]) {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' ');
}

const k = themed(() =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginHorizontal: 12, marginTop: 12 },
    bubble: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderBottomLeftRadius: 4,
      borderWidth: 2,
      borderBottomWidth: 4,
      paddingHorizontal: 14,
      paddingVertical: 10,
      minHeight: 62,
      justifyContent: 'center',
    },
    title: { color: colors.text, fontSize: 15, fontFamily: 'Nunito_900Black' },
    text: { color: colors.textDim, fontSize: 13, lineHeight: 18, marginTop: 2, fontFamily: 'Nunito_600SemiBold' },
    track: { backgroundColor: colors.surfaceAlt, overflow: 'hidden', alignSelf: 'stretch' },
    stat: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      borderRadius: 16,
      borderWidth: 2,
      borderBottomWidth: 4,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    statValue: { color: colors.text, fontSize: 22, fontFamily: fonts.condensedHeavy },
    statLabel: { color: colors.textMuted, fontSize: 11, fontFamily: 'Nunito_700Bold', marginTop: 1 },
  })
);
