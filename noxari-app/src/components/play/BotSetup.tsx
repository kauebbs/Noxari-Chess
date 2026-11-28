import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Piece } from '../Piece';
import { Icon } from '../Icon';
import { BotAvatar } from './BotAvatar';
import { ROSTER, rosterBot } from '../../bots/roster';
import { PERSONALITIES } from '../../ai/personalities';
import { Card, Chips, FieldLabel, Header, Label, PrimaryButton, RatingPicker, ui } from './ui';
import { colors } from '../../theme';
import type { BestOf } from '../../play/tournament';
import type { WatchSpeed } from './BotGame';
import { SPEED_LABEL } from './BotGame';

export const BEST_OF_OPTIONS: { id: BestOf; label: string }[] = [
  { id: 1, label: 'Única' },
  { id: 3, label: 'MD3' },
  { id: 5, label: 'MD5' },
];

export const TC_OPTIONS: { id: string; label: string; tc: { minutes: number; increment: number } | null }[] = [
  { id: 'none', label: 'Livre', tc: null },
  { id: '3+2', label: '3+2', tc: { minutes: 3, increment: 2 } },
  { id: '5+0', label: '5+0', tc: { minutes: 5, increment: 0 } },
  { id: '10+0', label: '10+0', tc: { minutes: 10, increment: 0 } },
  { id: '15+10', label: '15+10', tc: { minutes: 15, increment: 10 } },
];

export interface VsBotSettings {
  /** Bot do elenco; null = nível livre (só o rating). */
  botId: string | null;
  rating: number;
  color: 'w' | 'b' | 'random';
  bestOf: BestOf;
  tcId: string;
}

export interface BotBotSettings {
  /** Bots do elenco; null = nível livre (usa o rating). */
  botA: string | null;
  botB: string | null;
  ratingA: number;
  ratingB: number;
  bestOf: BestOf;
  speed: WatchSpeed;
}

export function VsBotSetup({
  pieceSet,
  initial,
  onBack,
  onStart,
}: {
  pieceSet: string;
  initial: VsBotSettings;
  onBack: () => void;
  onStart: (s: VsBotSettings) => void;
}) {
  const [s, setS] = useState(initial);
  const set = <K extends keyof VsBotSettings>(k: K, v: VsBotSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  return (
    <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
      <Header title="NÍVEL LIVRE" onBack={onBack} />
      <ScrollView style={ui.scroll} contentContainerStyle={ui.content}>
        <Card>
          <Label>NÍVEL DO BOT</Label>
          <RatingPicker value={s.rating} onChange={(v) => set('rating', v)} />
        </Card>

        <Card>
          <Label>PARTIDA</Label>
          <FieldLabel>Jogar de</FieldLabel>
          <View style={ui.segment}>
            {(['w', 'random', 'b'] as const).map((c) => (
              <Pressable
                key={c}
                onPress={() => set('color', c)}
                accessibilityLabel={c === 'w' ? 'Brancas' : c === 'b' ? 'Pretas' : 'Aleatório'}
                style={[ui.segmentItem, s.color === c && ui.segmentActive]}
              >
                {c === 'random' ? (
                  <View style={{ flexDirection: 'row' }}>
                    <Piece setId={pieceSet} color="w" type="k" size={24} />
                    <Piece setId={pieceSet} color="b" type="k" size={24} />
                  </View>
                ) : (
                  <Piece setId={pieceSet} color={c} type="k" size={30} />
                )}
                <Text style={[ui.segmentText, s.color === c && ui.segmentTextActive]}>
                  {c === 'w' ? 'Brancas' : c === 'b' ? 'Pretas' : 'Aleatório'}
                </Text>
              </Pressable>
            ))}
          </View>
          <FieldLabel>Formato (as cores trocam a cada jogo da série)</FieldLabel>
          <Chips options={BEST_OF_OPTIONS} value={s.bestOf} onChange={(v) => set('bestOf', v)} />
          <FieldLabel>Tempo</FieldLabel>
          <Chips options={TC_OPTIONS.map(({ id, label }) => ({ id, label }))} value={s.tcId} onChange={(v) => set('tcId', v)} />
        </Card>

        <PrimaryButton icon="play" label="JOGAR" onPress={() => onStart(s)} />
      </ScrollView>
    </SafeAreaView>
  );
}

export function BotBotSetup({
  initial,
  onBack,
  onStart,
}: {
  initial: BotBotSettings;
  onBack: () => void;
  onStart: (s: BotBotSettings) => void;
}) {
  const [s, setS] = useState(initial);
  const set = <K extends keyof BotBotSettings>(k: K, v: BotBotSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  return (
    <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
      <Header title="BOT X BOT" onBack={onBack} />
      <ScrollView style={ui.scroll} contentContainerStyle={ui.content}>
        <Card>
          <Label>BOT 1 · COMEÇA DE BRANCAS</Label>
          <SidePicker botId={s.botA} rating={s.ratingA} onBot={(id) => set('botA', id)} onRating={(v) => set('ratingA', v)} />
        </Card>
        <Text style={{ color: colors.brandText, textAlign: 'center', fontFamily: 'Nunito_900Black', fontSize: 16, letterSpacing: 2 }}>VS</Text>
        <Card>
          <Label>BOT 2</Label>
          <SidePicker botId={s.botB} rating={s.ratingB} onBot={(id) => set('botB', id)} onRating={(v) => set('ratingB', v)} />
        </Card>
        <Card>
          <Label>CONFRONTO</Label>
          <FieldLabel>Formato</FieldLabel>
          <Chips options={BEST_OF_OPTIONS} value={s.bestOf} onChange={(v) => set('bestOf', v)} />
          <FieldLabel>Velocidade</FieldLabel>
          <Chips
            options={(['normal', 'fast', 'instant'] as WatchSpeed[]).map((id) => ({ id, label: SPEED_LABEL[id] }))}
            value={s.speed}
            onChange={(v) => set('speed', v)}
          />
        </Card>
        <PrimaryButton icon="play" label="ASSISTIR" onPress={() => onStart(s)} />
      </ScrollView>
    </SafeAreaView>
  );
}

/** Escolha de um lado no bot x bot: um bot do elenco (com mania) ou nível livre. */
function SidePicker({
  botId,
  rating,
  onBot,
  onRating,
}: {
  botId: string | null;
  rating: number;
  onBot: (id: string | null) => void;
  onRating: (v: number) => void;
}) {
  const bot = rosterBot(botId);
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Mostra o bot escolhido já visível na fileira (cada item tem 58 + 8 de espaço)
  const scrollToSelected = () => {
    const idx = bot ? ROSTER.findIndex((b) => b.id === bot.id) : ROSTER.length;
    list.current?.scrollTo({ x: Math.max(0, idx * 66 - 100), animated: false });
  };
  return (
    <View style={{ gap: 12 }}>
      <ScrollView
        ref={list}
        onLayout={scrollToSelected}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {ROSTER.map((b) => {
          const active = b.id === botId;
          return (
            <Pressable
              key={b.id}
              onPress={() => onBot(b.id)}
              accessibilityLabel={`${b.name}, ${b.rating}`}
              accessibilityState={{ selected: active }}
              style={{ alignItems: 'center', width: 58, gap: 2 }}
            >
              <View style={{ padding: 2, borderRadius: 14, borderWidth: 3, borderColor: active ? colors.red : 'transparent' }}>
                <BotAvatar bot={b} size={44} />
              </View>
              <Text style={{ color: colors.textMuted, fontFamily: 'Nunito_700Bold', fontSize: 11 }}>{b.rating}</Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => onBot(null)}
          accessibilityLabel="Nível livre"
          accessibilityState={{ selected: !bot }}
          style={{ alignItems: 'center', width: 58, gap: 2 }}
        >
          <View
            style={{
              padding: 2,
              borderRadius: 14,
              borderWidth: 3,
              borderColor: !bot ? colors.red : 'transparent',
            }}
          >
            <View style={{ width: 44, height: 44, borderRadius: 11, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="gauge" size={22} color={colors.text} />
            </View>
          </View>
          <Text style={{ color: colors.textMuted, fontFamily: 'Nunito_700Bold', fontSize: 11 }}>Livre</Text>
        </Pressable>
      </ScrollView>
      {bot ? (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <BotAvatar bot={bot} size={46} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: colors.text, fontFamily: 'Nunito_900Black', fontSize: 18 }}>
              {bot.name}{' '}
              <Text style={{ color: colors.textDim, fontFamily: 'Nunito_700Bold', fontSize: 15 }}>
                {bot.rating} · {PERSONALITIES[bot.personality].label}
              </Text>
            </Text>
            <Text style={{ color: colors.textDim, fontFamily: 'Nunito_600SemiBold', fontSize: 13, lineHeight: 17 }}>Mania: {bot.mania}</Text>
          </View>
        </View>
      ) : (
        <RatingPicker value={rating} onChange={onRating} compact />
      )}
    </View>
  );
}
