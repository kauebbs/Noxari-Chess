import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header, ui } from '../components/play/ui';
import { MascotHero, Tone, toneColors } from '../components/poster';
import { Icon, IconName } from '../components/Icon';
import { colors, fonts, themed } from '../theme';
import type { AnalysisPrefs } from './AnalysisScreen';
import { CourseTrainer } from './CourseTrainer';
import { PuzzleTrainer } from './PuzzleTrainer';
import { OpeningTrainer } from './OpeningTrainer';
import { COURSES, courseStats, loadCourseProgress } from '../training/courses';
import { loadPuzzleStats, PuzzleStats } from '../training/puzzles';
import { loadTrainer } from '../training/repertoire';
import { ProgressBar } from './trainKit';

type Screen = 'hub' | 'puzzles' | 'courses' | 'mine';

/** Central de treino: táticas, repertórios de abertura e o treino montado com as suas partidas. */
export function TrainingHub({ prefs, onClose }: { prefs: AnalysisPrefs; onClose: () => void }) {
  const [screen, setScreen] = useState<Screen>('hub');
  const [puz, setPuz] = useState<PuzzleStats | null>(null);
  const [courses, setCourses] = useState({ learned: 0, total: 0, due: 0 });
  const [mine, setMine] = useState<string | null>(null);

  const refresh = useCallback(() => {
    loadPuzzleStats().then(setPuz);
    loadCourseProgress().then((p) => {
      const all = COURSES.map((c) => courseStats(c, p));
      setCourses({
        learned: all.reduce((a, x) => a + x.learned, 0),
        total: all.reduce((a, x) => a + x.total, 0),
        due: all.reduce((a, x) => a + x.due, 0),
      });
    });
    loadTrainer().then((d) => setMine(d ? `${d.user} · ${d.cards.length} posições` : null));
  }, []);
  useEffect(() => {
    if (screen === 'hub') refresh();
  }, [screen, refresh]);

  const back = () => setScreen('hub');
  if (screen === 'puzzles') return <PuzzleTrainer prefs={prefs} onClose={back} />;
  if (screen === 'courses') return <CourseTrainer prefs={prefs} onClose={back} />;
  if (screen === 'mine') return <OpeningTrainer prefs={prefs} onClose={back} />;

  const solvedRate = puz && puz.solved + puz.failed > 0 ? Math.round((puz.solved / (puz.solved + puz.failed)) * 100) : null;
  return (
    <SafeAreaView style={ui.screen} edges={['top', 'bottom']}>
      <Header title="TREINAR" onBack={onClose} />
      <ScrollView style={ui.scroll} contentContainerStyle={ui.content}>
        <MascotHero pose="ensina" tone="yellow" title={'Hora de\ntreinar!'} text="Um pouco por dia rende mais que muito de uma vez." mascotHeight={120} />

        <TrainCard
          tone="orange"
          icon="zap"
          title="Táticas"
          subtitle="10.000 problemas de partidas reais, no seu nível"
          chips={puz ? [`Rating ${puz.rating}`, `${puz.solved} resolvidos`, ...(puz.streak >= 2 ? [`🔥 ${puz.streak} seguidos`] : [])] : []}
          progress={solvedRate !== null ? solvedRate / 100 : undefined}
          progressLabel={solvedRate !== null ? `${solvedRate}% de acerto` : undefined}
          cta="RESOLVER"
          onPress={() => setScreen('puzzles')}
        />
        <TrainCard
          tone="green"
          icon="layers"
          title="Repertórios de abertura"
          subtitle={`${COURSES.length} aberturas para aprender: Italiana, Siciliana, Francesa, Caro-Kann…`}
          chips={[`${courses.learned}/${courses.total} linhas`, ...(courses.due ? [`${courses.due} para revisar`] : [])]}
          progress={courses.total ? courses.learned / courses.total : 0}
          cta={courses.due ? 'REVISAR' : 'APRENDER'}
          onPress={() => setScreen('courses')}
        />
        <TrainCard
          tone="blue"
          icon="import"
          title="Suas aberturas"
          subtitle="Eu leio suas partidas do Chess.com ou Lichess e treino onde você erra."
          chips={mine ? [mine] : ['Ainda não montado']}
          cta={mine ? 'TREINAR' : 'MONTAR'}
          onPress={() => setScreen('mine')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function TrainCard({
  tone,
  icon,
  title,
  subtitle,
  chips,
  progress,
  progressLabel,
  cta,
  onPress,
}: {
  tone: Tone;
  icon: IconName;
  title: string;
  subtitle: string;
  chips: string[];
  progress?: number;
  progressLabel?: string;
  cta: string;
  onPress: () => void;
}) {
  const t = toneColors(tone);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [s.card, pressed && { transform: [{ translateY: 3 }], borderBottomWidth: 2, marginBottom: 2 }]}
    >
      <View style={[s.top, { backgroundColor: t.fill, borderBottomColor: t.edge }]}>
        <View style={[s.iconBox, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
          <Icon name={icon} size={26} color={t.fg} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: t.fg }]}>{title}</Text>
          <Text style={[s.subtitle, { color: t.fg }]}>{subtitle}</Text>
        </View>
      </View>
      <View style={s.body}>
        <View style={s.chips}>
          {chips.map((c) => (
            <View key={c} style={s.chip}>
              <Text style={s.chipText}>{c}</Text>
            </View>
          ))}
        </View>
        {progress !== undefined && (
          <View style={{ gap: 4 }}>
            <ProgressBar value={progress} color={t.fill} />
            {progressLabel ? <Text style={s.progressLabel}>{progressLabel}</Text> : null}
          </View>
        )}
        <View style={[s.cta, { backgroundColor: t.fill, borderColor: t.edge }]}>
          <Text style={[s.ctaText, { color: t.fg }]}>{cta}</Text>
          <Icon name="next" size={16} color={t.fg} />
        </View>
      </View>
    </Pressable>
  );
}

const s = themed(() =>
  StyleSheet.create({
    card: {
      borderRadius: 24,
      borderWidth: 2,
      borderBottomWidth: 5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 3 },
    iconBox: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 20, fontFamily: 'Nunito_900Black' },
    subtitle: { fontSize: 13, lineHeight: 18, fontFamily: 'Nunito_700Bold', opacity: 0.92, marginTop: 1 },
    body: { padding: 14, gap: 12 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.surfaceAlt },
    chipText: { color: colors.text, fontSize: 12, fontFamily: 'Nunito_800ExtraBold' },
    progressLabel: { color: colors.textMuted, fontSize: 11, fontFamily: 'Nunito_700Bold' },
    cta: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderRadius: 14,
      borderWidth: 2,
      borderBottomWidth: 4,
    },
    ctaText: { fontSize: 14, letterSpacing: 0.6, fontFamily: fonts.condensedHeavy },
  })
);
