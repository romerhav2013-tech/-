/**
 * The umpire: table-tennis singles scoring by the ITTF rules (Handbook 2.11 to 2.14).
 *
 * - A game goes to 11, with a two-point lead from 10-10.
 * - Service passes after every 2 points; from 10-10 after every point.
 * - Whoever served first in a game receives first in the next.
 * - A match is the best of 3, 5 or 7 games.
 * - Players change ends after each game and, in the deciding game, when one of them first
 *   reaches 5 points.
 * - Each player may call one timeout (up to a minute) per match.
 *
 * A match is a config plus the list of what happened (points and timeouts). Everything else,
 * the score, the server, the ends, is worked out from that list, so undo is "drop the last
 * entry" and a saved match is just the list.
 */

export type Player = 0 | 1;
export type BestOf = 3 | 5 | 7;

export interface MatchConfig {
  names: [string, string];
  bestOf: BestOf;
  /** Who serves first in the first game. */
  firstServer: Player;
}

export type MatchAction = { kind: 'point'; p: Player } | { kind: 'timeout'; p: Player };

export interface MatchView {
  /** Points in the game being played (or the last game, once the match is over). */
  score: [number, number];
  /** Games won. */
  games: [number, number];
  /** Finished games, in order, as [player 0, player 1]. */
  done: [number, number][];
  /** 1-based number of the game being played. */
  game: number;
  /** Whether this game is the last one possible (2-2 in a best of 5). */
  deciding: boolean;
  server: Player;
  /** 1 or 2: which of the server's two serves comes next. 0 from 10-10, when each serves once. */
  serve: 0 | 1 | 2;
  /** True while the players stand at the ends opposite to where they started. */
  swapped: boolean;
  /** A player one point from the game, or null. */
  gamePoint: Player | null;
  /** A player one point from the match, or null. */
  matchPoint: Player | null;
  timeouts: [boolean, boolean];
  winner: Player | null;
}

export const POINTS = 11;

export const gamesToWin = (bestOf: BestOf) => (bestOf + 1) / 2;

const other = (p: Player): Player => (p === 0 ? 1 : 0);

/** Whether a game with this score is over. */
export function gameOver(a: number, b: number): boolean {
  return Math.max(a, b) >= POINTS && Math.abs(a - b) >= 2;
}

/** Who serves at this score, given who served first in the game. */
export function serverAt(first: Player, a: number, b: number): Player {
  const n = a + b;
  const turn = n < 2 * (POINTS - 1) ? Math.floor(n / 2) : n;
  return turn % 2 === 0 ? first : other(first);
}

/** Work out the whole state of a match from its actions. Actions after the match is won are ignored. */
export function view(config: MatchConfig, actions: MatchAction[]): MatchView {
  const need = gamesToWin(config.bestOf);
  let score: [number, number] = [0, 0];
  const games: [number, number] = [0, 0];
  const done: [number, number][] = [];
  const timeouts: [boolean, boolean] = [false, false];
  let winner: Player | null = null;

  for (const a of actions) {
    if (winner !== null) break;
    if (a.kind === 'timeout') {
      timeouts[a.p] = true;
      continue;
    }
    score[a.p] += 1;
    if (gameOver(score[0], score[1])) {
      const w: Player = score[0] > score[1] ? 0 : 1;
      games[w] += 1;
      done.push(score);
      if (games[w] >= need) winner = w;
      else score = [0, 0];
    }
  }

  // Once the match is over, show the last game's score and stop the clockwork.
  const finished = winner !== null;
  const game = finished ? done.length : done.length + 1;
  const deciding = game === config.bestOf;
  const first: Player = (game - 1) % 2 === 0 ? config.firstServer : other(config.firstServer);
  const server = serverAt(first, score[0], score[1]);
  const n = score[0] + score[1];
  const serve = n >= 2 * (POINTS - 1) ? 0 : n % 2 === 0 ? 1 : 2;
  // Ends change after every finished game, and at 5 in the deciding game.
  const changes = (finished ? done.length - 1 : done.length) + (deciding && Math.max(score[0], score[1]) >= 5 ? 1 : 0);

  const pointFor = (p: Player) => !finished && score[p] >= POINTS - 1 && score[p] - score[other(p)] >= 1;
  const gamePoint: Player | null = pointFor(0) ? 0 : pointFor(1) ? 1 : null;
  const matchPoint: Player | null = gamePoint !== null && games[gamePoint] === need - 1 ? gamePoint : null;

  return { score, games, done, game, deciding, server, serve, swapped: changes % 2 === 1, gamePoint, matchPoint, timeouts, winner };
}

/** What the umpire says. The screen turns these into words in the player's language. */
export type Call =
  | { type: 'start'; game: number; server: Player }
  | { type: 'score'; server: number; receiver: number }
  | { type: 'serve'; server: Player }
  | { type: 'gamePoint'; player: Player }
  | { type: 'matchPoint'; player: Player }
  | { type: 'game'; winner: Player; won: number; lost: number }
  | { type: 'games'; games: [number, number] }
  | { type: 'match'; winner: Player; won: number; lost: number }
  | { type: 'ends' }
  | { type: 'timeout'; player: Player };

/** The calls at the start of a match (or when an open match is picked up again). */
export function openingCalls(v: MatchView): Call[] {
  if (v.winner !== null) return [];
  const calls: Call[] = [{ type: 'start', game: v.game, server: v.server }];
  if (v.score[0] + v.score[1] > 0) calls.push(scoreCall(v));
  return calls;
}

function scoreCall(v: MatchView): Call {
  return { type: 'score', server: v.score[v.server], receiver: v.score[other(v.server)] };
}

/**
 * The calls after an action, from the state before and after it. The order follows a
 * human umpire: the score with the server's points first, then game or match point, then
 * the next server's name when service changes. At the end of a game: who took it and by
 * what score, the games, the change of ends, and who serves first in the next game.
 */
export function callsAfter(before: MatchView, after: MatchView, action: MatchAction): Call[] {
  if (action.kind === 'timeout') return [{ type: 'timeout', player: action.p }];
  if (after.winner !== null && before.winner === null) {
    const last = after.done[after.done.length - 1];
    const w = after.winner;
    return [
      { type: 'game', winner: w, won: last[w], lost: last[other(w)] },
      { type: 'match', winner: w, won: after.games[w], lost: after.games[other(w)] },
    ];
  }
  if (after.done.length > before.done.length) {
    const last = after.done[after.done.length - 1];
    const w: Player = last[0] > last[1] ? 0 : 1;
    return [
      { type: 'game', winner: w, won: last[w], lost: last[other(w)] },
      { type: 'games', games: after.games },
      { type: 'ends' },
      { type: 'start', game: after.game, server: after.server },
    ];
  }
  const calls: Call[] = [scoreCall(after)];
  if (after.matchPoint !== null) calls.push({ type: 'matchPoint', player: after.matchPoint });
  else if (after.gamePoint !== null) calls.push({ type: 'gamePoint', player: after.gamePoint });
  if (after.swapped !== before.swapped) calls.push({ type: 'ends' });
  if (after.server !== before.server) calls.push({ type: 'serve', server: after.server });
  return calls;
}

/** Add an action, unless the match is already over (or the player has had their timeout). */
export function act(config: MatchConfig, actions: MatchAction[], action: MatchAction): { actions: MatchAction[]; calls: Call[] } {
  const before = view(config, actions);
  if (before.winner !== null) return { actions, calls: [] };
  if (action.kind === 'timeout' && before.timeouts[action.p]) return { actions, calls: [] };
  const next = [...actions, action];
  return { actions: next, calls: callsAfter(before, view(config, next), action) };
}

/** Take back the last point or timeout. */
export function undoLast(actions: MatchAction[]): MatchAction[] {
  return actions.slice(0, -1);
}
