import { describe, expect, it } from 'vitest';
import { withSingleFlightRefresh } from './refresh-lock';

describe('Single-Flight Refresh Coalescing Lock', () => {
  it('coalesces 5 concurrent requests sharing a refreshToken into 1 upstream call', async () => {
    let callCount = 0;
    const executeRefresh = async () => {
      callCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 25));
      return {
        accessToken: `new-access-${callCount}`,
        refreshToken: `new-refresh-${callCount}`,
      };
    };

    const results = await Promise.all(
      Array.from({ length: 5 }, () => withSingleFlightRefresh('shared-rt-1', executeRefresh)),
    );

    expect(callCount).toBe(1);
    for (const res of results) {
      expect(res).toEqual({
        accessToken: 'new-access-1',
        refreshToken: 'new-refresh-1',
      });
    }

    const nextResult = await withSingleFlightRefresh('shared-rt-1', executeRefresh);
    expect(callCount).toBe(2);
    expect(nextResult.accessToken).toBe('new-access-2');
  });

  it('clears lock cleanly when refresh fails so subsequent retries run independently', async () => {
    let attempt = 0;
    const flakyRefresh = async () => {
      attempt += 1;
      if (attempt === 1) {
        throw new Error('Upstream transient failure');
      }
      return { accessToken: 'recovered' };
    };

    await expect(withSingleFlightRefresh('shared-rt-fail', flakyRefresh)).rejects.toThrow(
      'Upstream transient failure',
    );
    await expect(withSingleFlightRefresh('shared-rt-fail', flakyRefresh)).resolves.toEqual({
      accessToken: 'recovered',
    });
    expect(attempt).toBe(2);
  });
});
