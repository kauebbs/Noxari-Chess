import { Chess } from 'chess.js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COURSES, Course, CourseLine } from './courseData';

export { COURSES };
export type { Course, CourseLine };

/**
 * Treino de repertórios (estilo Lotus): cada linha de um curso é aprendida uma vez com setas
 * e depois revisada de memória, com repetição espaçada. Errou um lance: a linha volta logo.
 */

export interface LineProgress {
  /** 0 = errou/reaprender … 5 = dominada. */
  box: number;
  due: number;
  /** Quantas vezes já treinou essa linha. */
  reps: number;
}
export type CourseProgress = Record<string, LineProgress>;

const KEY = 'courses-v1';
const MIN = 60_000;
const DAY = 24 * 60 * MIN;
/** Intervalo até a próxima revisão, por caixa. */
const INTERVAL = [10 * MIN, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY];

export const lineKey = (c: Course, l: CourseLine) => `${c.id}/${l.name}`;
export const posKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export interface Ply {
  san: string;
  from: string;
  to: string;
  promotion?: string;
  /** Posição antes do lance. */
  fen: string;
  /** Posição depois do lance. */
  after: string;
}

export function linePlies(l: CourseLine): Ply[] {
  const ch = new Chess();
  return l.moves.split(' ').map((san) => {
    const fen = ch.fen();
    const m = ch.move(san);
    return { san: m.san, from: m.from, to: m.to, promotion: m.promotion, fen, after: ch.fen() };
  });
}

export const isLearned = (p?: LineProgress) => !!p && p.reps > 0;
export const isMastered = (p?: LineProgress) => !!p && p.box >= 4;

export function courseStats(c: Course, prog: CourseProgress, now = Date.now()) {
  let learned = 0;
  let mastered = 0;
  let due = 0;
  for (const l of c.lines) {
    const p = prog[lineKey(c, l)];
    if (isLearned(p)) learned++;
    if (isMastered(p)) mastered++;
    if (p && p.reps > 0 && p.due <= now) due++;
  }
  return { learned, mastered, due, total: c.lines.length };
}

/** Próxima linha: primeiro as revisões vencidas, depois uma linha nova para aprender. */
export function nextLine(c: Course, prog: CourseProgress, now = Date.now(), skip?: string): { line: CourseLine; mode: 'learn' | 'review' } | null {
  const due = c.lines
    .filter((l) => lineKey(c, l) !== skip)
    .map((l) => ({ l, p: prog[lineKey(c, l)] }))
    .filter(({ p }) => p && p.reps > 0 && p.due <= now)
    .sort((a, b) => a.p!.due - b.p!.due);
  if (due.length) return { line: due[0].l, mode: due[0].p!.box === 0 ? 'learn' : 'review' };
  const fresh = c.lines.find((l) => !isLearned(prog[lineKey(c, l)]) && lineKey(c, l) !== skip);
  return fresh ? { line: fresh, mode: 'learn' } : null;
}

/** Resultado de uma passada pela linha. `mistakes` = lances seus errados. */
export function gradeLine(prog: CourseProgress, key: string, mistakes: number, learnMode: boolean, now = Date.now()): CourseProgress {
  const old = prog[key] ?? { box: 0, due: 0, reps: 0 };
  // Aprender com setas não conta como acerto de memória: vai para a caixa 1 (revisão em 1 dia)
  const box = mistakes > 0 ? 0 : learnMode ? Math.max(1, old.box) : Math.min(5, old.box + 1);
  return { ...prog, [key]: { box, due: now + INTERVAL[box], reps: old.reps + 1 } };
}

/** Posições em que é a sua vez no curso (para saber se a pessoa já joga essa abertura). */
export function coursePositions(c: Course): Set<string> {
  const out = new Set<string>();
  for (const l of c.lines) for (const p of linePlies(l)) if (p.fen.split(' ')[1] === c.side) out.add(posKey(p.fen));
  return out;
}

export async function loadCourseProgress(): Promise<CourseProgress> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCourseProgress(p: CourseProgress) {
  AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {});
}
