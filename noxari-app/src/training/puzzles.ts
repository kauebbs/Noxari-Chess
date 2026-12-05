import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Treino de táticas: 10.000 problemas do Lichess (CC0), escolhidos perto do seu rating de táticas.
 * O 1º lance de cada problema é do adversário; depois você precisa achar a sequência.
 */

export interface Puzzle {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  themes: string[];
}

export interface PuzzleStats {
  rating: number;
  solved: number;
  failed: number;
  streak: number;
  best: number;
  /** Últimos problemas vistos (não repete tão cedo). */
  recent: string[];
}

export const THEMES: { id: string; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'mate', label: 'Mate' },
  { id: 'fork', label: 'Garfo' },
  { id: 'pin', label: 'Cravada' },
  { id: 'skewer', label: 'Espeto' },
  { id: 'discoveredAttack', label: 'Descoberto' },
  { id: 'sacrifice', label: 'Sacrifício' },
  { id: 'hangingPiece', label: 'Peça solta' },
  { id: 'backRankMate', label: 'Mate no corredor' },
  { id: 'promotion', label: 'Promoção' },
  { id: 'endgame', label: 'Finais' },
  { id: 'opening', label: 'Abertura' },
];

const THEME_PT: Record<string, string> = {
  mate: 'mate',
  mateIn1: 'mate em 1',
  mateIn2: 'mate em 2',
  mateIn3: 'mate em 3',
  fork: 'garfo',
  pin: 'cravada',
  skewer: 'espeto',
  discoveredAttack: 'ataque descoberto',
  sacrifice: 'sacrifício',
  hangingPiece: 'peça solta',
  deflection: 'desvio',
  attraction: 'atração',
  backRankMate: 'mate no corredor',
  promotion: 'promoção',
  defensiveMove: 'lance de defesa',
  quietMove: 'lance quieto',
  trappedPiece: 'peça presa',
  kingsideAttack: 'ataque ao rei',
  endgame: 'final',
  opening: 'abertura',
  middlegame: 'meio-jogo',
};
export const themeLabel = (t: string) => THEME_PT[t];

let cache: Puzzle[] | null = null;
/** Carrega na primeira vez (1 MB de dados fica fora da abertura do app). */
export function allPuzzles(): Puzzle[] {
  if (cache) return cache;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { PUZZLES } = require('./puzzleData') as typeof import('./puzzleData');
  cache = PUZZLES.split('\n').map((row) => {
    const [id, fen, moves, rating, themes] = row.split(';');
    return { id, fen: `${fen} 0 1`, moves: moves.split(' '), rating: Number(rating), themes: themes ? themes.split(' ') : [] };
  });
  return cache;
}

/** Sorteia um problema perto do seu rating (±150, abrindo a faixa se faltar), sem repetir os recentes. */
export function pickPuzzle(stats: PuzzleStats, theme: string, rng: () => number = Math.random): Puzzle | null {
  const recent = new Set(stats.recent);
  const pool = allPuzzles().filter((p) => (theme === 'all' || p.themes.includes(theme)) && !recent.has(p.id));
  for (const range of [150, 300, 600, 3000]) {
    const near = pool.filter((p) => Math.abs(p.rating - stats.rating) <= range);
    if (near.length) return near[Math.floor(rng() * near.length)];
  }
  return null;
}

/** Atualiza o seu rating (Elo, K=32 no começo e 16 depois de 30 problemas). */
export function scorePuzzle(stats: PuzzleStats, p: Puzzle, solved: boolean): PuzzleStats {
  const k = stats.solved + stats.failed < 30 ? 32 : 16;
  const expected = 1 / (1 + 10 ** ((p.rating - stats.rating) / 400));
  const rating = Math.round(Math.max(400, stats.rating + k * ((solved ? 1 : 0) - expected)));
  const streak = solved ? stats.streak + 1 : 0;
  return {
    rating,
    solved: stats.solved + (solved ? 1 : 0),
    failed: stats.failed + (solved ? 0 : 1),
    streak,
    best: Math.max(stats.best, streak),
    recent: [p.id, ...stats.recent].slice(0, 300),
  };
}

const KEY = 'puzzles-v1';
export const NEW_STATS: PuzzleStats = { rating: 1200, solved: 0, failed: 0, streak: 0, best: 0, recent: [] };

export async function loadPuzzleStats(): Promise<PuzzleStats> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...NEW_STATS, ...JSON.parse(raw) } : NEW_STATS;
  } catch {
    return NEW_STATS;
  }
}

export function savePuzzleStats(s: PuzzleStats) {
  AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
}
