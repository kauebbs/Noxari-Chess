import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../Icon';
import { Piece } from '../Piece';
import { BotAvatar } from './BotAvatar';
import { Chips, FieldLabel, Header, PrimaryButton, ui } from './ui';
import { BEST_OF_OPTIONS, TC_OPTIONS, VsBotSettings } from './BotSetup';
import { botsInTier, rosterBot, ROSTER, RosterBot, TIERS } from '../../bots/roster';
import { PERSONALITIES } from '../../ai/personalities';
import { colors, fonts, themed } from '../../theme';

const tierRange = (tier: string) => {
  const r = botsInTier(tier as RosterBot['tier']).map((b) => b.rating);
  return r.length ? `${Math.min(...r)}–${Math.max(...r)}` : '';
};

/**
 * Tela principal de "Contra o bot": escolha um adversário do elenco (cada um com personalidade e
 * repertório próprio). "Nível livre" abre o seletor de rating de antes.
 */
export function BotRoster({
  pieceSet,
  initial,
  onBack,
  onCustom,
  onStart,
}: {
  pieceSet: string;
  initial: VsBotSettings;
  onBack: () => void;
  /** Abre o seletor antigo (qualquer rating). */
  onCustom: () => void;
  onStart: (s: VsBotSettings) => void;
}) {
  const { width } = useWindowDimensions();
  const [s, setS] = useState<VsBotSettings>({ ...initial, botId: initial.botId ?? ROSTER[2].id });
  const [optionsOpen, setOptionsOpen] = useState(false);
  const set = <K extends keyof VsBotSettings>(k: K, v: VsBotSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const bot = rosterBot(s.botId) ?? ROSTER[0];
  const persona = PERSONALITIES[bot.personality];

  const pageW = Math.min(width, 560);
  const cols = 5;
  const gap = 10;
  const tile = Math.floor((pageW - 32 - gap * (cols - 1)) / cols);

  const bestLabel = BEST_OF_OPTIONS.find((o) => o.id === s.bestOf)?.label ?? '';
  const tcLabel = TC_OPTIONS.find((o) => o.id === s.tcId)?.label ?? '';

  return (
    <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
      <Header title="CONTRA O BOT" onBack={onBack} />

      {/* Bot escolhido */}
      <View style={[styles.hero, { maxWidth: 560 }]}>
        <BotAvatar bot={bot} size={76} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {bot.name}
            </Text>
            <Text style={styles.rating}>{bot.rating}</Text>
          </View>
          <View style={styles.bubble}>
            <Text style={styles.quote}>{bot.quote}</Text>
          </View>
        </View>
      </View>
      <View style={[styles.maniaRow, { maxWidth: 560 }]}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{persona.label.toUpperCase()}</Text>
        </View>
        <Text style={styles.mania} numberOfLines={2}>
          <Text style={styles.maniaLabel}>Mania: </Text>
          {bot.mania}
        </Text>
      </View>

      <ScrollView style={ui.scroll} contentContainerStyle={[styles.list, { maxWidth: 560 }]}>
        {TIERS.map((t) => (
          <View key={t.id} style={{ gap: 10 }}>
            <View style={styles.tierHead}>
              <Text style={styles.tierTitle}>{t.label}</Text>
              <Text style={styles.tierRange}>{tierRange(t.id)}</Text>
            </View>
            <View style={[styles.grid, { gap }]}>
              {botsInTier(t.id).map((b) => {
                const active = b.id === bot.id;
                return (
                  <Pressable
                    key={b.id}
                    onPress={() => set('botId', b.id)}
                    accessibilityLabel={`${b.name}, ${b.rating}`}
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [{ width: tile, alignItems: 'center', gap: 4 }, pressed && { opacity: 0.8 }]}
                  >
                    <View style={[styles.tileRing, active && styles.tileRingActive]}>
                      <BotAvatar bot={b} size={tile - 10} />
                    </View>
                    <Text style={[styles.tileName, active && { color: colors.brandText }]} numberOfLines={1}>
                      {b.name}
                    </Text>
                    <Text style={styles.tileRating}>{b.rating}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        <Pressable
          onPress={onCustom}
          accessibilityLabel="Nível livre: escolher qualquer rating"
          style={({ pressed }) => [styles.custom, pressed && { backgroundColor: colors.surfaceAlt }]}
        >
          <View style={styles.customIcon}>
            <Icon name="gauge" size={22} color={colors.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.customTitle}>Nível livre</Text>
            <Text style={styles.customSub}>Qualquer rating de 400 a 3000, sem mania</Text>
          </View>
          <Icon name="next" size={18} color={colors.textDim} />
        </Pressable>
      </ScrollView>

      {/* Opções e botão de jogar */}
      <View style={[styles.footer, { maxWidth: 560 }]}>
        {optionsOpen && (
          <View style={{ gap: 6 }}>
            <FieldLabel>Formato (as cores trocam a cada jogo da série)</FieldLabel>
            <Chips options={BEST_OF_OPTIONS} value={s.bestOf} onChange={(v) => set('bestOf', v)} />
            <FieldLabel>Tempo</FieldLabel>
            <Chips options={TC_OPTIONS.map(({ id, label }) => ({ id, label }))} value={s.tcId} onChange={(v) => set('tcId', v)} />
          </View>
        )}
        <View style={styles.footerRow}>
          <Pressable
            onPress={() => setOptionsOpen((o) => !o)}
            accessibilityLabel={`Opções da partida: ${bestLabel}, tempo ${tcLabel}`}
            style={({ pressed }) => [styles.optBtn, pressed && { backgroundColor: colors.surfaceAlt }]}
          >
            <Text style={styles.optText} numberOfLines={1}>
              {bestLabel} · {tcLabel}
            </Text>
            <View style={{ transform: [{ rotate: optionsOpen ? '-90deg' : '90deg' }] }}>
              <Icon name="next" size={16} color={colors.textDim} />
            </View>
          </Pressable>
          {(['w', 'random', 'b'] as const).map((c) => (
            <Pressable
              key={c}
              onPress={() => set('color', c)}
              accessibilityLabel={c === 'w' ? 'Jogar de brancas' : c === 'b' ? 'Jogar de pretas' : 'Cor aleatória'}
              accessibilityState={{ selected: s.color === c }}
              style={[styles.colorBtn, s.color === c && styles.colorBtnActive]}
            >
              {c === 'random' ? (
                <Text style={styles.random}>?</Text>
              ) : (
                <Piece setId={pieceSet} color={c} type="k" size={30} />
              )}
            </Pressable>
          ))}
        </View>
        <PrimaryButton icon="play" label={`JOGAR CONTRA ${bot.name.toUpperCase()}`} onPress={() => onStart({ ...s, rating: bot.rating })} />
      </View>
    </SafeAreaView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    hero: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingHorizontal: 16,
      paddingTop: 6,
      width: '100%',
      alignSelf: 'center',
    },
    nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
    name: { color: colors.text, fontFamily: fonts.condensedHeavy, fontSize: 26, flexShrink: 1 },
    rating: { color: colors.textDim, fontFamily: 'Nunito_700Bold', fontSize: 18 },
    bubble: {
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.border,
      borderRadius: 14,
      borderTopLeftRadius: 4,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    quote: { color: colors.text, fontFamily: 'Nunito_600SemiBold', fontSize: 13.5, lineHeight: 18 },
    maniaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 10,
      width: '100%',
      alignSelf: 'center',
    },
    tag: {
      backgroundColor: colors.yellow,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    tagText: { color: '#3D2E05', fontFamily: fonts.condensedHeavy, fontSize: 11, letterSpacing: 1 },
    mania: { flex: 1, color: colors.textDim, fontFamily: 'Nunito_600SemiBold', fontSize: 13, lineHeight: 17 },
    maniaLabel: { color: colors.text, fontFamily: 'Nunito_800ExtraBold' },
    list: { padding: 16, paddingTop: 4, gap: 18, width: '100%', alignSelf: 'center' },
    tierHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    tierTitle: { color: colors.text, fontFamily: fonts.condensedHeavy, fontSize: 20 },
    tierRange: { color: colors.textMuted, fontFamily: 'Nunito_700Bold', fontSize: 13 },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    tileRing: {
      padding: 2,
      borderRadius: 18,
      borderWidth: 3,
      borderColor: 'transparent',
    },
    tileRingActive: { borderColor: colors.red },
    tileName: { color: colors.text, fontFamily: 'Nunito_800ExtraBold', fontSize: 12 },
    tileRating: { color: colors.textMuted, fontFamily: 'Nunito_700Bold', fontSize: 11, marginTop: -4 },
    custom: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.border,
      borderBottomWidth: 4,
      borderRadius: 16,
      padding: 12,
    },
    customIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    customTitle: { color: colors.text, fontFamily: 'Nunito_800ExtraBold', fontSize: 15 },
    customSub: { color: colors.textDim, fontFamily: 'Nunito_600SemiBold', fontSize: 12.5 },
    footer: {
      gap: 10,
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 8,
      borderTopWidth: 2,
      borderTopColor: colors.border,
      backgroundColor: colors.bg,
      width: '100%',
      alignSelf: 'center',
    },
    footerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    optBtn: {
      flex: 1,
      height: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    optText: { color: colors.text, fontFamily: 'Nunito_800ExtraBold', fontSize: 14, flexShrink: 1 },
    colorBtn: {
      width: 48,
      height: 48,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    colorBtnActive: { borderColor: colors.red, borderWidth: 3, backgroundColor: colors.surfaceAlt },
    random: { color: colors.text, fontFamily: fonts.condensedHeavy, fontSize: 24 },
  })
);
