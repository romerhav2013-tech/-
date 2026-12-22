/**
 * Wrap an async job so runs never overlap: a call made while a run is going only stores its
 * arguments, and one more run starts afterwards with the newest of them. Used to re-plan
 * notifications, where two overlapping runs would each cancel and then each schedule,
 * leaving every reminder twice.
 */
export function latestOnly<A extends unknown[]>(job: (...args: A) => Promise<void>) {
  let next: A | null = null;
  let running: Promise<void> | null = null;
  return (...args: A): Promise<void> => {
    next = args;
    if (!running) {
      running = (async () => {
        try {
          while (next) {
            const a = next;
            next = null;
            await job(...a).catch(() => undefined);
          }
        } finally {
          running = null;
        }
      })();
    }
    return running;
  };
}
