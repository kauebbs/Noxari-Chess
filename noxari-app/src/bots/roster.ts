import { Chess } from 'chess.js';
import type { PersonalityId } from '../ai/personalities';

/**
 * Elenco de bots (no estilo da tela de bots do Chess.com): cada um tem nome, rating, personalidade
 * e uma MANIA — um repertório de aberturas próprio que ele segue enquanto o adversário deixar.
 *
 * Linhas de abertura: lances em notação SAN (como no PGN) separados por espaço, desde o 1º lance.
 * `*` = qualquer lance do adversário (para manias tipo "sempre sai com a dama"). Quando o
 * adversário sai da linha, o bot volta a pensar com o Stockfish no nível dele.
 *
 * Ícones: veja `src/bots/avatars.ts`.
 */

export type BotTier = 'iniciante' | 'intermediario' | 'avancado' | 'mestre' | 'lenda';

export const TIERS: { id: BotTier; label: string }[] = [
  { id: 'iniciante', label: 'Iniciante' },
  { id: 'intermediario', label: 'Intermediário' },
  { id: 'avancado', label: 'Avançado' },
  { id: 'mestre', label: 'Mestre' },
  { id: 'lenda', label: 'Lenda' },
];

export interface RosterBot {
  id: string;
  name: string;
  rating: number;
  tier: BotTier;
  personality: PersonalityId;
  /** Cor de fundo do ícone provisório (iniciais). */
  color: string;
  /** O que ele diz quando você o escolhe. */
  quote: string;
  /** A mania, numa linha. */
  mania: string;
  book: { white: string[]; black: string[] };
}

export const ROSTER: RosterBot[] = [
  // ---------- Iniciante ----------
  {
    id: 'bia',
    name: 'Bia',
    rating: 400,
    tier: 'iniciante',
    personality: 'nervoso',
    color: '#F28DB2',
    quote: 'Oi! Aprendi a mexer as peças semana passada. Pega leve? 🙈',
    mania: 'Sai com a dama logo no começo e mira o f7.',
    book: {
      white: ['e4 * Qh5 * Bc4 * Qxf7#', 'e4 * Qf3 * Bc4 * Qxf7#'],
      black: ['* e5 * Bc5 * Qh4 * Qxf2#', '* e5 * Qf6'],
    },
  },
  {
    id: 'tito',
    name: 'Tito',
    rating: 550,
    tier: 'iniciante',
    personality: 'provocador',
    color: '#FF994D',
    quote: 'Torre no meio do tabuleiro no lance 3. Isso se chama estilo 😎',
    mania: 'Empurra os peões das pontas e traz as torres pelo lado.',
    book: {
      white: ['h4 * a4 * Rh3 * Raa3', 'a4 * h4 * Ra3 * Rhh3'],
      black: ['* h5 * a5 * Rh6', '* a5 * h5 * Ra6'],
    },
  },
  {
    id: 'duda',
    name: 'Duda',
    rating: 700,
    tier: 'iniciante',
    personality: 'gentil',
    color: '#58CC65',
    quote: 'Gosto de jogar devagarinho: desenvolver, rocar e só depois pensar. 😊',
    mania: 'Italiana sempre: Cf3, Bc4 e roque.',
    book: {
      white: [
        'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
        'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O',
        'e4 * Nf3 * Bc4 * O-O',
      ],
      black: ['e4 e5 Nf3 Nc6 Bc4 Bc5', 'e4 e5 Nf3 Nc6 Bb5 a6', 'd4 d5 c4 e6', '* e5 * Nc6 * Nf6'],
    },
  },
  {
    id: 'zeca',
    name: 'Zeca',
    rating: 850,
    tier: 'iniciante',
    personality: 'narrador',
    color: '#42B9E8',
    quote: 'Atenção, torcida: o cavalo vai pra g5 de novo! 🎙️',
    mania: 'Cavalo em g5 e ataque no f7 sempre que pode.',
    book: {
      white: [
        'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7',
        'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+',
        'e4 * Nf3 * Bc4 * Ng5',
      ],
      black: ['e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5', 'd4 Nf6 c4 e5 dxe5 Ng4', '* e5 * Nc6 * Nf6 * Ng4'],
    },
  },

  // ---------- Intermediário ----------
  {
    id: 'lia',
    name: 'Lia',
    rating: 1000,
    tier: 'intermediario',
    personality: 'gentil',
    color: '#9B7BEA',
    quote: 'Eu jogo sempre o mesmo sistema. Funciona, então pra que mudar? 💛',
    mania: 'Sistema Londres em toda partida de brancas; Caro-Kann de pretas.',
    book: {
      white: ['d4 * Bf4 * e3 * Nf3 * c3 * Nbd2 * Bd3'],
      black: ['e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', 'e4 c6 d4 d5 e5 Bf5', 'd4 d5 c4 c6 Nf3 Nf6', '* d5 * Nf6 * Bf5'],
    },
  },
  {
    id: 'rafa',
    name: 'Rafa',
    rating: 1150,
    tier: 'intermediario',
    personality: 'provocador',
    color: '#FF6B5E',
    quote: 'Peão? Toma, pode ficar. Eu quero é o seu rei. 😈',
    mania: 'Gambito do Rei de brancas e gambitos malucos de pretas.',
    book: {
      white: [
        'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5',
        'e4 e5 f4 exf4 Nf3 d6 d4',
        'e4 e5 f4 d5 exd5',
        'e4 c5 Nc3 Nc6 f4',
        'e4 * f4',
      ],
      black: ['e4 e5 Nf3 f5', 'd4 e5 dxe5 Nc6 Nf3 Qe7', '* e5'],
    },
  },
  {
    id: 'nando',
    name: 'Nando',
    rating: 1250,
    tier: 'intermediario',
    personality: 'narrador',
    color: '#FFC83D',
    quote: 'Troca, troca, troca! Tabuleiro limpo é tabuleiro feliz! ⚽',
    mania: 'Escocesa de brancas e Escandinava de pretas: gosta de abrir o jogo cedo.',
    book: {
      white: ['e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3', 'e4 * Nf3 * d4'],
      black: ['e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6', 'e4 d5 exd5 Qxd5 Nf3 Nf6', 'd4 d5 c4 dxc4 Nf3 Nf6', '* d5'],
    },
  },
  {
    id: 'zorb',
    name: 'Zorb',
    rating: 1300,
    tier: 'intermediario',
    personality: 'provocador',
    color: '#8E5BE8',
    quote: 'Vim de outra galáxia só para te dar um peão de presente. Aceita? 👽',
    mania: 'Gambiteiro de carteirinha: entrega peão em toda abertura atrás de ataque.',
    book: {
      white: [
        'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5',
        'e4 e5 f4 exf4 Bc4 Qh4+ Kf1',
        'e4 e5 f4 d5 exd5 e4 d3',
        'e4 e5 f4 Bc5 Nf3 d6 c3',
        'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4',
        'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7',
        'e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2',
        'e4 c5 d4 cxd4 c3 dxc3 Nxc3',
        'e4 d5 d4 dxe4 Nc3 Nf6 f3',
        'e4 c6 d4 d5 Nc3 dxe4 f3',
        'e4 e6 d4 d5 Nc3 dxe4 f3',
        'e4 * d4',
      ],
      black: [
        'e4 e5 Nf3 f5',
        'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5',
        'e4 e5 Nf3 Nc6 Bb5 f5',
        'e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6',
        'e4 e5 Nc3 Nf6 f4 d5',
        'd4 e5 dxe5 Nc6 Nf3 Qe7',
        'd4 d5 c4 e5 dxe5 d4',
        'd4 Nf6 c4 e5 dxe5 Ng4',
        'd4 Nf6 c4 c5 d5 b5',
        'c4 e5',
        'Nf3 d5 * c5',
        '* e5',
      ],
    },
  },
  {
    id: 'katia',
    name: 'Kátia',
    rating: 1350,
    tier: 'intermediario',
    personality: 'sabio',
    color: '#2F8F6B',
    quote: 'Pressa é para quem não sabe o que fazer. Eu sei.',
    mania: 'Inglesa de brancas e Francesa de pretas. Paciência acima de tudo.',
    book: {
      white: ['c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6', 'c4 * Nc3 * g3 * Bg2'],
      black: ['e4 e6 d4 d5 Nc3 Nf6', 'e4 e6 d4 d5 e5 c5 c3 Nc6', 'd4 Nf6 c4 e6 Nc3 Bb4', '* e6 * d5'],
    },
  },
  {
    id: 'gui',
    name: 'Gui',
    rating: 1450,
    tier: 'intermediario',
    personality: 'competitivo',
    color: '#287D42',
    quote: 'Clássico funciona. Espanhola e Berlinense, sem invenção.',
    mania: 'Espanhola de brancas e a muralha Berlinense de pretas.',
    book: {
      white: [
        'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3',
        'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4',
        'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3',
      ],
      black: [
        'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8',
        'e4 e5 Nf3 Nc6 Bc4 Nf6',
        'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7',
      ],
    },
  },

  // ---------- Avançado ----------
  {
    id: 'marina',
    name: 'Marina',
    rating: 1550,
    tier: 'avancado',
    personality: 'nervoso',
    color: '#42B9E8',
    quote: 'Eu jogo sólido porque morro de medo de perder… 😬',
    mania: 'Caro-Kann e Eslava: estrutura firme e nada de aventura.',
    book: {
      white: ['d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3', 'd4 Nf6 c4 e6 Nc3 Bb4 e3', 'd4 * c4 * Nc3'],
      black: [
        'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6',
        'e4 c6 d4 d5 e5 Bf5 Nf3 e6',
        'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4',
        '* c6 * d5',
      ],
    },
  },
  {
    id: 'dudu',
    name: 'Dudu Dragão',
    rating: 1650,
    tier: 'avancado',
    personality: 'provocador',
    color: '#FF994D',
    quote: 'Roque para o mesmo lado? Que sem graça. Vamos de ataques opostos! 🔥',
    mania: 'Siciliana Dragão de pretas e Ataque Iugoslavo de brancas.',
    book: {
      white: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4', 'e4 * Nf3 * d4'],
      black: [
        'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6',
        'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6',
        'e4 c5',
        'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6',
        '* Nf6 * g6 * Bg7',
      ],
    },
  },
  {
    id: 'helena',
    name: 'Helena',
    rating: 1750,
    tier: 'avancado',
    personality: 'sabio',
    color: '#A96943',
    quote: 'A vantagem pequena, guardada com cuidado, vira vitória.',
    mania: 'Catalã de brancas, Petrov e Índia da Dama de pretas: não dá nada de graça.',
    book: {
      white: ['d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O', 'd4 d5 c4 e6 Nf3 Nf6 g3', 'd4 * c4 * g3 * Bg2'],
      black: ['e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5', 'd4 Nf6 c4 e6 Nf3 b6 g3 Ba6', 'e4 e5', 'd4 Nf6'],
    },
  },
  {
    id: 'caio',
    name: 'Caio Cobra',
    rating: 1850,
    tier: 'avancado',
    personality: 'competitivo',
    color: '#5B6770',
    quote: 'Eu decorei a Najdorf até o lance 20. E você?',
    mania: 'Najdorf afiada e Grünfeld de pretas; Siciliana aberta de brancas.',
    book: {
      white: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O', 'e4 e6 d4 d5 Nc3'],
      black: [
        'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6',
        'e4 c5 Nf3 d6 Bb5+ Bd7',
        'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7',
        'e4 c5',
      ],
    },
  },
  {
    id: 'lu',
    name: 'Lu',
    rating: 1950,
    tier: 'avancado',
    personality: 'narrador',
    color: '#F28DB2',
    quote: 'Ataque na ala do rei: é disso que a torcida gosta! 📣',
    mania: 'Gambito da Dama de brancas; Holandesa e Alekhine de pretas.',
    book: {
      white: ['d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5', 'd4 d5 c4 dxc4 e4', 'd4 Nf6 c4 e6 Nc3 Bb4 Qc2'],
      black: ['d4 f5 c4 Nf6 g3 e6 Bg2 Be7', 'd4 f5 g3 Nf6 Bg2 g6', 'e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4', '* f5'],
    },
  },

  // ---------- Mestre ----------
  {
    id: 'otavio',
    name: 'Otávio',
    rating: 2100,
    tier: 'mestre',
    personality: 'sabio',
    color: '#287D42',
    quote: 'Nunca mostro o plano cedo. Você vai descobrir… tarde demais.',
    mania: 'Abre com Cf3 e decide depois; de pretas, Berlinense.',
    book: {
      white: ['Nf3 d5 g3 Nf6 Bg2 c6 O-O', 'Nf3 Nf6 c4 e6 g3 d5 Bg2', 'Nf3 * g3 * Bg2 * O-O'],
      black: [
        'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8',
        'd4 d5 c4 e6 Nc3 Be7 Nf3 Nf6',
        'e4 e5',
      ],
    },
  },
  {
    id: 'sofia',
    name: 'Sofia',
    rating: 2250,
    tier: 'mestre',
    personality: 'competitivo',
    color: '#9B7BEA',
    quote: 'Teoria até o lance 15. Depois, a gente vê quem sabe jogar.',
    mania: 'Sveshnikov e Semi-Eslava de pretas; Espanhola de brancas.',
    book: {
      white: [
        'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O h3',
        'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5',
      ],
      black: [
        'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5',
        'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7',
        'e4 c5',
      ],
    },
  },
  {
    id: 'bruno',
    name: 'Bruno',
    rating: 2350,
    tier: 'mestre',
    personality: 'provocador',
    color: '#FF6B5E',
    quote: 'Um peão pela iniciativa? Eu dou dois. 😏',
    mania: 'Gambito Evans de brancas; Ataque Marshall e Gambito Benko de pretas.',
    book: {
      white: ['e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d4', 'e4 e5 Nf3 Nc6 d4 exd4 Bc4'],
      black: [
        'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5 exd5 Nxd5 Nxe5 Nxe5 Rxe5 c6',
        'd4 Nf6 c4 c5 d5 b5 cxb5 a6',
        'e4 e5',
      ],
    },
  },

  // ---------- Lenda ----------
  {
    id: 'magnolia',
    name: 'Magnólia',
    rating: 2650,
    tier: 'lenda',
    personality: 'sabio',
    color: '#FFC83D',
    quote: 'Eu jogo o lance que mais te incomoda. Só isso.',
    mania: 'Prefere 1.e4 e escolhe a defesa que mais incomoda você.',
    book: {
      white: ['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3', 'e4 e6 d4 d5 Nd2', 'e4 c6 d4 d5 e5 Bf5 Nf3'],
      black: ['e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6', 'e4 e5 Nf3 Nc6', 'd4 Nf6 c4 e6 Nf3 d5', 'c4 e5', 'Nf3 Nf6'],
    },
  },
  {
    id: 'tal',
    name: 'Tal Tavares',
    rating: 2800,
    tier: 'lenda',
    personality: 'provocador',
    color: '#A96943',
    quote: 'Sacrifico primeiro, calculo depois. Ainda não deu errado. 😈',
    mania: 'Gambito do Bispo, Najdorf com 7.f4 e a Benoni: só jogo com sangue.',
    book: {
      white: [
        'e4 e5 f4 exf4 Bc4',
        'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4',
        'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4',
      ],
      black: ['d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'e4 e5 Nf3 Nc6 Bc4 Nf6'],
    },
  },
  {
    id: 'noxari',
    name: 'Nox',
    rating: 3000,
    tier: 'lenda',
    personality: 'sabio',
    color: '#2E5A45',
    quote: 'Eu sou a capivara final. Não tenho mania: tenho plano.',
    mania: 'O chefe final: Gambito da Dama sólido de brancas e Berlinense de pretas.',
    book: {
      white: ['d4 Nf6 c4 e6 Nf3 d5 Nc3 Be7 Bf4', 'e4 e5 Nf3 Nc6 Bb5 Nf6 d3'],
      black: ['e4 e5 Nf3 Nc6 Bb5 Nf6', 'd4 Nf6 c4 e6 Nc3 Bb4', 'c4 e5', 'Nf3 d5'],
    },
  },
];

const BY_ID = new Map(ROSTER.map((b) => [b.id, b]));
const BY_NAME = new Map(ROSTER.map((b) => [b.name.toLowerCase(), b]));

export const rosterBot = (id: string | null | undefined) => (id ? BY_ID.get(id) ?? null : null);

/** Acha o bot do elenco pelo id ou pelo nome (bots de torneio guardam só o nome). */
export function findRosterBot(side: { botId?: string | null; name?: string } | null | undefined) {
  if (!side) return null;
  return rosterBot(side.botId) ?? (side.name ? BY_NAME.get(side.name.trim().toLowerCase()) ?? null : null);
}

export const botsInTier = (tier: BotTier) => ROSTER.filter((b) => b.tier === tier);

/** Iniciais para o ícone provisório. */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const clean = (san: string) => san.replace(/[+#!?]/g, '');
const MAX_BOOK_PLIES = 32;

/**
 * Lance de livro do bot (UCI) para a partida até aqui, ou null quando ele já saiu do repertório.
 * `uciMoves` = todos os lances da partida, do início.
 */
export function bookMove(bot: RosterBot, color: 'w' | 'b', uciMoves: string[], rng: () => number = Math.random): string | null {
  if (uciMoves.length >= MAX_BOOK_PLIES) return null;
  if ((uciMoves.length % 2 === 0 ? 'w' : 'b') !== color) return null;
  const chess = new Chess();
  const played: string[] = [];
  for (const u of uciMoves) {
    try {
      played.push(chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
    } catch {
      return null;
    }
  }
  const options: string[] = [];
  for (const line of color === 'w' ? bot.book.white : bot.book.black) {
    const toks = line.split(/\s+/).filter(Boolean);
    if (toks.length <= played.length) continue;
    let follows = true;
    for (let i = 0; i < played.length; i++) {
      if (toks[i] !== '*' && clean(toks[i]) !== clean(played[i])) {
        follows = false;
        break;
      }
    }
    if (follows && toks[played.length] !== '*') options.push(toks[played.length]);
  }
  // Ordem aleatória: com várias linhas possíveis, o bot varia entre elas
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  for (const san of options) {
    try {
      const m = chess.move(san);
      return `${m.from}${m.to}${m.promotion ?? ''}`;
    } catch {
      // lance impossível nessa posição (linha com `*`): tenta a próxima
    }
  }
  return null;
}

/** Bot do elenco com rating mais perto do pedido, sem repetir nomes já usados. */
export function rosterNear(rating: number, usedNames: Set<string> = new Set()) {
  const free = ROSTER.filter((b) => !usedNames.has(b.name));
  const pool = free.length ? free : ROSTER;
  return pool.reduce((best, b) => (Math.abs(b.rating - rating) < Math.abs(best.rating - rating) ? b : best), pool[0]);
}
