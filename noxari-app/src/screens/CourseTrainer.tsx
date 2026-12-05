import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BoardArrow, BoardView } from '../components/BoardView';
import { Header, PrimaryButton, SecondaryButton, ui } from '../components/play/ui';
import { Piece } from '../components/Piece';
import { Icon } from '../components/Icon';
import { BOARD_THEMES, colors, fonts, themed } from '../theme';
import type { AnalysisPrefs } from './AnalysisScreen';
import {
  Course,
  CourseLine,
  CourseProgress,
  COURSES,
  courseStats,
  coursePositions,
  gradeLine,
  isLearned,
  isMastered,
  lineKey,
  linePlies,
  loadCourseProgress,
  nextLine,
  saveCourseProgress,
} from '../training/courses';
import { loadTrainer } from '../training/repertoire';
import { formatMoves, ProgressBar, TrainBubble, useBoardSize } from './trainKit';

type View_ = { kind: 'catalog' } | { kind: 'course'; course: Course } | { kind: 'drill'; course: Course; line: CourseLine; mode: 'learn' | 'review'; n: number };

/** Repertórios de abertura para aprender (até os que a pessoa nunca jogou), no estilo Lotus. */
export function CourseTrainer({ prefs, onClose }: { prefs: AnalysisPrefs; onClose: () => void }) {
  const [view, setView] = useState<View_>({ kind: 'catalog' });
  const [side, setSide] = useState<'w' | 'b'>('w');
  const [prog, setProg] = useState<CourseProgress>({});
  const [plays, setPlays] = useState<Set<string>>(new Set());
  // Cada treino de linha monta o tabuleiro do zero (mesmo repetindo a mesma linha)
  const nonce = useRef(0);
  const drill = (course: Course, line: CourseLine, mode: 'learn' | 'review'): View_ => ({ kind: 'drill', course, line, mode, n: ++nonce.current });

  useEffect(() => {
    loadCourseProgress().then(setProg);
    // Aberturas que a pessoa já joga (se ela montou o treino com as partidas dela)
    loadTrainer().then((d) => {
      if (!d) return;
      const mine = new Set(d.cards.map((c) => c.key));
      setPlays(new Set(COURSES.filter((c) => [...coursePositions(c)].filter((k) => mine.has(k)).length >= 2).map((c) => c.id)));
    });
  }, []);

  const save = (p: CourseProgress) => {
    setProg(p);
    saveCourseProgress(p);
  };

  if (view.kind === 'drill') {
    return (
      <LineDrill
        key={view.n}
        prefs={prefs}
        course={view.course}
        line={view.line}
        mode={view.mode}
        onDone={(mistakes) => {
          const p = gradeLine(prog, lineKey(view.course, view.line), mistakes, view.mode === 'learn');
          save(p);
          return p;
        }}
        onNext={(p) => {
          const n = nextLine(view.course, p, Date.now(), lineKey(view.course, view.line));
          setView(n ? drill(view.course, n.line, n.mode) : { kind: 'course', course: view.course });
        }}
        onBack={() => setView({ kind: 'course', course: view.course })}
      />
    );
  }

  if (view.kind === 'course') {
    const c = view.course;
    const st = courseStats(c, prog);
    const next = nextLine(c, prog);
    return (
      <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
        <Header title={c.name.toUpperCase()} onBack={() => setView({ kind: 'catalog' })} />
        <ScrollView style={ui.scroll} contentContainerStyle={ui.content}>
          <View style={s.courseHero}>
            <SideBadge side={c.side} pieceSet={prefs.pieceSet} size={54} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.courseStart}>{c.start}</Text>
              <Text style={s.coursePlan}>{c.plan}</Text>
            </View>
          </View>
          <View style={s.statsRow}>
            <MiniStat value={`${st.learned}/${st.total}`} label="aprendidas" />
            <MiniStat value={`${st.mastered}`} label="dominadas" />
            <MiniStat value={`${st.due}`} label="para revisar" hot={st.due > 0} />
          </View>
          <ProgressBar value={st.total ? (st.learned + st.mastered) / (2 * st.total) : 0} />
          {next ? (
            <PrimaryButton
              icon="play"
              label={next.mode === 'review' ? `REVISAR (${st.due})` : st.learned === 0 ? 'COMEÇAR A APRENDER' : 'APRENDER A PRÓXIMA'}
              onPress={() => setView(drill(c, next.line, next.mode))}
            />
          ) : (
            <View style={s.allDone}>
              <Icon name="check" size={18} color={colors.redDark} />
              <Text style={s.allDoneText}>Tudo em dia! As próximas revisões aparecem aqui quando chegar a hora.</Text>
            </View>
          )}
          <Text style={s.section}>LINHAS DO REPERTÓRIO</Text>
          {c.lines.map((l) => {
            const p = prog[lineKey(c, l)];
            const state = isMastered(p) ? 'Dominada' : isLearned(p) ? (p!.due <= Date.now() ? 'Revisar agora' : 'Aprendendo') : 'Nova';
            const color = isMastered(p) ? colors.red : isLearned(p) ? (p!.due <= Date.now() ? colors.orange : colors.yellow) : colors.border;
            const sans = l.moves.split(' ');
            return (
              <Pressable
                key={l.name}
                onPress={() => setView(drill(c, l, isLearned(p) && p!.box > 0 ? 'review' : 'learn'))}
                style={({ pressed }) => [s.lineRow, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel={`${l.name}, ${state}`}
              >
                <View style={[s.dot, { backgroundColor: color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.lineName} numberOfLines={1}>
                    {l.name}
                  </Text>
                  <Text style={s.lineMoves} numberOfLines={1}>
                    {formatMoves(sans)}
                  </Text>
                </View>
                <Text style={[s.lineState, { color: isLearned(p) ? colors.text : colors.textMuted }]}>{state}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const list = COURSES.filter((c) => c.side === side);
  return (
    <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
      <Header title="REPERTÓRIOS" onBack={onClose} />
      <ScrollView style={ui.scroll} contentContainerStyle={ui.content}>
        <Text style={s.intro}>
          Escolha uma abertura e aprenda as linhas principais lance a lance. Depois o app pede para você repetir de memória, no
          tempo certo, até virar automático.
        </Text>
        <View style={ui.segment}>
          {(['w', 'b'] as const).map((x) => (
            <Pressable key={x} onPress={() => setSide(x)} style={[ui.segmentItem, side === x && ui.segmentActive]} accessibilityRole="button">
              <Text style={[ui.segmentText, side === x && ui.segmentTextActive]}>{x === 'w' ? 'De brancas' : 'De pretas'}</Text>
            </Pressable>
          ))}
        </View>
        {list.map((c) => {
          const st = courseStats(c, prog);
          return (
            <Pressable
              key={c.id}
              onPress={() => setView({ kind: 'course', course: c })}
              style={({ pressed }) => [s.card, pressed && { transform: [{ translateY: 2 }], borderBottomWidth: 2, marginBottom: 2 }]}
              accessibilityRole="button"
              accessibilityLabel={c.name}
            >
              <SideBadge side={c.side} pieceSet={prefs.pieceSet} size={46} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={s.cardTitle}>{c.name}</Text>
                  {plays.has(c.id) && <Tag text="VOCÊ JÁ JOGA" color={colors.blue} />}
                  {st.due > 0 && <Tag text={`${st.due} PARA REVISAR`} color={colors.orange} />}
                </View>
                <Text style={s.cardSub} numberOfLines={1}>
                  {c.start} · {c.level}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <View style={{ flex: 1 }}>
                    <ProgressBar value={st.learned / st.total} height={6} />
                  </View>
                  <Text style={s.cardCount}>
                    {st.learned}/{st.total}
                  </Text>
                </View>
              </View>
              <Icon name="next" size={18} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------- Treino de uma linha ----------------

function LineDrill({
  prefs,
  course,
  line,
  mode,
  onDone,
  onNext,
  onBack,
}: {
  prefs: AnalysisPrefs;
  course: Course;
  line: CourseLine;
  mode: 'learn' | 'review';
  onDone: (mistakes: number) => CourseProgress;
  onNext: (p: CourseProgress) => void;
  onBack: () => void;
}) {
  const plies = useMemo(() => linePlies(line), [line]);
  const [idx, setIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<{ from: string; to: string } | null>(null);
  const [showHelp, setShowHelp] = useState(mode === 'learn');
  const [finished, setFinished] = useState<CourseProgress | null>(null);
  const boardSize = useBoardSize(350);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const done = idx >= plies.length;
  const myTurn = !done && plies[idx].fen.split(' ')[1] === course.side;

  // Lance do adversário: sai sozinho
  useEffect(() => {
    if (done || myTurn) return;
    timer.current = setTimeout(() => setIdx((i) => i + 1), idx === 0 ? 350 : 550);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [idx, done, myTurn]);

  useEffect(() => {
    if (done && !finished) setFinished(onDone(mistakes));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const onMove = (from: string, to: string) => {
    if (!myTurn) return;
    const want = plies[idx];
    if (from === want.from && to === want.to) {
      setWrong(null);
      setShowHelp(mode === 'learn');
      setIdx(idx + 1);
    } else {
      setMistakes((m) => m + 1);
      setWrong({ from, to });
      setShowHelp(true);
    }
  };

  const fen = done ? plies[plies.length - 1].after : plies[idx].fen;
  const last = idx > 0 ? plies[idx - 1] : null;
  const arrows: BoardArrow[] =
    myTurn && showHelp ? [{ from: plies[idx].from, to: plies[idx].to, width: 9, color: wrong ? '#e5242b' : '#58CC65', opacity: 0.85 } as BoardArrow] : [];
  const mine = plies.filter((p) => p.fen.split(' ')[1] === course.side).length;
  const myDone = plies.slice(0, idx).filter((p) => p.fen.split(' ')[1] === course.side).length;

  let bubble: { title: string; text?: string; tone?: 'good' | 'bad'; pose: 'ensina' | 'festa' | 'triste' | 'pensa' };
  if (done) {
    bubble =
      mistakes === 0
        ? { pose: 'festa', tone: 'good', title: mode === 'learn' ? 'Linha aprendida!' : 'Perfeito, de memória!', text: mode === 'learn' ? 'Ela volta amanhã para você repetir sem as setas.' : 'Essa linha vai ficar mais tempo sem aparecer.' }
        : { pose: 'triste', tone: 'bad', title: `Linha concluída com ${mistakes} erro${mistakes > 1 ? 's' : ''}`, text: 'Ela volta daqui a pouco para você fixar.' };
  } else if (!myTurn) {
    bubble = { pose: 'pensa', title: 'Vez do adversário…' };
  } else if (wrong) {
    bubble = { pose: 'triste', tone: 'bad', title: `Não é esse. Jogue ${plies[idx].san}`, text: 'Siga a seta para continuar a linha.' };
  } else if (mode === 'learn') {
    bubble = { pose: 'ensina', title: `Jogue ${plies[idx].san}`, text: 'Siga a seta verde. Preste atenção: depois vou pedir de memória.' };
  } else {
    bubble = { pose: 'pensa', title: 'Qual é o seu lance aqui?', text: `${myDone + 1}º lance seu de ${mine}.` };
  }

  return (
    <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
      <Header title={course.name.toUpperCase()} onBack={onBack} />
      <ScrollView style={ui.scroll} contentContainerStyle={{ paddingBottom: 28, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <View style={s.drillTop}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Tag text={mode === 'learn' ? 'APRENDENDO' : 'REVISÃO'} color={mode === 'learn' ? colors.blue : colors.orange} />
            <Text style={s.drillLine} numberOfLines={1}>
              {line.name}
            </Text>
          </View>
          <View style={{ marginTop: 8 }}>
            <ProgressBar value={mine ? myDone / mine : 0} height={6} />
          </View>
        </View>
        <View style={{ alignSelf: 'center', width: boardSize, height: boardSize }}>
          <BoardView
            fen={fen}
            size={boardSize}
            onMove={onMove}
            flipped={course.side === 'b'}
            theme={BOARD_THEMES[prefs.themeIdx]}
            pieceSet={prefs.pieceSet}
            animation={prefs.animation}
            arrows={arrows}
            interactive={myTurn}
            lastMove={wrong ?? (last ? { from: last.from, to: last.to } : null)}
            lastMoveColor={wrong ? '#e5242b' : null}
          />
        </View>
        <Text style={s.drillMoves} numberOfLines={2}>
          {formatMoves(plies.slice(0, idx).map((p) => p.san)) || 'Posição inicial'}
        </Text>
        <TrainBubble pose={bubble.pose} tone={bubble.tone} title={bubble.title} text={bubble.text} />
        <View style={{ marginHorizontal: 12, marginTop: 14, gap: 10 }}>
          {done ? (
            <>
              <PrimaryButton icon="next" label="PRÓXIMA LINHA" onPress={() => onNext(finished ?? {})} />
              <SecondaryButton icon="list" label="VOLTAR AO CURSO" onPress={onBack} />
            </>
          ) : (
            myTurn &&
            mode === 'review' &&
            !showHelp && <SecondaryButton icon="eye" label="NÃO LEMBRO (MOSTRAR)" onPress={() => { setShowHelp(true); setMistakes((m) => m + 1); }} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------- Pecinhas ----------------

function SideBadge({ side, pieceSet, size }: { side: 'w' | 'b'; pieceSet: string; size: number }) {
  return (
    <View style={[s.badge, { width: size, height: size, borderRadius: size / 3.2, backgroundColor: side === 'w' ? colors.surfaceAlt : colors.forest }]}>
      <Piece setId={pieceSet} color={side} type="k" size={size * 0.72} />
    </View>
  );
}

function Tag({ text, color }: { text: string; color: string }) {
  return (
    <View style={[s.tag, { backgroundColor: color }]}>
      <Text style={s.tagText}>{text}</Text>
    </View>
  );
}

function MiniStat({ value, label, hot }: { value: string; label: string; hot?: boolean }) {
  return (
    <View style={[s.mini, hot && { borderColor: colors.orange }]}>
      <Text style={[s.miniValue, hot && { color: colors.orange }]}>{value}</Text>
      <Text style={s.miniLabel}>{label}</Text>
    </View>
  );
}

const s = themed(() =>
  StyleSheet.create({
    intro: { color: colors.textDim, fontSize: 14, lineHeight: 20, fontFamily: 'Nunito_600SemiBold' },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 20,
      borderWidth: 2,
      borderBottomWidth: 4,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    cardTitle: { color: colors.text, fontSize: 17, fontFamily: 'Nunito_900Black' },
    cardSub: { color: colors.textMuted, fontSize: 12, fontFamily: 'Nunito_700Bold' },
    cardCount: { color: colors.textDim, fontSize: 12, fontFamily: fonts.condensedHeavy },
    badge: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.border },
    tag: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
    tagText: { color: '#FFFFFF', fontSize: 9.5, letterSpacing: 0.4, fontFamily: fonts.condensedHeavy },
    courseHero: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
    courseStart: { color: colors.text, fontSize: 15, fontFamily: fonts.condensedHeavy },
    coursePlan: { color: colors.textDim, fontSize: 14, lineHeight: 20, fontFamily: 'Nunito_600SemiBold' },
    statsRow: { flexDirection: 'row', gap: 8 },
    mini: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      borderRadius: 16,
      borderWidth: 2,
      borderBottomWidth: 4,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    miniValue: { color: colors.text, fontSize: 22, fontFamily: fonts.condensedHeavy },
    miniLabel: { color: colors.textMuted, fontSize: 11, fontFamily: 'Nunito_700Bold' },
    allDone: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: colors.surfaceAlt },
    allDoneText: { flex: 1, color: colors.text, fontSize: 13, fontFamily: 'Nunito_700Bold' },
    section: { color: colors.textDim, fontFamily: fonts.condensed, fontSize: 12, letterSpacing: 1.8, marginTop: 8 },
    lineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.border,
    },
    dot: { width: 12, height: 12, borderRadius: 6 },
    lineName: { color: colors.text, fontSize: 14, fontFamily: 'Nunito_800ExtraBold' },
    lineMoves: { color: colors.textMuted, fontSize: 12, fontFamily: 'Nunito_600SemiBold', marginTop: 1 },
    lineState: { fontSize: 12, fontFamily: 'Nunito_800ExtraBold' },
    drillTop: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 10 },
    drillLine: { flex: 1, color: colors.text, fontSize: 15, fontFamily: 'Nunito_900Black' },
    drillMoves: { color: colors.textMuted, fontSize: 12, fontFamily: 'Nunito_700Bold', marginHorizontal: 14, marginTop: 8 },
  })
);
