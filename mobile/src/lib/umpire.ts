import type { Call, Player } from '@/domain/match';
import { getI18nLocale, t } from './i18n';

/**
 * A name after a one-letter Hebrew prefix ("ל" in "המערכה ל{{name}}"). A Latin name or a number
 * takes a hyphen there ("ל-Dana"); English templates use the name as it is.
 */
export function afterPrefix(name: string): string {
  return getI18nLocale() === 'he' && /^[A-Za-z0-9]/.test(name) ? `-${name}` : name;
}

/** One umpire call in words. */
export function callText(c: Call, names: [string, string]): string {
  const n = (p: Player) => names[p];
  switch (c.type) {
    case 'start':
      return t('match.say.start', { n: c.game, name: n(c.server) });
    case 'score':
      return t('match.say.score', { a: c.server, b: c.receiver });
    case 'serve':
      return t('match.say.serve', { name: n(c.server) });
    case 'gamePoint':
      return t('match.say.gamePoint');
    case 'matchPoint':
      return t('match.say.matchPoint');
    case 'game':
      return t('match.say.game', { name: afterPrefix(n(c.winner)), a: c.won, b: c.lost });
    case 'games': {
      const [x, y] = c.games;
      if (x === y) return t('match.say.gamesTie', { n: x });
      const lead: Player = x > y ? 0 : 1;
      return t('match.say.gamesLead', { a: Math.max(x, y), b: Math.min(x, y), name: afterPrefix(n(lead)) });
    }
    case 'match':
      return t('match.say.match', { name: afterPrefix(n(c.winner)), a: c.won, b: c.lost });
    case 'ends':
      return t('match.say.ends');
    case 'timeout':
      return t('match.say.timeout', { name: afterPrefix(n(c.player)) });
  }
}

/** Several calls: sentences for the voice, a short line for the screen. */
export function callsText(calls: Call[], names: [string, string]): { spoken: string; shown: string } {
  const parts = calls.map((c) => callText(c, names));
  return { spoken: parts.join('. '), shown: parts.join(' · ') };
}
