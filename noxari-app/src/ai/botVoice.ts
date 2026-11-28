import { personalityFor, pick } from './personalities';
import { findRosterBot } from '../bots/roster';
import { botReply } from '../bots/botChat';

/** O que aconteceu na partida para o bot comentar. */
export type BotEvent =
  | { type: 'greet' }
  | { type: 'reply'; message: string }
  | { type: 'theyBlundered'; san: string }
  | { type: 'theyPlayedWell'; san: string }
  | { type: 'mating' }
  | { type: 'end'; outcome: 'win' | 'loss' | 'draw'; reason: string };

/** Frase pronta da personalidade do bot. */
export function botLineOffline(name: string, rating: number, ev: BotEvent) {
  const p = personalityFor(name).lines;
  switch (ev.type) {
    case 'greet': {
      // Bots do elenco às vezes cumprimentam com a frase deles
      const rb = findRosterBot({ name });
      return rb && Math.random() < 0.5 ? rb.quote : pick(p.greet);
    }
    case 'reply':
      // Respostas por palavra-chave (boa sorte, gg, revanche…) continuam valendo; o resto ganha o jeito do bot
      return Math.random() < 0.5 ? botReply(ev.message, rating) : pick(p.reply);
    case 'theyBlundered':
      return pick(p.theyBlundered);
    case 'theyPlayedWell':
      return pick(p.theyPlayedWell);
    case 'mating':
      return pick(p.mating);
    case 'end':
      return pick(ev.outcome === 'win' ? p.win : ev.outcome === 'loss' ? p.loss : p.draw);
  }
}
