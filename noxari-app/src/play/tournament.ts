/**
 * Séries (MD1/MD3/MD5) e torneios (pontos corridos ou mata-mata), sem nada de interface.
 * O mesmo estado serve para o torneio local e para o online (guardado como JSON no Firebase).
 */

export type GameResult = '1-0' | '0-1' | '1/2-1/2';
export type Format = 'roundrobin' | 'knockout' | 'groups';
export type BestOf = 1 | 3 | 5;

export interface Participant {
  id: string;
  name: string;
  kind: 'human' | 'bot';
  rating?: number;
  /** Jogador online (Firebase uid). */
  uid?: string;
}

export interface SeriesGame {
  white: string;
  black: string;
  result: GameResult | null;
  reason?: string;
  pgn?: string;
}

export interface Match {
  id: string;
  round: number;
  a: string;
  /** null = folga */
  b: string | null;
  bestOf: BestOf;
  /** No mata-mata alguém precisa passar: empate na série vira jogo de desempate. */
  mustHaveWinner: boolean;
  games: SeriesGame[];
  /** id do vencedor, 'draw' (série empatada) ou null enquanto não termina */
  winner: string | null;
  done: boolean;
  /** Disputa de 3º lugar (mata-mata): joga junto com a final. */
  third?: boolean;
  /** Eliminação dupla: em que chave está a partida. */
  bracket?: 'upper' | 'lower' | 'grand' | 'reset';
  /** Fase de grupos: índice do grupo (0 = A). */
  group?: number;
}

export interface Tournament {
  name: string;
  format: Format;
  bestOf: BestOf;
  participants: Participant[];
  rounds: Match[][];
  /** Pontos corridos: todos os pares de todas as rodadas, gerados no início. */
  schedule?: [string, string | null][][];
  current: number;
  finished: boolean;
  championId: string | null;
  /** Mata-mata: os perdedores das semifinais disputam o 3º lugar. */
  thirdPlace?: boolean;
  /** Vencedor da disputa de 3º lugar. */
  thirdId?: string | null;
  /** Mata-mata com chave inferior (eliminação dupla): quem perde uma vez cai para a chave de baixo. */
  lowerBracket?: boolean;
  /** Fase de grupos: ids de cada grupo, a tabela de jogos de cada um e quantos passam por grupo. */
  groups?: string[][];
  groupSchedules?: [string, string | null][][][];
  qualify?: number;
  /** Índice da primeira rodada do mata-mata (depois dos grupos). */
  koStart?: number;
}

export interface GroupOptions {
  /** Quantos grupos (2 ou 4). */
  groups: number;
  /** Quantos passam de cada grupo (1 ou 2). */
  qualify: number;
}

export const groupLetter = (g: number) => 'ABCDEFGH'[g] ?? String(g + 1);

/** Ajusta grupos/classificados ao número de jogadores (cada grupo com pelo menos 2, e mais gente do que passa). */
export function fitGroups(n: number, opt: GroupOptions): GroupOptions {
  let groups = Math.max(1, Math.min(opt.groups, Math.floor(n / 2)));
  while (groups > 1 && Math.floor(n / groups) < 2) groups--;
  const smallest = Math.floor(n / groups);
  const qualify = Math.max(1, Math.min(opt.qualify, smallest - 1));
  return { groups, qualify };
}

const MAX_TIEBREAK_GAMES = 4;

// ---------- Séries ----------

export function newMatch(
  id: string,
  round: number,
  a: string,
  b: string | null,
  bestOf: BestOf,
  mustHaveWinner: boolean
): Match {
  const m: Match = { id, round, a, b, bestOf, mustHaveWinner, games: [], winner: null, done: false };
  if (b === null) {
    m.winner = a;
    m.done = true;
  } else {
    m.games.push({ white: a, black: b, result: null });
  }
  return m;
}

/** Pontos de cada lado na série (vitória 1, empate ½). */
export function seriesScore(m: Match): { a: number; b: number } {
  let a = 0;
  let b = 0;
  for (const g of m.games) {
    if (!g.result) continue;
    if (g.result === '1/2-1/2') {
      a += 0.5;
      b += 0.5;
    } else {
      const winner = g.result === '1-0' ? g.white : g.black;
      if (winner === m.a) a += 1;
      else b += 1;
    }
  }
  return { a, b };
}

function decide(m: Match): { done: boolean; winner: string | null } {
  if (m.b === null) return { done: true, winner: m.a };
  const { a, b } = seriesScore(m);
  const played = m.games.filter((g) => g.result).length;
  const half = m.bestOf / 2;
  if (played <= m.bestOf) {
    if (a > half) return { done: true, winner: m.a };
    if (b > half) return { done: true, winner: m.b };
  }
  if (played < m.bestOf) return { done: false, winner: null };
  // Depois da série regular: quem tem mais pontos vence; empate depende do formato
  if (a !== b) return { done: true, winner: a > b ? m.a : m.b };
  if (!m.mustHaveWinner) return { done: true, winner: 'draw' };
  if (played >= m.bestOf + MAX_TIEBREAK_GAMES) return { done: true, winner: m.a }; // cabeça de chave passa
  return { done: false, winner: null };
}

/** Registra o resultado de um jogo da série e cria o próximo jogo (cores invertidas). */
export function recordSeriesGame(m: Match, gameIndex: number, result: GameResult, extra?: { pgn?: string; reason?: string }): Match {
  const next: Match = JSON.parse(JSON.stringify(m));
  const g = next.games[gameIndex];
  if (!g || g.result) return next;
  g.result = result;
  if (extra?.pgn) g.pgn = extra.pgn;
  if (extra?.reason) g.reason = extra.reason;
  const d = decide(next);
  next.done = d.done;
  next.winner = d.winner;
  if (!next.done && next.b) {
    const last = next.games[next.games.length - 1];
    next.games.push({ white: last.black, black: last.white, result: null });
  }
  return next;
}

/** Jogo da série que ainda precisa ser jogado. */
export function pendingGame(m: Match): { index: number; game: SeriesGame } | null {
  if (m.done) return null;
  const index = m.games.findIndex((g) => !g.result);
  return index >= 0 ? { index, game: m.games[index] } : null;
}

export const isTiebreak = (m: Match, index: number) => index >= m.bestOf;

// ---------- Torneio ----------

/** Ordem de chaveamento: 1×8, 4×5, 2×7, 3×6… (cabeças de chave só se cruzam no fim). */
function bracketOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const n = order.length * 2;
    order = order.flatMap((s) => [s, n + 1 - s]);
  }
  return order;
}

/** Pontos corridos pelo método do círculo (com folga quando o número é ímpar). */
function roundRobinSchedule(ids: string[]): [string, string | null][][] {
  const list: (string | null)[] = [...ids];
  if (list.length % 2 === 1) list.push(null);
  const n = list.length;
  const rounds: [string, string | null][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [string, string | null][] = [];
    for (let i = 0; i < n / 2; i++) {
      let x = list[i];
      let y = list[n - 1 - i];
      if (x === null) [x, y] = [y, x];
      if (x === null) continue;
      // Alterna as cores para ninguém ficar sempre de brancas
      const swap = y !== null && (r + i) % 2 === 1;
      pairs.push(swap ? [y as string, x] : [x, y]);
    }
    rounds.push(pairs);
    list.splice(1, 0, list.pop()!); // gira todos menos o primeiro
  }
  return rounds;
}

const seedValue = (p: Participant) => p.rating ?? 1500;

export function createTournament(
  name: string,
  participants: Participant[],
  format: Format,
  bestOf: BestOf,
  thirdPlace = false,
  lowerBracket = false,
  groupOpt: GroupOptions = { groups: 2, qualify: 2 }
): Tournament {
  const double = format === 'knockout' && lowerBracket && participants.length >= 3;
  const t: Tournament = {
    name,
    format,
    bestOf,
    participants,
    rounds: [],
    current: 0,
    finished: false,
    championId: null,
    ...(format === 'knockout' && thirdPlace && !double ? { thirdPlace: true, thirdId: null } : {}),
    ...(double ? { lowerBracket: true, thirdId: null } : {}),
    ...(format === 'groups' && thirdPlace ? { thirdPlace: true, thirdId: null } : {}),
  };
  if (format === 'groups') {
    const { groups, qualify } = fitGroups(participants.length, groupOpt);
    // Sorteio em "serpentina" pelo rating: os mais fortes ficam em grupos diferentes
    const seeded = [...participants].sort((x, y) => seedValue(y) - seedValue(x));
    const g: string[][] = Array.from({ length: groups }, () => []);
    seeded.forEach((p, i) => {
      const row = Math.floor(i / groups);
      const col = i % groups;
      g[row % 2 === 0 ? col : groups - 1 - col].push(p.id);
    });
    t.groups = g;
    t.qualify = qualify;
    t.groupSchedules = g.map((ids) => roundRobinSchedule(ids));
    t.rounds.push(groupRound(t, 0));
    return advance(t);
  }
  if (format === 'roundrobin') {
    t.schedule = roundRobinSchedule(participants.map((p) => p.id));
    t.rounds.push(t.schedule[0].map(([a, b], i) => newMatch(`r1m${i + 1}`, 1, a, b, bestOf, false)));
  } else {
    const seeded = [...participants].sort((x, y) => seedValue(y) - seedValue(x));
    let size = 2;
    while (size < seeded.length) size *= 2;
    const order = bracketOrder(size);
    const matches: Match[] = [];
    for (let i = 0; i < order.length; i += 2) {
      const a = seeded[order[i] - 1];
      const b = seeded[order[i + 1] - 1];
      const first = a ?? b;
      const second = a && b ? b : undefined;
      const m = newMatch(`r1m${i / 2 + 1}`, 1, first.id, second ? second.id : null, bestOf, true);
      matches.push(double ? { ...m, bracket: 'upper' } : m);
    }
    t.rounds.push(matches);
  }
  return advance(t);
}

/** Registra o resultado de um jogo de uma partida do torneio. */
export function recordTournamentGame(
  t: Tournament,
  matchId: string,
  gameIndex: number,
  result: GameResult,
  extra?: { pgn?: string; reason?: string }
): Tournament {
  const next: Tournament = JSON.parse(JSON.stringify(t));
  for (const round of next.rounds) {
    const i = round.findIndex((m) => m.id === matchId);
    if (i >= 0) {
      round[i] = recordSeriesGame(round[i], gameIndex, result, extra);
      break;
    }
  }
  return advance(next);
}

/** Se a rodada atual terminou, cria a próxima (ou encerra o torneio). */
export function advance(t: Tournament): Tournament {
  let next = t;
  while (!next.finished) {
    const round = next.rounds[next.current];
    if (!round || !round.every((m) => m.done)) break;
    next = JSON.parse(JSON.stringify(next));
    const r = next.current + 1; // número da próxima rodada (base 1 = r + 1)
    if (next.format === 'groups' && next.koStart === undefined) {
      advanceGroups(next, r);
    } else if (next.lowerBracket) {
      advanceDouble(next, r);
    } else if (next.format === 'roundrobin') {
      if (next.schedule && r < next.schedule.length) {
        next.rounds.push(next.schedule[r].map(([a, b], i) => newMatch(`r${r + 1}m${i + 1}`, r + 1, a, b, next.bestOf, false)));
        next.current = r;
      } else {
        next.finished = true;
        next.championId = standings(next)[0]?.id ?? null;
      }
    } else {
      // A disputa de 3º lugar acontece junto com a final, mas não conta para a chave
      const main = round.filter((m) => !m.third);
      const winners = main.map((m) => m.winner as string);
      if (winners.length <= 1) {
        next.finished = true;
        next.championId = winners[0] ?? null;
        const third = round.find((m) => m.third);
        if (third) next.thirdId = third.winner;
      } else {
        const matches: Match[] = [];
        for (let i = 0; i < winners.length; i += 2) {
          matches.push(newMatch(`r${r + 1}m${i / 2 + 1}`, r + 1, winners[i], winners[i + 1] ?? null, next.bestOf, true));
        }
        // Semifinais terminadas: os dois perdedores (sem contar folga) fazem a disputa de 3º lugar
        if (next.thirdPlace && main.length === 2) {
          const losers = main.map((m) => (m.b === null ? null : m.winner === m.a ? m.b : m.a));
          if (losers[0] && losers[1]) {
            matches.push({ ...newMatch(`r${r + 1}t3`, r + 1, losers[0], losers[1], next.bestOf, true), third: true });
          }
        }
        next.rounds.push(matches);
        next.current = r;
      }
    }
  }
  return next;
}

// ---------- Fase de grupos ----------

/** Partidas da rodada r de todos os grupos (grupos menores podem ter menos rodadas). */
function groupRound(t: Tournament, r: number): Match[] {
  const out: Match[] = [];
  (t.groupSchedules ?? []).forEach((sched, g) => {
    (sched[r] ?? []).forEach(([a, b], i) => {
      out.push({ ...newMatch(`g${g + 1}r${r + 1}m${i + 1}`, r + 1, a, b, t.bestOf, false), group: g });
    });
  });
  return out;
}

const groupRoundsCount = (t: Tournament) => Math.max(0, ...(t.groupSchedules ?? []).map((s) => s.length));

/** Classificação de um grupo (só os jogos dele). */
export function groupStandings(t: Tournament, g: number): StandingRow[] {
  const ids = t.groups?.[g] ?? [];
  return standingsOf(t, t.rounds.flat().filter((m) => m.group === g), ids);
}

function advanceGroups(t: Tournament, r: number) {
  if (r < groupRoundsCount(t)) {
    t.rounds.push(groupRound(t, r));
    t.current = r;
    return;
  }
  // Fim dos grupos: monta o mata-mata com os classificados
  const G = t.groups?.length ?? 0;
  const Q = t.qualify ?? 1;
  const table = Array.from({ length: G }, (_, g) => groupStandings(t, g).map((row) => row.id));
  let firstRound: [string, string | null][] = [];
  if (Q === 2 && G % 2 === 0) {
    // Cruzamento clássico: 1º do A x 2º do B, 1º do B x 2º do A… (os dois do mesmo grupo só se cruzam na final)
    const top: [string, string | null][] = [];
    const bottom: [string, string | null][] = [];
    for (let g = 0; g < G; g += 2) {
      top.push([table[g][0], table[g + 1][1]]);
      bottom.push([table[g + 1][0], table[g][1]]);
    }
    firstRound = [...top, ...bottom];
  } else {
    // Ordem de cabeça de chave: todos os 1º colocados, depois os 2º… (com folga se faltar gente)
    const all = table.flatMap((rows, g) => rows.slice(0, Q).map((id, place) => ({ id, place, g })));
    all.sort((x, y) => x.place - y.place || x.g - y.g);
    let size = 2;
    while (size < all.length) size *= 2;
    const order = bracketOrder(size);
    for (let i = 0; i < order.length; i += 2) {
      const a = all[order[i] - 1];
      const b = all[order[i + 1] - 1];
      const first = a ?? b;
      if (!first) continue;
      firstRound.push([first.id, a && b ? b.id : null]);
    }
  }
  if (firstRound.length === 0) {
    t.finished = true;
    t.championId = table[0]?.[0] ?? null;
    return;
  }
  if (firstRound.length === 1 && firstRound[0][1] === null) {
    t.finished = true;
    t.championId = firstRound[0][0];
    return;
  }
  t.koStart = r;
  t.rounds.push(firstRound.map(([a, b], i) => newMatch(`r${r + 1}m${i + 1}`, r + 1, a, b, t.bestOf, true)));
  t.current = r;
}

// ---------- Eliminação dupla ----------

const loserOf = (m: Match) => (m.b === null || !m.winner || m.winner === 'draw' ? null : m.winner === m.a ? m.b : m.a);

/**
 * Próxima rodada da eliminação dupla (muda `t` no lugar).
 * - Chave superior: vencedores seguem na ordem da chave, como no mata-mata normal.
 * - Chave inferior: quem sobreviveu na inferior + quem acabou de perder na superior, cruzados para evitar revanche.
 * - Quando cada chave tem um só jogador: grande final. Se o vindo da inferior vencer, os dois têm uma derrota
 *   e jogam a final decisiva.
 */
function advanceDouble(t: Tournament, r: number) {
  const round = t.rounds[t.current];
  const gf = round.find((m) => m.bracket === 'grand');
  const reset = round.find((m) => m.bracket === 'reset');
  if (reset) {
    t.finished = true;
    t.championId = reset.winner;
    return;
  }
  if (gf) {
    const upperChamp = gf.a;
    if (gf.winner === upperChamp) {
      t.finished = true;
      t.championId = upperChamp;
    } else {
      t.rounds.push([{ ...newMatch(`r${r + 1}gf2`, r + 1, gf.b as string, upperChamp, t.bestOf, true), bracket: 'reset' }]);
      t.current = r;
    }
    return;
  }

  // Derrotas de cada um até aqui: 0 = chave superior, 1 = chave inferior, 2 = fora
  const losses = new Map<string, number>(t.participants.map((p) => [p.id, 0]));
  for (const m of t.rounds.flat()) {
    const l = loserOf(m);
    if (l) losses.set(l, (losses.get(l) ?? 0) + 1);
  }
  const upperSurvivors = round.filter((m) => m.bracket === 'upper').map((m) => m.winner as string);
  const upperAlive: string[] = upperSurvivors.length ? upperSurvivors : lastUpperChampion(t);
  const newDrops = round.filter((m) => m.bracket === 'upper').map(loserOf).filter(Boolean) as string[];
  const lowerSurvivors = round.filter((m) => m.bracket === 'lower').map((m) => m.winner as string);
  // quem está na inferior mas não jogou nesta rodada (esperando adversário)
  const inRound = new Set(round.flatMap((m) => [m.a, m.b]));
  const waiting = t.participants.map((p) => p.id).filter((id) => losses.get(id) === 1 && !inRound.has(id));
  const S = [...lowerSurvivors, ...waiting];
  const lowerPool = [...S, ...newDrops];

  const matches: Match[] = [];
  if (upperAlive.length > 1) {
    for (let i = 0; i < upperAlive.length; i += 2) {
      matches.push({ ...newMatch(`r${r + 1}m${i / 2 + 1}`, r + 1, upperAlive[i], upperAlive[i + 1] ?? null, t.bestOf, true), bracket: 'upper' });
    }
  }
  if (lowerPool.length > 1) {
    // Os de cima (recém-caídos) enfrentam os sobreviventes de trás para frente: menos chance de revanche
    const D = [...newDrops].reverse();
    const order: string[] = [];
    const n = Math.max(S.length, D.length);
    for (let i = 0; i < n; i++) {
      if (S[i]) order.push(S[i]);
      if (D[i]) order.push(D[i]);
    }
    for (let i = 0, k = 1; i < order.length; i += 2, k++) {
      matches.push({ ...newMatch(`r${r + 1}l${k}`, r + 1, order[i], order[i + 1] ?? null, t.bestOf, true), bracket: 'lower' });
    }
  } else if (upperAlive.length === 1 && lowerPool.length === 1) {
    // 3º lugar = quem perdeu a última partida da chave inferior
    const lastLower = [...t.rounds].reverse().flat().find((m) => m.bracket === 'lower' && m.b !== null);
    t.thirdId = lastLower ? loserOf(lastLower) : null;
    matches.push({ ...newMatch(`r${r + 1}gf`, r + 1, upperAlive[0], lowerPool[0], t.bestOf, true), bracket: 'grand' });
  }
  if (!matches.length) {
    t.finished = true;
    t.championId = upperAlive[0] ?? lowerPool[0] ?? null;
    return;
  }
  t.rounds.push(matches);
  t.current = r;
}

/** Campeão da chave superior quando a rodada atual só teve partidas da inferior. */
function lastUpperChampion(t: Tournament): string[] {
  for (let i = t.current; i >= 0; i--) {
    const up = t.rounds[i].filter((m) => m.bracket === 'upper');
    if (up.length) return up.map((m) => m.winner as string);
  }
  return [];
}

export interface PendingGame {
  matchId: string;
  gameIndex: number;
  white: string;
  black: string;
  tiebreak: boolean;
}

/** Jogos que podem ser jogados agora (rodada atual). */
export function pendingGames(t: Tournament): PendingGame[] {
  if (t.finished) return [];
  const out: PendingGame[] = [];
  for (const m of t.rounds[t.current] ?? []) {
    const p = pendingGame(m);
    if (p) out.push({ matchId: m.id, gameIndex: p.index, white: p.game.white, black: p.game.black, tiebreak: isTiebreak(m, p.index) });
  }
  return out;
}

export interface StandingRow {
  id: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  gamePoints: number;
  tiebreak: number;
}

/** Classificação: pontos por confronto (V=1, E=½), depois pontos em jogos e Sonneborn-Berger. */
export function standings(t: Tournament): StandingRow[] {
  return standingsOf(t, t.rounds.flat(), t.participants.map((p) => p.id));
}

function standingsOf(t: Tournament, matches: Match[], ids: string[]): StandingRow[] {
  const rows = new Map<string, StandingRow>(
    ids.map((id) => [id, { id, played: 0, wins: 0, draws: 0, losses: 0, points: 0, gamePoints: 0, tiebreak: 0 }])
  );
  const finished: Match[] = matches.filter((m) => m.done && m.b !== null && rows.has(m.a) && rows.has(m.b));
  for (const m of finished) {
    const ra = rows.get(m.a)!;
    const rb = rows.get(m.b!)!;
    const s = seriesScore(m);
    ra.played += 1;
    rb.played += 1;
    ra.gamePoints += s.a;
    rb.gamePoints += s.b;
    if (m.winner === 'draw') {
      ra.draws += 1;
      rb.draws += 1;
      ra.points += 0.5;
      rb.points += 0.5;
    } else if (m.winner === m.a) {
      ra.wins += 1;
      rb.losses += 1;
      ra.points += 1;
    } else {
      rb.wins += 1;
      ra.losses += 1;
      rb.points += 1;
    }
  }
  for (const m of finished) {
    const ra = rows.get(m.a)!;
    const rb = rows.get(m.b!)!;
    if (m.winner === 'draw') {
      ra.tiebreak += rb.points / 2;
      rb.tiebreak += ra.points / 2;
    } else if (m.winner === m.a) ra.tiebreak += rb.points;
    else rb.tiebreak += ra.points;
  }
  const rating = (id: string) => seedValue(t.participants.find((p) => p.id === id)!);
  return [...rows.values()].sort(
    (x, y) =>
      y.points - x.points || y.gamePoints - x.gamePoints || y.tiebreak - x.tiebreak || rating(y.id) - rating(x.id)
  );
}

export const participantOf = (t: Tournament, id: string | null | undefined) =>
  id ? t.participants.find((p) => p.id === id) ?? null : null;

/** Nome da rodada no mata-mata (Final, Semifinal…). */
export function roundName(t: Tournament, roundIdx: number) {
  if (t.format === 'roundrobin') return `Rodada ${roundIdx + 1}`;
  if (t.format === 'groups') {
    if (t.koStart === undefined || roundIdx < t.koStart) return `Grupos · rodada ${roundIdx + 1}`;
    const main = (t.rounds[roundIdx] ?? []).filter((m) => !m.third).length;
    if (main <= 1) return 'Final';
    if (main <= 2) return 'Semifinal';
    if (main <= 4) return 'Quartas de final';
    if (main <= 8) return 'Oitavas de final';
    return `Mata-mata · rodada ${roundIdx - t.koStart + 1}`;
  }
  if (t.lowerBracket) {
    const ms = t.rounds[roundIdx] ?? [];
    if (ms.some((m) => m.bracket === 'reset')) return 'Final decisiva';
    if (ms.some((m) => m.bracket === 'grand')) return 'Grande final';
    return `Rodada ${roundIdx + 1}`;
  }
  const firstRoundMatches = t.rounds[0]?.length ?? 1;
  const remaining = firstRoundMatches / 2 ** roundIdx; // partidas nessa rodada
  if (remaining <= 1) return 'Final';
  if (remaining <= 2) return 'Semifinal';
  if (remaining <= 4) return 'Quartas de final';
  if (remaining <= 8) return 'Oitavas de final';
  return `Rodada ${roundIdx + 1}`;
}

/** Nome de uma partida para títulos: "Chave inferior · Rodada 3", "Grande final"… */
export function matchName(t: Tournament, m: Match) {
  if (m.group !== undefined) return `Grupo ${groupLetter(m.group)} · rodada ${m.round}`;
  if (!t.lowerBracket) return roundName(t, m.round - 1);
  if (m.bracket === 'grand') return 'Grande final';
  if (m.bracket === 'reset') return 'Final decisiva';
  return `${m.bracket === 'lower' ? 'Chave inferior' : 'Chave superior'} · Rodada ${m.round}`;
}

export const totalRounds = (t: Tournament) =>
  t.format === 'groups'
    ? groupRoundsCount(t) + Math.max(1, Math.ceil(Math.log2(Math.max(2, (t.groups?.length ?? 1) * (t.qualify ?? 1)))))
    : t.format === 'roundrobin' ? t.schedule?.length ?? 1 : Math.max(1, Math.ceil(Math.log2(Math.max(2, t.participants.length))));

export const bestOfLabel = (b: BestOf) => (b === 1 ? 'Partida única' : `Melhor de ${b}`);
export const formatLabel = (f: Format, lowerBracket?: boolean) =>
  f === 'roundrobin' ? 'Pontos corridos' : f === 'groups' ? 'Fase de grupos' : lowerBracket ? 'Eliminação dupla' : 'Mata-mata';
