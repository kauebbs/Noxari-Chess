import React, { useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chess } from 'chess.js';
import { Header, PrimaryButton, SecondaryButton } from '../components/play/ui';
import { Icon } from '../components/Icon';
import { Piece } from '../components/Piece';
import { Mascot } from '../components/Mascot';
import { cameraAvailable, findCorners, gridToPlacement, loadPhoto, orientGrid, pickBoardPhoto, readPieces, ScanError } from './recognize';
import { CornerEditor } from './CornerEditor';
import type { Pt, RGBA } from './vision';
import { BOARD_THEMES, colors, fonts, themed } from '../theme';

/**
 * Escanear tabuleiro (offline): foto (câmera ou galeria) → acha os 4 cantos (a pessoa ajusta) →
 * lê as peças → a pessoa confere e corrige → a posição abre na análise.
 * Também serve para montar uma posição à mão.
 */

type Grid = string[][]; // [linha 0 = 8ª fileira][coluna 0 = coluna a]; '.' = vazio
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
const EMPTY = '8/8/8/8/8/8/8/8';
const TOOLS = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];

const parsePlacement = (placement: string): Grid =>
  placement.split('/').map((row) => row.replace(/[1-8]/g, (d) => '.'.repeat(Number(d))).padEnd(8, '.').slice(0, 8).split(''));

/** Roques possíveis pela posição do rei e das torres nas casas iniciais. */
function castling(g: Grid) {
  let c = '';
  if (g[7][4] === 'K') {
    if (g[7][7] === 'R') c += 'K';
    if (g[7][0] === 'R') c += 'Q';
  }
  if (g[0][4] === 'k') {
    if (g[0][7] === 'r') c += 'k';
    if (g[0][0] === 'r') c += 'q';
  }
  return c || '-';
}

/** FEN da posição e o problema que impede a análise (ou null). */
function check(g: Grid, turn: 'w' | 'b'): { fen: string; problem: string | null } {
  const placement = gridToPlacement(g);
  const fen = `${placement} ${turn} ${castling(g)} - 0 1`;
  const flat = g.flat();
  const count = (p: string) => flat.filter((x) => x === p).length;
  if (count('K') !== 1 || count('k') !== 1) return { fen, problem: 'Cada lado precisa de exatamente um rei.' };
  if ([...g[0], ...g[7]].some((x) => x === 'P' || x === 'p')) return { fen, problem: 'Peão não pode ficar na primeira nem na última fileira.' };
  if (count('P') > 8 || count('p') > 8) return { fen, problem: 'Mais de 8 peões de uma cor.' };
  try {
    // O lado que NÃO joga não pode estar em xeque
    const other = new Chess(`${placement} ${turn === 'w' ? 'b' : 'w'} - - 0 1`, { skipValidation: true } as any);
    if (other.inCheck()) return { fen, problem: `O rei das ${turn === 'w' ? 'pretas' : 'brancas'} está em xeque, mas é a vez das ${turn === 'w' ? 'brancas' : 'pretas'}. Troque de quem é a vez.` };
    new Chess(fen);
  } catch (e: any) {
    return { fen, problem: `Posição inválida (${String(e?.message ?? e).slice(0, 80)}).` };
  }
  return { fen, problem: null };
}

export function BoardScanner({
  visible,
  pieceSet,
  themeIdx,
  onClose,
  onAnalyze,
}: {
  visible: boolean;
  pieceSet: string;
  themeIdx: number;
  onClose: () => void;
  onAnalyze: (fen: string, orientation: 'white' | 'black') => void;
}) {
  const { width, height } = useWindowDimensions();
  const [stage, setStage] = useState<'start' | 'reading' | 'corners' | 'edit'>('start');
  const [readingText, setReadingText] = useState('');
  const img = useRef<RGBA | null>(null);
  const [corners, setCorners] = useState<Pt[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [grid, setGrid] = useState<Grid>(parsePlacement(START));
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [blackView, setBlackView] = useState(false);
  const [tool, setTool] = useState<string>('x');
  const [note, setNote] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  const reset = () => {
    setStage('start');
    setPhoto(null);
    img.current = null;
    setNote(null);
    setTool('x');
  };
  const close = () => {
    reset();
    onClose();
  };

  const scan = async (source: 'camera' | 'library') => {
    setNote(null);
    let shot: { uri: string; base64: string } | null = null;
    try {
      shot = await pickBoardPhoto(source);
    } catch (e: any) {
      setNote({ text: e instanceof ScanError ? e.message : String(e?.message ?? e), tone: 'error' });
      return;
    }
    if (!shot) return;
    setPhoto(shot.uri);
    setReadingText('Procurando o tabuleiro…');
    setStage('reading');
    try {
      await new Promise((r) => setTimeout(r, 30));
      const photoImg = loadPhoto(shot.base64);
      img.current = photoImg;
      setCorners(await findCorners(photoImg));
      setNote(null);
      setStage('corners');
    } catch (e: any) {
      setNote({ text: e instanceof ScanError ? e.message : String(e?.message ?? e), tone: 'error' });
      setStage('start');
    }
  };

  const read = async () => {
    if (!img.current) return;
    setReadingText('Lendo as peças…');
    setStage('reading');
    try {
      const r = await readPieces(img.current, corners);
      setGrid(orientGrid(r.rows, r.whiteSide));
      setBlackView(false);
      setNote({
        text:
          r.unsure > 0
            ? `Confira as peças: em ${r.unsure} ${r.unsure === 1 ? 'casa eu fiquei' : 'casas eu fiquei'} na dúvida. Toque numa casa para trocar.`
            : 'Confira as peças e toque numa casa para trocar o que estiver errado.',
        tone: 'info',
      });
      setStage('edit');
    } catch (e: any) {
      setNote({ text: e instanceof ScanError ? e.message : String(e?.message ?? e), tone: 'error' });
      setStage('corners');
    }
  };

  const manual = () => {
    setGrid(parsePlacement(START));
    setPhoto(null);
    setNote({ text: 'Escolha uma peça embaixo e toque nas casas para colocar. A borracha apaga.', tone: 'info' });
    setStage('edit');
  };

  // ---------- Editor ----------
  const boardSize = Math.floor(Math.min(width - 32, 480) / 8) * 8;
  const sq = boardSize / 8;
  const theme = BOARD_THEMES[themeIdx] ?? BOARD_THEMES[0];
  const { fen, problem } = check(grid, turn);

  const tap = (r: number, c: number) => {
    setGrid((g) => {
      const n = g.map((row) => [...row]);
      n[r][c] = tool === 'x' || n[r][c] === tool ? '.' : tool;
      return n;
    });
  };
  const rotate = () => setGrid((g) => g.map((_, r) => g[7 - r].map((_, c) => g[7 - r][7 - c])));

  const board = (
    <View style={{ width: boardSize, height: boardSize, flexDirection: 'row', flexWrap: 'wrap', borderRadius: 8, overflow: 'hidden' }}>
      {Array.from({ length: 64 }, (_, k) => {
        const vr = Math.floor(k / 8);
        const vc = k % 8;
        const r = blackView ? 7 - vr : vr;
        const c = blackView ? 7 - vc : vc;
        const p = grid[r][c];
        const light = (r + c) % 2 === 0;
        return (
          <Pressable
            key={k}
            onPress={() => tap(r, c)}
            accessibilityLabel={`Casa ${'abcdefgh'[c]}${8 - r}${p !== '.' ? `, ${p}` : ''}`}
            style={{ width: sq, height: sq, backgroundColor: light ? theme.light : theme.dark }}
          >
            {vc === 0 && <Text style={[styles.coord, { color: light ? theme.dark : theme.light }]}>{8 - r}</Text>}
            {vr === 7 && <Text style={[styles.coord, styles.coordFile, { color: light ? theme.dark : theme.light }]}>{'abcdefgh'[c]}</Text>}
            {p !== '.' && (
              <Piece setId={pieceSet} color={p === p.toUpperCase() ? 'w' : 'b'} type={p.toLowerCase() as any} size={sq} />
            )}
          </Pressable>
        );
      })}
    </View>
  );

  const toolBtn = (t: string) => {
    const on = tool === t;
    return (
      <Pressable
        key={t}
        onPress={() => setTool(t)}
        accessibilityLabel={t === 'x' ? 'Borracha' : `Peça ${t}`}
        accessibilityState={{ selected: on }}
        style={[styles.tool, { width: sq * 0.95, height: sq * 0.95 }, on && styles.toolOn]}
      >
        {t === 'x' ? (
          <Icon name="close" size={sq * 0.45} color={colors.text} />
        ) : (
          <Piece setId={pieceSet} color={t === t.toUpperCase() ? 'w' : 'b'} type={t.toLowerCase() as any} size={sq * 0.82} />
        )}
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <Header
          title={stage === 'edit' ? 'CONFERIR POSIÇÃO' : stage === 'corners' ? 'AJUSTAR CANTOS' : 'ESCANEAR TABULEIRO'}
          icon="close"
          onBack={stage === 'edit' || stage === 'corners' ? reset : close}
        />

        {stage === 'start' && (
          <ScrollView contentContainerStyle={styles.page}>
            <Mascot pose="oculos" height={150} />
            <Text style={styles.title}>Tire uma foto do tabuleiro</Text>
            <Text style={styles.text}>
              A Nox lê as peças e monta a posição no app. Funciona com tabuleiro de verdade, livro ou print de tela.
            </Text>
            <View style={styles.tips}>
              {['O tabuleiro inteiro na foto, sem cortar cantos', 'Boa luz, sem reflexo', 'De cima ou do lado de um jogador'].map((t) => (
                <View key={t} style={styles.tipRow}>
                  <Icon name="check" size={16} color={colors.brandText} />
                  <Text style={styles.tip}>{t}</Text>
                </View>
              ))}
            </View>
            {note && <Text style={[styles.note, note.tone === 'error' && styles.noteError]}>{note.text}</Text>}
            <View style={{ alignSelf: 'stretch', gap: 10 }}>
              {(Platform.OS === 'web' || cameraAvailable()) && (
                <PrimaryButton icon="camera" label="TIRAR FOTO" onPress={() => scan('camera')} />
              )}
              <SecondaryButton icon="import" label="ESCOLHER IMAGEM" onPress={() => scan('library')} />
              <Pressable onPress={manual} accessibilityRole="button" style={styles.link}>
                <Text style={styles.linkText}>Montar a posição à mão</Text>
              </Pressable>
            </View>
            <Text style={styles.small}>A leitura acontece no próprio aparelho: a foto não sai do celular e funciona sem internet.</Text>
          </ScrollView>
        )}

        {stage === 'reading' && (
          <View style={[styles.page, { flex: 1, justifyContent: 'center' }]}>
            {photo && <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />}
            <ActivityIndicator size="large" color={colors.red} />
            <Text style={styles.title}>{readingText}</Text>
            <Text style={styles.text}>Leva alguns segundos.</Text>
          </View>
        )}

        {stage === 'corners' && photo && img.current && (
          <ScrollView contentContainerStyle={[styles.page, { gap: 12 }]} scrollEnabled={false}>
            <Text style={styles.note}>
              Arraste as 4 bolinhas até os cantos das casas (sem a borda do tabuleiro). A grade branca tem que bater com as casas.
            </Text>
            <CornerEditor
              uri={photo}
              imgW={img.current.width}
              imgH={img.current.height}
              corners={corners}
              onChange={setCorners}
              width={Math.min(width - 32, 528)}
              maxHeight={Math.max(260, height - 330)}
            />
            {note && <Text style={[styles.note, note.tone === 'error' && styles.noteError]}>{note.text}</Text>}
            <View style={{ alignSelf: 'stretch', gap: 10 }}>
              <PrimaryButton icon="search" label="LER PEÇAS" onPress={read} />
              <SecondaryButton icon="camera" label="OUTRA FOTO" onPress={reset} />
            </View>
          </ScrollView>
        )}

        {stage === 'edit' && (
          <ScrollView contentContainerStyle={[styles.page, { gap: 12 }]}>
            {note && <Text style={[styles.note, note.tone === 'error' && styles.noteError]}>{note.text}</Text>}
            {board}
            <View style={[styles.palette, { width: boardSize }]}>
              <View style={styles.paletteRow}>{TOOLS.slice(0, 6).map(toolBtn)}</View>
              <View style={styles.paletteRow}>{TOOLS.slice(6).map(toolBtn)}</View>
              <View style={styles.paletteRow}>{toolBtn('x')}</View>
            </View>

            <View style={[styles.row, { width: boardSize }]}>
              {(['w', 'b'] as const).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setTurn(t)}
                  accessibilityState={{ selected: turn === t }}
                  style={[styles.seg, turn === t && styles.segOn]}
                >
                  <Text style={[styles.segText, turn === t && styles.segTextOn]}>{t === 'w' ? 'Brancas jogam' : 'Pretas jogam'}</Text>
                </Pressable>
              ))}
            </View>
            <View style={[styles.row, { width: boardSize }]}>
              <SmallBtn icon="reset" label="Girar peças" onPress={rotate} />
              <SmallBtn icon="eye" label={blackView ? 'Ver de brancas' : 'Ver de pretas'} onPress={() => setBlackView((v) => !v)} />
            </View>
            <View style={[styles.row, { width: boardSize }]}>
              <SmallBtn icon="board" label="Inicial" onPress={() => setGrid(parsePlacement(START))} />
              <SmallBtn icon="close" label="Limpar" onPress={() => setGrid(parsePlacement(EMPTY))} />
              <SmallBtn icon="camera" label="Outra foto" onPress={reset} />
            </View>

            {problem && <Text style={[styles.note, styles.noteError, { width: boardSize }]}>{problem}</Text>}
            <View style={{ width: boardSize }}>
              <PrimaryButton
                icon="search"
                label="ANALISAR POSIÇÃO"
                disabled={!!problem}
                onPress={() => {
                  const orientation = blackView ? 'black' : 'white';
                  reset();
                  onAnalyze(fen, orientation);
                }}
              />
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

function SmallBtn({ icon, label, onPress }: { icon: any; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.small_btn, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} size={16} color={colors.text} />
      <Text style={styles.smallBtnText} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    page: { padding: 16, gap: 14, alignItems: 'center', width: '100%', maxWidth: 560, alignSelf: 'center' },
    title: { color: colors.text, fontFamily: fonts.condensedHeavy, fontSize: 24, textAlign: 'center' },
    text: { color: colors.textDim, fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, textAlign: 'center' },
    tips: { alignSelf: 'stretch', gap: 8, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 2, borderColor: colors.border, padding: 14 },
    tipRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    tip: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
    note: {
      alignSelf: 'stretch',
      color: colors.text,
      fontFamily: fonts.bold,
      fontSize: 13.5,
      lineHeight: 19,
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      padding: 12,
    },
    noteError: { borderColor: colors.orange, backgroundColor: colors.orange + '22' },
    link: { alignSelf: 'center', padding: 10 },
    linkText: { color: colors.brandText, fontFamily: fonts.condensedHeavy, fontSize: 15 },
    small: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 12, textAlign: 'center', lineHeight: 17 },
    photo: { width: 220, height: 220, borderRadius: 18, borderWidth: 3, borderColor: colors.border },
    coord: { position: 'absolute', left: 3, top: 1, fontSize: 10, fontFamily: fonts.bold, zIndex: 1 },
    coordFile: { left: undefined, top: undefined, right: 3, bottom: 1 },
    palette: { gap: 6 },
    paletteRow: { flexDirection: 'row', justifyContent: 'center', gap: 4 },
    tool: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 10,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    toolOn: { borderColor: colors.red, borderWidth: 3, backgroundColor: colors.red + '22' },
    row: { flexDirection: 'row', gap: 8 },
    seg: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segOn: { borderColor: colors.red, backgroundColor: colors.red + '22' },
    segText: { color: colors.textDim, fontFamily: fonts.condensedHeavy, fontSize: 14 },
    segTextOn: { color: colors.text },
    small_btn: {
      flex: 1,
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      borderRadius: 12,
      borderWidth: 2,
      borderBottomWidth: 4,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    smallBtnText: { color: colors.text, fontFamily: fonts.condensedHeavy, fontSize: 13 },
  })
);
