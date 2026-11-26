import { createHash } from 'node:crypto';

const inFlightRefreshes = new Map<string, Promise<unknown>>();

export function withSingleFlightRefresh<T>(
  refreshToken: string,
  executor: () => Promise<T>,
): Promise<T> {
  const tokenKey = createHash('sha256').update(refreshToken, 'utf8').digest('hex');
  const existing = inFlightRefreshes.get(tokenKey) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const pending = Promise.resolve()
    .then(executor)
    .finally(() => {
      inFlightRefreshes.delete(tokenKey);
    });

  inFlightRefreshes.set(tokenKey, pending);
  return pending;
}
