import React, { useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Chess } from 'chess.js';
import { Sheet } from './Sheet';
import { Icon } from './Icon';
import { Piece } from './Piece';
import { Mascot, MASCOT, MascotPose } from './Mascot';
import { BotAvatar } from './play/BotAvatar';
import { saveViewAsImage } from '../services/share';
import type { RosterBot } from '../bots/roster';
import { BOARD_THEMES, colors, FONT_FILES, themed } from '../theme';

/**
 * Imagem para baixar/compartilhar no fim de uma partida ou de um torneio. As cores são fixas
 * (as da marca), para a imagem sair igual no tema claro e no escuro.
 */

const C = {
  cream: '#FFF5DF',
  card: '#FFFBF1',
  ink: '#303A35',
  dim: '#56615B',
  green: '#58CC65',
  greenDark: '#287D42',
  greenEdge: '#3E9E4C',
  yellow: '#FFC83D',
  blue: '#42B9E8',
  orange: '#FF994D',
  pink: '#F28DB2',
  forest: '#254235',
  border: '#EBDAB4',
};

export interface CardPlayer {
  name: string;
  /** "Bot · 1500" etc. */
  sub?: string;
  roster?: RosterBot | null;
}

export type ShareCardData =
  | {
      kind: 'game';
      event: string;
      white: CardPlayer;
      black: CardPlayer;
      /** '1-0' | '0-1' | '1/2-1/2' */
      result: string;
      /** "xeque-mate", "abandono"… */
      reason: string;
      /** UCI da partida inteira (tabuleiro final e último lance). */
      moves: string[];
      /** A pessoa que joga venceu / perdeu (muda o título e a capivara). Null = assistindo. */
      you: 'won' | 'lost' | 'draw' | null;
      /** Cor da pessoa (o tabuleiro aparece do lado dela). */
      youColor: 'w' | 'b' | null;
      /** Série (MD3/MD5) terminada: "vence a série por 2–1". */
      series?: string | null;
    }
  | {
      kind: 'champion';
      tournament: string;
      meta: string;
      champion: CardPlayer;
      isYou: boolean;
      /** Até 3 primeiros (o campeão primeiro), com pontos ou fase. */
      podium: { name: string; detail: string }[];
    };

const LOGO = require('../../assets/icon.png');
/** Fonte menor para nomes longos (cabe numa linha sem cortar). */
const fitSize = (text: string, max: number, min: number) => Math.max(min, Math.min(max, Math.floor(500 / Math.max(text.length, 1))));
const today = () => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

/** Confete parado (posições fixas), só para dar o clima de festa. */
const CONFETTI: [number, number, number, string][] = [
  [0.08, 0.2, 20, C.yellow],
  [0.2, 0.13, -30, C.blue],
  [0.33, 0.22, 45, C.pink],
  [0.66, 0.16, -15, C.orange],
  [0.8, 0.24, 35, C.green],
  [0.92, 0.12, -40, C.yellow],
  [0.14, 0.33, 60, C.orange],
  [0.87, 0.36, 10, C.blue],
];

function Brand({ u }: { u: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * u }}>
        <Image source={LOGO} style={{ width: 30 * u, height: 30 * u, borderRadius: 8 * u }} />
        <Text style={{ fontFamily: FONT_FILES.black, fontSize: 19 * u, color: C.greenDark, letterSpacing: -0.4 * u }}>
          Noxari <Text style={{ fontSize: 9 * u, letterSpacing: 2 * u }}>CHESS</Text>
        </Text>
      </View>
      <Text style={{ fontFamily: FONT_FILES.bold, fontSize: 11 * u, color: C.dim }}>{today()}</Text>
    </View>
  );
}

function MiniBoard({ moves, size, pieceSet, themeIdx, flipped }: { moves: string[]; size: number; pieceSet: string; themeIdx: number; flipped: boolean }) {
  const theme = BOARD_THEMES[themeIdx] ?? BOARD_THEMES[0];
  const chess = new Chess();
  for (const m of moves) {
    try {
      chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    } catch {
      break;
    }
  }
  const last = moves[moves.length - 1];
  const hl = last ? [last.slice(0, 2), last.slice(2, 4)] : [];
  const sq = size / 8;
  const board = chess.board();
  const rows = flipped ? [...board].reverse().map((r) => [...r].reverse()) : board;
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', flexWrap: 'wrap' }}>
      {rows.map((row, r) =>
        row.map((p, f) => {
          const file = flipped ? 7 - f : f;
          const rank = flipped ? r + 1 : 8 - r;
          const name = `${'abcdefgh'[file]}${rank}`;
          const light = (file + rank) % 2 === 1;
          return (
            <View key={name} style={{ width: sq, height: sq, backgroundColor: light ? theme.light : theme.dark }}>
              {hl.includes(name) && <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.lastMove }]} />}
              {p && <Piece setId={pieceSet} color={p.color} type={p.type} size={sq} />}
            </View>
          );
        })
      )}
    </View>
  );
}

function PlayerChip({ p, color, u, win }: { p: CardPlayer; color: 'w' | 'b'; u: number; win: boolean }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 * u, justifyContent: color === 'w' ? 'flex-start' : 'flex-end' }}>
      {color === 'w' && <Dot color={color} u={u} />}
      <View style={{ flexShrink: 1, alignItems: color === 'w' ? 'flex-start' : 'flex-end' }}>
        <Text numberOfLines={1} style={{ fontFamily: win ? FONT_FILES.black : FONT_FILES.extra, fontSize: 14 * u, color: C.ink }}>
          {p.name}
        </Text>
        {p.sub ? (
          <Text numberOfLines={1} style={{ fontFamily: FONT_FILES.bold, fontSize: 10 * u, color: C.dim }}>
            {p.sub}
          </Text>
        ) : null}
      </View>
      {color === 'b' && <Dot color={color} u={u} />}
    </View>
  );
}

const Dot = ({ color, u }: { color: 'w' | 'b'; u: number }) => (
  <View
    style={{
      width: 14 * u,
      height: 14 * u,
      borderRadius: 4 * u,
      backgroundColor: color === 'w' ? '#FFFFFF' : C.ink,
      borderWidth: 2 * u,
      borderColor: C.ink,
    }}
  />
);

function GameCard({ d, u, pieceSet, themeIdx }: { d: Extract<ShareCardData, { kind: 'game' }>; u: number; pieceSet: string; themeIdx: number }) {
  const draw = d.result === '1/2-1/2';
  const winner = d.result === '1-0' ? d.white : d.result === '0-1' ? d.black : null;
  const title = draw ? 'EMPATE' : d.you === 'won' ? 'VITÓRIA!' : 'VITÓRIA DE';
  const big = draw ? `${d.white.name} × ${d.black.name}` : d.you === 'won' ? `${winner!.name}` : winner!.name;
  const pose: MascotPose = draw ? 'pensa' : d.you === 'lost' ? 'triste' : 'festa';
  const boardSize = 200 * u;
  const flipped = d.youColor === 'b';
  const plies = d.moves.length;
  const score = draw ? '½–½' : d.result.replace('-', '–');
  return (
    <>
      {!draw && d.you !== 'lost' &&
        CONFETTI.map(([x, y, rot, c], i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: x * 360 * u,
              top: y * 450 * u,
              width: 10 * u,
              height: 5 * u,
              borderRadius: 2 * u,
              backgroundColor: c,
              transform: [{ rotate: `${rot}deg` }],
            }}
          />
        ))}
      <Brand u={u} />
      <View style={{ alignItems: 'center', marginTop: 14 * u }}>
        <View style={{ backgroundColor: draw ? C.ink : C.green, borderRadius: 999, paddingHorizontal: 14 * u, paddingVertical: 4 * u, borderBottomWidth: 3 * u, borderBottomColor: draw ? '#1d2420' : C.greenEdge }}>
          <Text style={{ fontFamily: FONT_FILES.black, fontSize: 14 * u, letterSpacing: 2 * u, color: '#FFFFFF' }}>{title}</Text>
        </View>
        <Text style={{ fontFamily: FONT_FILES.black, fontSize: fitSize(big, 30, 20) * u, color: C.ink, marginTop: 6 * u, letterSpacing: -0.5 * u, textAlign: 'center' }}>
          {big}
        </Text>
        {d.series ? <Text style={{ fontFamily: FONT_FILES.extra, fontSize: 12 * u, color: C.greenDark }}>{d.series}</Text> : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 * u }}>
        <View style={{ padding: 5 * u, backgroundColor: C.forest, borderRadius: 12 * u }}>
          <View style={{ borderRadius: 7 * u, overflow: 'hidden' }}>
            <MiniBoard moves={d.moves} size={boardSize} pieceSet={pieceSet} themeIdx={themeIdx} flipped={flipped} />
          </View>
        </View>
        <View style={{ width: 112 * u, alignItems: 'center' }}>
          <Mascot pose={pose} height={Math.min(112 / MASCOT[pose].ratio, 120) * u} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 * u, gap: 8 * u }}>
        <PlayerChip p={d.white} color="w" u={u} win={d.result === '1-0'} />
        <Text style={{ fontFamily: FONT_FILES.black, fontSize: 20 * u, color: C.ink }}>{score}</Text>
        <PlayerChip p={d.black} color="b" u={u} win={d.result === '0-1'} />
      </View>
      <Text numberOfLines={1} style={{ textAlign: 'center', fontFamily: FONT_FILES.bold, fontSize: 11 * u, color: C.dim, marginTop: 8 * u }}>
        {d.reason ? d.reason.charAt(0).toUpperCase() + d.reason.slice(1).toLowerCase() : ''} · {Math.ceil(plies / 2)} lances · {d.event}
      </Text>
    </>
  );
}

function ChampionCard({ d, u }: { d: Extract<ShareCardData, { kind: 'champion' }>; u: number }) {
  const [first, second, third] = d.podium;
  const block = (p: { name: string; detail: string } | undefined, h: number, bg: string, place: number) => (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 * u }}>
      {p ? (
        <>
          <Text numberOfLines={1} style={{ fontFamily: FONT_FILES.black, fontSize: 12.5 * u, color: C.ink, maxWidth: '100%' }}>
            {p.name}
          </Text>
          <View
            style={{
              width: '100%',
              height: h * u,
              backgroundColor: bg,
              borderTopLeftRadius: 10 * u,
              borderTopRightRadius: 10 * u,
              alignItems: 'center',
              paddingTop: 6 * u,
            }}
          >
            <Text style={{ fontFamily: FONT_FILES.black, fontSize: 22 * u, color: C.ink }}>{place}º</Text>
            <Text style={{ fontFamily: FONT_FILES.bold, fontSize: 10 * u, color: C.ink, opacity: 0.8 }}>{p.detail}</Text>
          </View>
        </>
      ) : null}
    </View>
  );
  return (
    <>
      {CONFETTI.map(([x, y, rot, c], i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: x * 360 * u,
            top: (y + 0.04) * 450 * u,
            width: 10 * u,
            height: 5 * u,
            borderRadius: 2 * u,
            backgroundColor: c,
            transform: [{ rotate: `${rot}deg` }],
          }}
        />
      ))}
      <Brand u={u} />
      <View style={{ alignItems: 'center', marginTop: 14 * u }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 * u }}>
          <View
            style={{
              width: 78 * u,
              height: 78 * u,
              borderRadius: 39 * u,
              backgroundColor: C.yellow,
              alignItems: 'center',
              justifyContent: 'center',
              borderBottomWidth: 4 * u,
              borderBottomColor: '#D69A12',
            }}
          >
            <Icon name="trophy" size={42 * u} color={C.ink} strokeWidth={2.2} />
          </View>
          <Mascot pose="trofeu" height={96 * u} />
        </View>
        <Text style={{ fontFamily: FONT_FILES.black, fontSize: 12 * u, letterSpacing: 3 * u, color: C.greenDark, marginTop: 10 * u }}>
          {d.isYou ? 'VOCÊ É CAMPEÃO!' : 'CAMPEÃO DO TORNEIO'}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * u, marginTop: 4 * u }}>
          {d.champion.roster ? <BotAvatar bot={d.champion.roster} size={34 * u} /> : null}
          <Text style={{ fontFamily: FONT_FILES.black, fontSize: fitSize(d.champion.name, 32, 18) * u, color: C.ink }}>
            {d.champion.name}
          </Text>
        </View>
        <Text numberOfLines={1} style={{ fontFamily: FONT_FILES.extra, fontSize: 15 * u, color: C.ink, marginTop: 2 * u, maxWidth: 320 * u }}>
          {d.tournament}
        </Text>
        <Text style={{ fontFamily: FONT_FILES.bold, fontSize: 10.5 * u, color: C.dim, marginTop: 2 * u }}>{d.meta}</Text>
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 * u, paddingHorizontal: 8 * u }}>
        {block(second, 62, '#D9DED9', 2)}
        {block(first, 96, C.yellow, 1)}
        {block(third, 44, '#E8B183', 3)}
      </View>
    </>
  );
}

/** Painel com a prévia da imagem e o botão de baixar/compartilhar. */
export function ShareCardSheet({
  visible,
  data,
  onClose,
  pieceSet,
  themeIdx,
}: {
  visible: boolean;
  data: ShareCardData | null;
  onClose: () => void;
  pieceSet: string;
  themeIdx: number;
}) {
  const { width, height } = useWindowDimensions();
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  /** No navegador a captura sai na resolução da tela: usa uma cópia escondida em 1080×1350. */
  const bigRef = useRef<React.ComponentRef<typeof View>>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  // Tamanho da prévia: cabe na tela; a imagem sai com a densidade do aparelho (≈ 1080×1350 num celular)
  const w = Math.min(width - 40, 380, (height - 230) / 1.25);
  const u = w / 360;

  const save = async () => {
    const target = Platform.OS === 'web' ? bigRef.current : ref.current;
    if (!target || saving || !data) return;
    setSaving(true);
    setMsg(null);
    try {
      const how = await saveViewAsImage(target, data.kind === 'game' ? 'noxari-partida' : 'noxari-campeao', { width: 1080, height: 1350 });
      if (how === 'downloaded') setMsg('Imagem baixada!');
    } catch (e: any) {
      setMsg(`Não foi possível salvar a imagem: ${e?.message ?? e}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet visible={visible} title={data?.kind === 'champion' ? 'IMAGEM DO CAMPEÃO' : 'IMAGEM DA PARTIDA'} onClose={onClose}>
      {data && (
        <View style={{ alignItems: 'center', gap: 14 }}>
          <View
            ref={ref}
            collapsable={false}
            style={{ width: w, height: w * 1.25, backgroundColor: C.cream, borderRadius: 18 * u, padding: 18 * u, overflow: 'hidden' }}
          >
            {data.kind === 'game' ? <GameCard d={data} u={u} pieceSet={pieceSet} themeIdx={themeIdx} /> : <ChampionCard d={data} u={u} />}
          </View>
          {Platform.OS === 'web' && (
            <View pointerEvents="none" style={{ position: 'absolute', left: -5000, top: 0 }}>
              <View
                ref={bigRef}
                collapsable={false}
                style={{ width: 1080, height: 1350, backgroundColor: C.cream, padding: 54, overflow: 'hidden' }}
              >
                {data.kind === 'game' ? <GameCard d={data} u={3} pieceSet={pieceSet} themeIdx={themeIdx} /> : <ChampionCard d={data} u={3} />}
              </View>
            </View>
          )}
          <Pressable
            onPress={save}
            disabled={saving}
            accessibilityLabel="Baixar imagem"
            style={({ pressed }) => [styles.btn, { width: w }, pressed && { transform: [{ translateY: 3 }], borderBottomWidth: 2 }, saving && { opacity: 0.6 }]}
          >
            <Icon name="import" size={18} color={colors.onRed} />
            <Text style={styles.btnText}>{saving ? 'SALVANDO…' : 'BAIXAR IMAGEM'}</Text>
          </Pressable>
          {msg ? <Text style={styles.msg}>{msg}</Text> : null}
        </View>
      )}
    </Sheet>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    btn: {
      height: 50,
      borderRadius: 14,
      backgroundColor: colors.red,
      borderBottomWidth: 5,
      borderBottomColor: colors.redDark,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    btnText: { color: colors.onRed, fontFamily: FONT_FILES.black, fontSize: 15, letterSpacing: 1 },
    msg: { color: colors.textDim, fontFamily: FONT_FILES.bold, fontSize: 13, textAlign: 'center' },
  })
);
