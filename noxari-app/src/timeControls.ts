/** Ritmos de jogo (relógio), usados contra bots, online e em torneios. */

export type TcClass = 'livre' | 'bullet' | 'blitz' | 'rapida';

/** Ritmos de jogo, agrupados por classe como nos sites de xadrez. Os ids antigos continuam valendo. */
export const TC_OPTIONS: { id: string; label: string; cls: TcClass; tc: { minutes: number; increment: number } | null }[] = [
  { id: 'none', label: 'Livre', cls: 'livre', tc: null },
  { id: '0.5+0', label: '30 s', cls: 'bullet', tc: { minutes: 0.5, increment: 0 } },
  { id: '1+0', label: '1+0', cls: 'bullet', tc: { minutes: 1, increment: 0 } },
  { id: '1+1', label: '1+1', cls: 'bullet', tc: { minutes: 1, increment: 1 } },
  { id: '2+1', label: '2+1', cls: 'bullet', tc: { minutes: 2, increment: 1 } },
  { id: '3+0', label: '3+0', cls: 'blitz', tc: { minutes: 3, increment: 0 } },
  { id: '3+2', label: '3+2', cls: 'blitz', tc: { minutes: 3, increment: 2 } },
  { id: '5+0', label: '5+0', cls: 'blitz', tc: { minutes: 5, increment: 0 } },
  { id: '5+3', label: '5+3', cls: 'blitz', tc: { minutes: 5, increment: 3 } },
  { id: '5+5', label: '5+5', cls: 'blitz', tc: { minutes: 5, increment: 5 } },
  { id: '10+0', label: '10+0', cls: 'rapida', tc: { minutes: 10, increment: 0 } },
  { id: '10+5', label: '10+5', cls: 'rapida', tc: { minutes: 10, increment: 5 } },
  { id: '15+10', label: '15+10', cls: 'rapida', tc: { minutes: 15, increment: 10 } },
  { id: '20+0', label: '20+0', cls: 'rapida', tc: { minutes: 20, increment: 0 } },
  { id: '30+0', label: '30+0', cls: 'rapida', tc: { minutes: 30, increment: 0 } },
];

export const TC_CLASSES: { id: TcClass; label: string; hint: string; fallback: string }[] = [
  { id: 'livre', label: 'Livre', hint: 'sem relógio', fallback: 'none' },
  { id: 'bullet', label: 'Bullet', hint: 'menos de 3 min', fallback: '1+0' },
  { id: 'blitz', label: 'Blitz', hint: 'de 3 a 5 min', fallback: '3+2' },
  { id: 'rapida', label: 'Rápidas', hint: '10 min ou mais', fallback: '10+0' },
];

export const tcOption = (id: string) => TC_OPTIONS.find((o) => o.id === id) ?? TC_OPTIONS[0];
/** Nome curto com a classe: "Blitz 3+2", "Livre". */
export const tcName = (id: string) => {
  const o = tcOption(id);
  if (!o.tc) return 'Livre';
  return `${TC_CLASSES.find((c) => c.id === o.cls)?.label} ${o.label}`;
};

/** Nome de um relógio guardado só com minutos e incremento (ex.: torneio online). */
export const tcText = (tc: { minutes: number; increment: number } | null | undefined) => {
  if (!tc) return 'Livre';
  const o = TC_OPTIONS.find((x) => x.tc && x.tc.minutes === tc.minutes && x.tc.increment === tc.increment);
  return o ? tcName(o.id) : `${tc.minutes}+${tc.increment}`;
};
