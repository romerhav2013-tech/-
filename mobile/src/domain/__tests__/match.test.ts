import { act, gameOver, serverAt, undoLast, view, type MatchAction, type MatchConfig, type Player } from '../match';

const cfg = (bestOf: 3 | 5 | 7 = 5, firstServer: Player = 0): MatchConfig => ({ names: ['Dana', 'Omer'], bestOf, firstServer });
const pts = (...ps: Player[]): MatchAction[] => ps.map((p) => ({ kind: 'point', p }));
/** A game won 11-x by `w`, played as x points to the loser first, then 11 to the winner. */
const game = (w: Player, lost = 0): MatchAction[] => pts(...Array<Player>(lost).fill(w === 0 ? 1 : 0), ...Array<Player>(11).fill(w));

describe('umpire rules', () => {
  it('ends a game at 11 with a two-point lead only', () => {
    expect(gameOver(11, 9)).toBe(true);
    expect(gameOver(11, 10)).toBe(false);
    expect(gameOver(12, 10)).toBe(true);
    expect(gameOver(10, 8)).toBe(false);
  });

  it('passes service every 2 points, and every point from 10-10', () => {
    expect([0, 1, 2, 3, 4].map((n) => serverAt(0, n, 0))).toEqual([0, 0, 1, 1, 0]);
    expect(serverAt(0, 10, 9)).toBe(1);
    expect(serverAt(0, 10, 10)).toBe(0);
    expect(serverAt(0, 11, 10)).toBe(1);
    expect(serverAt(0, 11, 11)).toBe(0);
    expect(serverAt(1, 10, 10)).toBe(1);
  });

  it('counts serves: 1 and 2, then single serves from 10-10', () => {
    expect(view(cfg(), pts()).serve).toBe(1);
    expect(view(cfg(), pts(0)).serve).toBe(2);
    const deuce = view(cfg(), pts(...Array<Player>(10).fill(0), ...Array<Player>(10).fill(1)));
    expect(deuce.score).toEqual([10, 10]);
    expect(deuce.serve).toBe(0);
  });

  it('gives the first serve of each game to the other player in turn', () => {
    expect(view(cfg(5, 1), []).server).toBe(1);
    expect(view(cfg(5, 1), game(0)).server).toBe(0);
    expect(view(cfg(5, 1), [...game(0), ...game(1)]).server).toBe(1);
  });

  it('wins the match at 3 games in a best of 5 and stops counting', () => {
    const actions = [...game(0, 5), ...game(1, 9), ...game(0), ...game(0, 3)];
    const v = view(cfg(5), actions);
    expect(v.games).toEqual([3, 1]);
    expect(v.winner).toBe(0);
    expect(v.done).toEqual([[11, 5], [9, 11], [11, 0], [11, 3]]);
    expect(v.score).toEqual([11, 3]);
    expect(view(cfg(5), [...actions, ...pts(1, 1)]).games).toEqual([3, 1]);
    expect(act(cfg(5), actions, { kind: 'point', p: 1 }).actions).toBe(actions);
  });

  it('changes ends after each game and at 5 in the deciding game', () => {
    expect(view(cfg(3), []).swapped).toBe(false);
    expect(view(cfg(3), game(0)).swapped).toBe(true);
    const twoAll = [...game(0), ...game(1)];
    const d = view(cfg(3), twoAll);
    expect(d.deciding).toBe(true);
    expect(d.swapped).toBe(false);
    expect(view(cfg(3), [...twoAll, ...pts(1, 1, 1, 1)]).swapped).toBe(false);
    const five = act(cfg(3), [...twoAll, ...pts(1, 1, 1, 1)], { kind: 'point', p: 1 });
    expect(view(cfg(3), five.actions).swapped).toBe(true);
    expect(five.calls).toContainEqual({ type: 'ends' });
    // Only once: the next point does not change ends again.
    expect(act(cfg(3), five.actions, { kind: 'point', p: 0 }).calls).not.toContainEqual({ type: 'ends' });
  });

  it('calls the score with the server first, and the new server by name', () => {
    let a: MatchAction[] = [];
    let r = act(cfg(5, 0), a, { kind: 'point', p: 1 });
    expect(r.calls).toEqual([{ type: 'score', server: 0, receiver: 1 }]);
    a = r.actions;
    r = act(cfg(5, 0), a, { kind: 'point', p: 1 });
    // 0-2: service passes to player 1, who now leads 2-0.
    expect(r.calls).toEqual([{ type: 'score', server: 2, receiver: 0 }, { type: 'serve', server: 1 }]);
  });

  it('calls game point and match point', () => {
    const ten = pts(...Array<Player>(10).fill(0));
    expect(act(cfg(3), ten.slice(0, 9), { kind: 'point', p: 0 }).calls).toContainEqual({ type: 'gamePoint', player: 0 });
    const oneUp = [...game(0), ...ten.slice(0, 9)];
    expect(act(cfg(3), oneUp, { kind: 'point', p: 0 }).calls).toContainEqual({ type: 'matchPoint', player: 0 });
  });

  it('announces the end of a game, the games, the ends and the next server', () => {
    const r = act(cfg(5, 0), pts(...Array<Player>(10).fill(1), 0, 0, 0), { kind: 'point', p: 1 });
    expect(r.calls).toEqual([
      { type: 'game', winner: 1, won: 11, lost: 3 },
      { type: 'games', games: [0, 1] },
      { type: 'ends' },
      { type: 'start', game: 2, server: 1 },
    ]);
  });

  it('announces the match', () => {
    const r = act(cfg(3), [...game(1), ...pts(...Array<Player>(10).fill(1), 0)], { kind: 'point', p: 1 });
    expect(r.calls).toEqual([
      { type: 'game', winner: 1, won: 11, lost: 1 },
      { type: 'match', winner: 1, won: 2, lost: 0 },
    ]);
  });

  it('allows one timeout per player and undoes the last action', () => {
    let r = act(cfg(), [], { kind: 'timeout', p: 0 });
    expect(r.calls).toEqual([{ type: 'timeout', player: 0 }]);
    expect(view(cfg(), r.actions).timeouts).toEqual([true, false]);
    const again = act(cfg(), r.actions, { kind: 'timeout', p: 0 });
    expect(again.actions).toBe(r.actions);
    expect(again.calls).toEqual([]);
    r = act(cfg(), r.actions, { kind: 'point', p: 1 });
    expect(view(cfg(), undoLast(r.actions)).score).toEqual([0, 0]);
    expect(view(cfg(), undoLast(undoLast(r.actions))).timeouts).toEqual([false, false]);
  });

  it('undo across the end of a game restores the old game', () => {
    const a = [...pts(...Array<Player>(10).fill(0))];
    const won = act(cfg(), a, { kind: 'point', p: 0 }).actions;
    expect(view(cfg(), won).game).toBe(2);
    const back = view(cfg(), undoLast(won));
    expect(back.game).toBe(1);
    expect(back.score).toEqual([10, 0]);
    expect(back.swapped).toBe(false);
  });
});
