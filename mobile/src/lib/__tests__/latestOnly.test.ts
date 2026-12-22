import { latestOnly } from '../latestOnly';

describe('latestOnly: re-planning reminders never overlaps', () => {
  it('runs one at a time and finishes with the newest arguments', async () => {
    const log: string[] = [];
    let active = 0;
    let maxActive = 0;
    const job = latestOnly(async (v: number) => {
      active++;
      maxActive = Math.max(maxActive, active);
      log.push(`start ${v}`);
      await new Promise((r) => setTimeout(r, 5));
      log.push(`end ${v}`);
      active--;
    });
    // Five quick calls, like tapping the reminder hour stepper.
    const runs = [1, 2, 3, 4, 5].map((v) => job(v));
    await Promise.all(runs);
    expect(maxActive).toBe(1);
    expect(log).toEqual(['start 1', 'end 1', 'start 5', 'end 5']);
  });

  it('keeps working after a failed run', async () => {
    const seen: number[] = [];
    const job = latestOnly(async (v: number) => {
      seen.push(v);
      if (v === 1) throw new Error('boom');
    });
    await job(1);
    await job(2);
    expect(seen).toEqual([1, 2]);
  });
});
