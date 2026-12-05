import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chess } from 'chess.js';
import { BoardArrow, BoardView } from '../components/BoardView';
import { Header, PrimaryButton, SecondaryButton, ui } from '../components/play/ui';
import { BOARD_THEMES, colors, fonts, themed } from '../theme';
import type { AnalysisPrefs } from './AnalysisScreen';
import {
  loadPuzzleStats,
  pickPuzzle,
  Puzzle,
  PuzzleStats,
  savePuzzleStats,
  scorePuzzle,
  themeLabel,
  THEMES,
} from '../training/puzzles';
import { Stat, TrainBubble, useBoardSize } from './trainKit';

type Status = 'intro' | 'play' | 'wrong' | 'solved' | 'shown';

/** Treino de táticas: problemas do Lichess perto do seu rating, por tema. */
export function PuzzleTrainer({ prefs, onClose }: { prefs: AnalysisPrefs; onClose: () => void }) {
  const [stats, setStats] = useState<PuzzleStats | null>(null);
  const [theme, setTheme] = useState('all');
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [fen, setFen] = useState('');
  const [idx, setIdx] = useState(0); // próximo lance esperado em puzzle.moves
  const [status, setStatus] = useState<Status>('intro');
  const [counted, setCounted] = useState(false); // já valeu para o rating?
  const [delta, setDelta] = useState(0);
  const [last, setLast] = useState<{ from: string; to: string } | null>(null);
  const [bad, setBad] = useState<{ from: string; to: string } | null>(null);
  const [hint, setHint] = useState(false);
  const [empty, setEmpty] = useState(false);
  const boardSize = useBoardSize(390);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    loadPuzzleStats().then(setStats);
  }, []);

  const play = (f: string, uci: string) => {
    const c = new Chess(f);
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' });
    setLast({ from: m.from, to: m.to });
    return c.fen();
  };

  const start = useCallback(
    (s: PuzzleStats, th: string) => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      const p = pickPuzzle(s, th);
      setEmpty(!p);
      if (!p) return;
      setPuzzle(p);
      setFen(p.fen);
      setIdx(0);
      setLast(null);
      setBad(null);
      setHint(false);
      setCounted(false);
      setDelta(0);
      setStatus('play');
      // O 1º lance é do adversário: mostra a posição e depois joga
      later(() => {
        setFen(play(p.fen, p.moves[0]));
        setIdx(1);
      }, 650);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const finish = (solved: boolean) => {
    if (!stats || !puzzle || counted) return;
    const ns = scorePuzzle(stats, puzzle, solved);
    setDelta(ns.rating - stats.rating);
    setStats(ns);
    savePuzzleStats(ns);
    setCounted(true);
  };

  const onMove = (from: string, to: string) => {
    if (!puzzle || (status !== 'play' && status !== 'wrong') || idx === 0) return;
    const want = puzzle.moves[idx];
    const c = new Chess(fen);
    let m;
    try {
      m = c.move({ from, to, promotion: want && want.slice(0, 4) === from + to && want[4] ? want[4] : 'q' });
    } catch {
      return;
    }
    // Qualquer mate também vale (como no Lichess)
    if (from + to === want.slice(0, 4) || c.isCheckmate()) {
      if (status === 'wrong') setStatus('play');
      setBad(null);
      setHint(false);
      setLast({ from: m.from, to: m.to });
      setFen(c.fen());
      const nextIdx = idx + 1;
      if (nextIdx >= puzzle.moves.length || c.isCheckmate()) {
        setIdx(puzzle.moves.length);
        setStatus('solved');
        finish(!counted);
        return;
      }
      setIdx(nextIdx);
      const reply = puzzle.moves[nextIdx];
      const afterUser = c.fen();
      later(() => {
        setFen(play(afterUser, reply));
        setIdx(nextIdx + 1);
      }, 450);
    } else {
      setBad({ from, to });
      setStatus('wrong');
      finish(false);
    }
  };

  // Mostra o resto da solução, lance a lance
  const showSolution = () => {
    if (!puzzle) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStatus('shown');
    setBad(null);
    finish(false);
    let f = fen;
    puzzle.moves.slice(idx).forEach((uci, i) => {
      later(() => {
        f = play(f, uci);
        setFen(f);
        setIdx(idx + i + 1);
      }, 500 * (i + 1));
    });
  };

  const userColor = puzzle ? (puzzle.fen.split(' ')[1] === 'w' ? 'b' : 'w') : 'w';
  const myTurn = !!puzzle && idx > 0 && idx < puzzle.moves.length && idx % 2 === 1;
  const arrows: BoardArrow[] = useMemo(() => {
    if (!puzzle || !myTurn) return [];
    const want = puzzle.moves[idx];
    if (status === 'wrong') return [{ from: want.slice(0, 2), to: want.slice(2, 4), width: 9, color: '#58CC65', opacity: 0.85 } as BoardArrow];
    return [];
  }, [puzzle, myTurn, idx, status]);

  if (!stats) {
    return (
      <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
        <ActivityIndicator style={{ marginTop: 80 }} color={colors.text} />
      </SafeAreaView>
    );
  }

  const lado = userColor === 'w' ? 'Brancas' : 'Pretas';
  const themesShown = puzzle ? puzzle.themes.map(themeLabel).filter(Boolean).slice(0, 3).join(' · ') : '';
  let bubble: { pose: 'pensa' | 'festa' | 'triste' | 'lupa'; tone?: 'good' | 'bad'; title: string; text?: string };
  if (status === 'solved')
    bubble =
      delta >= 0
        ? { pose: 'festa', tone: 'good', title: `Resolvido! +${delta}`, text: themesShown ? `Tema: ${themesShown}.` : undefined }
        : { pose: 'pensa', title: `Concluído (${delta})`, text: `Não valeu ponto porque teve um erro no caminho.${themesShown ? ` Tema: ${themesShown}.` : ''}` };
  else if (status === 'wrong')
    bubble = { pose: 'triste', tone: 'bad', title: `Não é esse. ${delta ? `${delta}` : ''}`, text: 'A seta mostra o lance certo: jogue para ver o resto, ou peça a solução.' };
  else if (status === 'shown') bubble = { pose: 'lupa', title: 'Solução', text: themesShown ? `Tema: ${themesShown}.` : undefined };
  else if (!myTurn) bubble = { pose: 'pensa', title: idx === 0 ? 'Olha o lance do adversário…' : 'Resposta do adversário…' };
  else bubble = { pose: 'pensa', title: `Sua vez: melhor lance das ${lado}`, text: hint && puzzle ? `Dica: mexa a peça de ${puzzle.moves[idx].slice(0, 2)}.` : `Problema de rating ${puzzle?.rating}.` };

  return (
    <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
      <Header title="TÁTICAS" onBack={onClose} />
      <ScrollView style={ui.scroll} contentContainerStyle={{ paddingBottom: 28, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <View style={s.stats}>
          <Stat value={`${stats.rating}`} label="seu rating" />
          <Stat value={`${stats.streak}`} label="sequência" color={stats.streak >= 3 ? colors.orange : undefined} />
          <Stat value={`${stats.solved}`} label="resolvidos" />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.themes}>
          {THEMES.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => {
                setTheme(t.id);
                if (status !== 'intro') start(stats, t.id);
              }}
              style={[s.theme, theme === t.id && s.themeOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: theme === t.id }}
            >
              <Text style={[s.themeText, theme === t.id && s.themeTextOn]}>{t.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {status === 'intro' || !puzzle ? (
          <View style={{ paddingHorizontal: 16, gap: 14, marginTop: 8 }}>
            <TrainBubble
              pose="lupa"
              title="10.000 problemas de verdade"
              text="Tirados de partidas reais do Lichess. Eu escolho perto do seu nível: acertou, o rating sobe e os próximos ficam mais difíceis."
            />
            {empty && <Text style={s.empty}>Nenhum problema novo desse tema agora. Escolha outro tema.</Text>}
            <PrimaryButton icon="play" label="COMEÇAR" onPress={() => start(stats, theme)} />
          </View>
        ) : (
          <>
            <View style={{ alignSelf: 'center', width: boardSize, height: boardSize, marginTop: 4 }}>
              <BoardView
                fen={fen}
                size={boardSize}
                onMove={onMove}
                flipped={userColor === 'b'}
                theme={BOARD_THEMES[prefs.themeIdx]}
                pieceSet={prefs.pieceSet}
                animation={prefs.animation}
                arrows={arrows}
                interactive={myTurn && (status === 'play' || status === 'wrong')}
                lastMove={bad ?? (hint && myTurn ? { from: puzzle.moves[idx].slice(0, 2), to: puzzle.moves[idx].slice(0, 2) } : last)}
                lastMoveColor={bad ? '#e5242b' : hint && myTurn ? '#FFC83D' : null}
              />
            </View>
            <TrainBubble pose={bubble.pose} tone={bubble.tone} title={bubble.title} text={bubble.text} />
            <View style={s.actions}>
              {status === 'solved' || status === 'shown' ? (
                <PrimaryButton icon="next" label="PRÓXIMO PROBLEMA" onPress={() => start(stats, theme)} />
              ) : (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton icon="eye" label="DICA" onPress={() => setHint(true)} disabled={!myTurn || hint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton icon="list" label="SOLUÇÃO" onPress={showSolution} disabled={idx === 0} />
                  </View>
                </View>
              )}
              {status !== 'solved' && status !== 'shown' && (
                <Pressable onPress={() => start(stats, theme)} accessibilityRole="button">
                  <Text style={s.skip}>Pular este problema</Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = themed(() =>
  StyleSheet.create({
    stats: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 6 },
    themes: { gap: 6, paddingHorizontal: 16, paddingVertical: 12 },
    theme: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    themeOn: { backgroundColor: colors.orange, borderColor: colors.orangeDark },
    themeText: { color: colors.textDim, fontSize: 13, fontFamily: 'Nunito_800ExtraBold' },
    themeTextOn: { color: '#FFFFFF' },
    actions: { marginHorizontal: 12, marginTop: 14, gap: 10 },
    skip: { color: colors.textMuted, textAlign: 'center', fontSize: 13, fontFamily: 'Nunito_700Bold', textDecorationLine: 'underline' },
    empty: { color: colors.danger, fontSize: 13, fontFamily: 'Nunito_700Bold' },
  })
);
