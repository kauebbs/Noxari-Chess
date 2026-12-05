/**
 * Repertórios de abertura para treinar (estilo Lotus): cada curso é uma árvore de linhas.
 * Nas linhas, o lado do curso tem sempre UM lance em cada posição (o seu repertório);
 * o adversário varia entre as respostas mais comuns. Lances em SAN, desde a posição inicial.
 * Conferido por `courseData.check` (todas as linhas legais e sem dois lances seus na mesma posição).
 */

export interface CourseLine {
  name: string;
  moves: string;
}

export interface Course {
  id: string;
  name: string;
  side: 'w' | 'b';
  /** Primeiro(s) lance(s) que definem a abertura, para mostrar no cartão. */
  start: string;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  /** Ideia da abertura em 1–2 frases. */
  plan: string;
  lines: CourseLine[];
}

// Respostas às defesas que não são 2...Nc6, usadas nos cursos de 1.e4 e5 2.Nf3
const VS_E5_OTHERS: CourseLine[] = [
  { name: 'Defesa Philidor', moves: 'e4 e5 Nf3 d6 d4 exd4 Nxd4 Nf6 Nc3 Be7 Be2 O-O O-O' },
  { name: 'Defesa Petrov', moves: 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7 c4' },
];

export const COURSES: Course[] = [
  // ---------------- Brancas ----------------
  {
    id: 'italiana',
    name: 'Italiana',
    side: 'w',
    start: '1. e4 e5 2. Nf3 Nc6 3. Bc4',
    level: 'Iniciante',
    plan: 'O bispo mira o f7 e as brancas fazem c3 e d3 (ou d4) com calma, rocam e manobram o cavalo b1 para d2–f1–g3.',
    lines: [
      { name: 'Giuoco Piano: c3 e d3', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 a4 Ba7 Nbd2' },
      { name: 'Giuoco Piano: 4...d6', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6 d3 Nf6 O-O O-O Re1 a6 a4 Ba7 Nbd2' },
      { name: 'Giuoco Piano: 6...a6', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 a6 O-O d6 a4 Ba7 Re1 O-O Nbd2' },
      { name: 'Dois Cavalos: 4.d3', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3 Na5 Bb5 a6 Ba4 b5 Bc2' },
      { name: 'Dois Cavalos: 4...Bc5', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 c3 d6 O-O O-O Re1 a6 a4 Ba7 Nbd2' },
      { name: 'Dois Cavalos: 4...d5?!', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 d5 exd5 Nxd5 O-O Be7 Re1 Bg4 h3' },
      { name: 'Defesa Húngara', moves: 'e4 e5 Nf3 Nc6 Bc4 Be7 d4 exd4 Nxd4 Nf6 Nc3 O-O O-O d6 h3' },
      { name: 'Defesa Paris (3...d6)', moves: 'e4 e5 Nf3 Nc6 Bc4 d6 c3 Nf6 d3 Be7 O-O O-O Re1' },
      { name: 'Contra 3...h6', moves: 'e4 e5 Nf3 Nc6 Bc4 h6 c3 Nf6 d3 d6 O-O Be7 Re1 O-O Nbd2' },
      ...VS_E5_OTHERS,
    ],
  },
  {
    id: 'espanhola',
    name: 'Espanhola (Ruy López)',
    side: 'w',
    start: '1. e4 e5 2. Nf3 Nc6 3. Bb5',
    level: 'Intermediário',
    plan: 'Pressão no cavalo que defende o e5. As brancas fazem c3 e d4 para dominar o centro e jogam do lado do rei.',
    lines: [
      { name: 'Fechada', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4' },
      { name: 'Fechada: 9...Bb7', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Bb7 d4' },
      { name: 'Aberta', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5 dxe5 Be6 c3' },
      { name: 'Muralha Berlinense', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 Re1 Nd6 Nxe5 Be7 Bf1 Nxe5 Rxe5 O-O d4' },
      { name: 'Berlinense: 4...Bc5', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Bc5 c3 O-O d4 Bb6 Bg5' },
      { name: 'Steinitz Diferida', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 c3 Bd7 d4 Nf6 O-O Be7 Re1' },
      { name: 'Defesa Clássica', moves: 'e4 e5 Nf3 Nc6 Bb5 Bc5 c3 Nf6 O-O O-O d4 Bb6 Bg5' },
      { name: 'Defesa Cozio', moves: 'e4 e5 Nf3 Nc6 Bb5 Nge7 c3 d6 d4 Bd7 O-O' },
      { name: 'Contra 3...d6', moves: 'e4 e5 Nf3 Nc6 Bb5 d6 d4 Bd7 Nc3 Nf6 O-O Be7 Re1' },
      ...VS_E5_OTHERS,
    ],
  },
  {
    id: 'escocesa',
    name: 'Escocesa',
    side: 'w',
    start: '1. e4 e5 2. Nf3 Nc6 3. d4',
    level: 'Iniciante',
    plan: 'Abre o centro logo no lance 3. As brancas ganham espaço e desenvolvimento rápido, com jogo ativo para as peças.',
    lines: [
      { name: 'Variante Mieses', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4 Nb6 Nd2' },
      { name: 'Variante Clássica (4...Bc5)', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Nb3 Bb6 a4 a6 Nc3 Nf6 Nd5' },
      { name: 'Variante Steinitz (4...Qh4)', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3 Bb4 Be2 Qxe4 Nb5' },
      { name: 'Troca no d4', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nxd4 Qxd4 Ne7 Bc4 Nc6 Qd5' },
      { name: 'Contra 3...d6', moves: 'e4 e5 Nf3 Nc6 d4 d6 d5 Nce7 c4 Ng6 Nc3' },
      ...VS_E5_OTHERS,
    ],
  },
  {
    id: 'gambito-dama',
    name: 'Gambito da Dama',
    side: 'w',
    start: '1. d4 d5 2. c4',
    level: 'Intermediário',
    plan: 'O peão c4 desafia o centro das pretas. As brancas desenvolvem com Nc3, Bg5 e e3 e pressionam a coluna c.',
    lines: [
      { name: 'Recusado: Ortodoxa', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 cxd5 Nxd5 Bxe7 Qxe7' },
      { name: 'Recusado: 5...Nbd7', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 e3 Be7 Nf3 O-O Rc1 c6 Bd3' },
      { name: 'Defesa Tarrasch', moves: 'd4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6 Bg2 Be7 O-O O-O' },
      { name: 'Gambito Aceito', moves: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6 a4 Nc6 Qe2' },
      { name: 'Defesa Eslava', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O Qe2' },
      { name: 'Semi-Eslava', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 Bb7 O-O' },
      { name: 'Contragambito Albin', moves: 'd4 d5 c4 e5 dxe5 d4 Nf3 Nc6 g3 Be6 Nbd2 Qd7 Bg2' },
      { name: 'Defesa Chigorin', moves: 'd4 d5 c4 Nc6 Nc3 dxc4 Nf3 Nf6 e4 Bg4 Be3 e6 Bxc4' },
    ],
  },
  {
    id: 'london',
    name: 'Sistema London',
    side: 'w',
    start: '1. d4 2. Bf4',
    level: 'Iniciante',
    plan: 'Sempre o mesmo esquema: d4, Bf4, e3, c3, Nd2 e Ngf3. Sólido, fácil de lembrar e funciona contra quase tudo.',
    lines: [
      { name: 'Contra ...d5 e ...c5', moves: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3' },
      { name: 'Contra ...d5 e ...Bf5', moves: 'd4 d5 Bf4 Bf5 e3 e6 Nf3 Nf6 c4 Bb4+ Nc3' },
      { name: 'Contra ...c5 cedo', moves: 'd4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3' },
      { name: 'Contra a Índia do Rei', moves: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 c5 c3' },
      { name: 'Contra ...e6', moves: 'd4 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nd2 d5 Ngf3 Bd6 Bg3 O-O Bd3' },
      { name: 'Contra ...c5 e ...Qb6', moves: 'd4 Nf6 Bf4 c5 e3 Qb6 Nc3' },
      { name: 'Contra 1...d5 2...Nf6 3...e6', moves: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Nbd2 c5 c3' },
    ],
  },
  {
    id: 'inglesa',
    name: 'Inglesa',
    side: 'w',
    start: '1. c4',
    level: 'Avançado',
    plan: 'Controle do d5 pelo flanco: g3, Bg2 e jogo posicional na ala da dama, muitas vezes com Siciliana de cores trocadas.',
    lines: [
      { name: 'Siciliana Invertida', moves: 'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O Be7 d3' },
      { name: 'Contra ...Nc6 e ...g6', moves: 'c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 Rb1' },
      { name: 'Simétrica', moves: 'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O d3' },
      { name: 'Contra ...Nf6 e ...e5', moves: 'c4 Nf6 Nc3 e5 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O Be7 d3' },
      { name: 'Contra ...c6 e ...d5', moves: 'c4 c6 Nc3 d5 cxd5 cxd5 d4 Nf6 Bf4 Nc6 e3' },
      { name: 'Contra ...e6 e ...d5', moves: 'c4 e6 Nc3 d5 d4 Nf6 Bg5 Be7 e3 O-O Nf3' },
    ],
  },

  // ---------------- Pretas ----------------
  {
    id: 'siciliana',
    name: 'Siciliana Najdorf',
    side: 'b',
    start: '1. e4 c5',
    level: 'Avançado',
    plan: 'Luta pelo centro de forma assimétrica: ...d6, ...Nf6 e ...a6 dão flexibilidade para ...e5 ou ...e6 e contra-ataque na ala da dama.',
    lines: [
      { name: 'Najdorf: 6.Be3', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O' },
      { name: 'Najdorf: 6.Bg5', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7' },
      { name: 'Najdorf: 6.Be2', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O' },
      { name: 'Najdorf: 6.Bc4', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3 b5 O-O Be7' },
      { name: 'Contra 3.Bb5+', moves: 'e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 O-O Nc6 c3 Nf6 Re1 e6' },
      { name: 'Alapin (2.c3)', moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6' },
      { name: 'Siciliana Fechada', moves: 'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 f4 e6 Nf3 Nge7' },
      { name: 'Grand Prix', moves: 'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bb5 Nd4' },
      { name: 'Gambito Smith-Morra', moves: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6 Qe2 Be7' },
    ],
  },
  {
    id: 'francesa',
    name: 'Defesa Francesa',
    side: 'b',
    start: '1. e4 e6',
    level: 'Intermediário',
    plan: 'Muralha de peões em e6–d5. As pretas atacam a base da corrente branca com ...c5 e ...f6.',
    lines: [
      { name: 'Clássica: 4.Bg5', moves: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O Nf3 c5' },
      { name: 'Steinitz: 4.e5', moves: 'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6 Be3 cxd4 Nxd4 Bc5 Qd2 O-O' },
      { name: 'Avanço', moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4 Nbd2 Na5' },
      { name: 'Avanço: 5.Bd3', moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 cxd4 cxd4 Bd7 O-O Nxd4 Nxd4 Qxd4' },
      { name: 'Tarrasch (3.Nd2)', moves: 'e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6 Ne2 cxd4 cxd4 f6' },
      { name: 'Troca', moves: 'e4 e6 d4 d5 exd5 exd5 Bd3 c5 Nf3 Nc6 Qe2+ Be7 dxc5 Nf6' },
      { name: 'Contra o Ataque Índio do Rei', moves: 'e4 e6 d3 d5 Nd2 Nf6 Ngf3 c5 g3 Nc6 Bg2 Be7 O-O O-O' },
    ],
  },
  {
    id: 'caro-kann',
    name: 'Caro-Kann',
    side: 'b',
    start: '1. e4 c6',
    level: 'Iniciante',
    plan: 'Apoia ...d5 com o peão c e tira o bispo das casas brancas antes de ...e6. Sólida e com poucos riscos.',
    lines: [
      { name: 'Clássica', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6' },
      { name: 'Clássica (3.Nd2)', moves: 'e4 c6 d4 d5 Nd2 dxe4 Nxe4 Bf5 Ng3 Bg6 Nf3 Nd7 h4 h6 h5 Bh7' },
      { name: 'Avanço', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Nd7 O-O Ne7' },
      { name: 'Avanço: 4.Nc3', moves: 'e4 c6 d4 d5 e5 Bf5 Nc3 e6 g4 Bg6 Nge2 c5 h4 h5' },
      { name: 'Troca', moves: 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7' },
      { name: 'Ataque Panov', moves: 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5' },
      { name: 'Dois Cavalos', moves: 'e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6 d4 Nf6 Bd3 dxe4 Bxe4 Nxe4 Qxe4 Nd7' },
      { name: 'Variante Fantasia (3.f3)', moves: 'e4 c6 d4 d5 f3 e6 Nc3 Bb4 Bf4 Ne7' },
    ],
  },
  {
    id: 'escandinava',
    name: 'Escandinava',
    side: 'b',
    start: '1. e4 d5',
    level: 'Iniciante',
    plan: 'Troca o peão central já no lance 1 e desenvolve rápido. A dama vai para a5 e o bispo sai para f5 antes de ...e6.',
    lines: [
      { name: 'Principal: 3...Qa5', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5 Bc4 e6 Bd2 c6 Qe2 Bb4' },
      { name: 'Com 5.Bc4', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 Bc4 Nf6 d3 c6 Bd2 Qc7' },
      { name: 'Com 3.Nf3', moves: 'e4 d5 exd5 Qxd5 Nf3 Bg4 Be2 Nc6 d4 O-O-O' },
      { name: 'Com 3.d4', moves: 'e4 d5 exd5 Qxd5 d4 Nf6 Nf3 Bf5 c4 Qa5+ Nc3 e6' },
      { name: 'Contra 2.e5', moves: 'e4 d5 e5 Bf5 d4 e6 Nf3 c5 c3 Nc6' },
      { name: 'Contra 2.Nc3', moves: 'e4 d5 Nc3 d4 Nce2 e5 Ng3 Be6' },
    ],
  },
  {
    id: 'aberta-e5',
    name: 'Partida Aberta (1...e5)',
    side: 'b',
    start: '1. e4 e5',
    level: 'Iniciante',
    plan: 'Resposta clássica: centro simétrico, ...Nc6 e ...Nf6 rápidos. Contra a Espanhola, a sólida Berlinense.',
    lines: [
      { name: 'Contra a Italiana', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 a4 Ba7' },
      { name: 'Contra a Italiana com d4', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 e5 d5 Bb5 Ne4' },
      { name: 'Berlinense', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 Re1 Nd6 Nxe5 Be7 Bf1 Nxe5 Rxe5 O-O' },
      { name: 'Berlinense: 4.d3', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5 c3 O-O O-O d6' },
      { name: 'Contra a Escocesa', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5' },
      { name: 'Quatro Cavalos', moves: 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6' },
      { name: 'Gambito do Rei', moves: 'e4 e5 f4 exf4 Nf3 d6 d4 g5' },
      { name: 'Vienense', moves: 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7' },
      { name: 'Bispo (2.Bc4)', moves: 'e4 e5 Bc4 Nf6 d3 c6 Nf3 d5 Bb3 Bd6' },
    ],
  },
  {
    id: 'india-rei',
    name: 'Índia do Rei',
    side: 'b',
    start: '1. d4 Nf6 2. c4 g6',
    level: 'Avançado',
    plan: 'Deixa as brancas montarem o centro, faz o roque em fianqueto e contra-ataca com ...e5 e, muitas vezes, ...f5 contra o rei.',
    lines: [
      { name: 'Clássica', moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7' },
      { name: 'Sämisch', moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 d5 c6' },
      { name: 'Quatro Peões', moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5 d5 e6' },
      { name: 'Averbakh', moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Be2 O-O Bg5 c5 d5 h6 Be3 e6' },
      { name: 'Fianqueto', moves: 'd4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5' },
      { name: 'Contra o London', moves: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 c5' },
      { name: 'Contra 2.Nf3 e g3', moves: 'd4 Nf6 Nf3 g6 g3 Bg7 Bg2 O-O O-O d6' },
    ],
  },
  {
    id: 'eslava',
    name: 'Defesa Eslava',
    side: 'b',
    start: '1. d4 d5 2. c4 c6',
    level: 'Intermediário',
    plan: 'Defende o d5 com o peão c sem trancar o bispo das casas brancas, que sai para f5 antes de ...e6.',
    lines: [
      { name: 'Principal: 4.Nc3', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O' },
      { name: 'Com 4.e3', moves: 'd4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6 Nh4 Bg6' },
      { name: 'Troca', moves: 'd4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Bf4 Nc6 e3 Bf5' },
      { name: 'Com 3.Nc3', moves: 'd4 d5 c4 c6 Nc3 Nf6 Nf3 dxc4 a4 Bf5' },
      { name: 'Contra o London', moves: 'd4 d5 Bf4 Nf6 e3 c6 Nf3 Bf5 c4 e6 Nc3 Nbd7' },
      { name: 'Contra 2.Nf3', moves: 'd4 d5 Nf3 Nf6 c4 c6 Nc3 dxc4 a4 Bf5' },
    ],
  },
];
