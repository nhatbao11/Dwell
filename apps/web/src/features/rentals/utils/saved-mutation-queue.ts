const queues = new Map<string, Promise<void>>();

/** Keep the final user intent deterministic when the same saved item is toggled quickly. */
export function enqueueSavedMutation(key: string, mutation: () => Promise<void>) {
  const previous = queues.get(key) || Promise.resolve();
  const current = previous.catch(() => undefined).then(mutation);
  queues.set(key, current);
  const cleanup = () => {
    if (queues.get(key) === current) queues.delete(key);
  };
  current.then(cleanup, cleanup);
  return current;
}
