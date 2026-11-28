import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { MoveClassification } from '../utils/moveClassifier';
import { colors, fonts, themed } from '../theme';

const ROW_H = 34;
const SHOW_SYMBOL = new Set(['!!', '!', '?!', '?', '??', '✕']);

/**
 * Lista de lances em tabela (nº · brancas · pretas), para telas largas (computador). Rola sozinha
 * até o lance atual.
 */
export const MoveTable = memo(function MoveTable({
  sans,
  classifications,
  index,
  firstMoveNumber,
  blackStarts,
  onSelect,
  variationFrom = null,
}: {
  sans: string[];
  classifications: (MoveClassification | null)[];
  index: number;
  firstMoveNumber: number;
  blackStarts: boolean;
  onSelect: (index: number) => void;
  variationFrom?: number | null;
}) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const viewH = useRef(0);

  // Linhas: cada uma com o lance das brancas e o das pretas (índices na lista de lances)
  const rows = useMemo(() => {
    const out: { no: number; w: number | null; b: number | null }[] = [];
    let i = 0;
    let no = firstMoveNumber;
    if (blackStarts && sans.length > 0) {
      out.push({ no, w: null, b: 0 });
      i = 1;
      no += 1;
    }
    for (; i < sans.length; i += 2, no += 1) out.push({ no, w: i, b: i + 1 < sans.length ? i + 1 : null });
    return out;
  }, [sans.length, firstMoveNumber, blackStarts]);

  const activeRow = index <= 0 ? -1 : rows.findIndex((r) => r.w === index - 1 || r.b === index - 1);
  useEffect(() => {
    if (activeRow < 0) {
      scroll.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const y = Math.max(0, activeRow * ROW_H - viewH.current / 2 + ROW_H);
    scroll.current?.scrollTo({ y, animated: true });
  }, [activeRow]);

  const cell = (i: number | null) => {
    if (i === null) return <View style={styles.cell} />;
    const cls = classifications[i];
    const sym = cls && SHOW_SYMBOL.has(cls.symbol) ? cls : null;
    const active = i === index - 1;
    const inVar = variationFrom !== null && i >= variationFrom;
    return (
      <Pressable
        onPress={() => onSelect(i + 1)}
        accessibilityLabel={`Lance ${sans[i]}`}
        style={({ pressed }) => [styles.cell, active && styles.cellActive, pressed && !active && { backgroundColor: colors.surfaceAlt }]}
      >
        <Text style={[styles.san, inVar && styles.sanVar, active && styles.sanActive]} numberOfLines={1}>
          {sans[i]}
        </Text>
        {sym ? <Text style={[styles.sym, { color: sym.color }]}>{sym.symbol}</Text> : null}
      </Pressable>
    );
  };

  if (sans.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Nenhum lance ainda</Text>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scroll}
      onLayout={(e) => (viewH.current = e.nativeEvent.layout.height)}
      contentContainerStyle={{ paddingVertical: 4 }}
    >
      {rows.map((r, k) => (
        <View key={k} style={[styles.row, k % 2 === 1 && { backgroundColor: colors.surface }]}>
          <Text style={styles.no}>{r.no}.</Text>
          {cell(r.w)}
          {cell(r.b)}
        </View>
      ))}
    </ScrollView>
  );
});

const styles = themed(() =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', height: ROW_H, paddingHorizontal: 8, borderRadius: 8 },
    no: { width: 40, color: colors.textMuted, fontFamily: fonts.bold, fontSize: 14 },
    cell: {
      flex: 1,
      height: ROW_H - 6,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      borderRadius: 8,
    },
    cellActive: { backgroundColor: colors.red + '33' },
    san: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
    sanVar: { color: colors.brandText, fontStyle: 'italic' },
    sanActive: { fontFamily: fonts.condensedHeavy },
    sym: { fontFamily: fonts.condensedHeavy, fontSize: 14 },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    emptyText: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 14 },
  })
);
