import { FX_MICRO, type FxRateMicro } from '@lamim/core';

const TIMEOUT_MS = 6_000;

async function fetchJsonWithTimeout(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function toValidMicro(rate: unknown): FxRateMicro | null {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return null;
  const micro = Math.round(rate * FX_MICRO);
  if (micro < 1_000_000 || micro > 1_000_000_000) return null;
  return micro;
}

/**
 * Fetches real-time USD -> BDT exchange rate from public no-key CORS-enabled endpoints,
 * with automatic fallback and bounded timeouts.
 */
export async function fetchLiveUsdToBdtRate(): Promise<{ rateMicro: FxRateMicro; source: string }> {
  try {
    const primary = (await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD')) as {
      rates?: { BDT?: number };
    };
    const micro = toValidMicro(primary?.rates?.BDT);
    if (micro !== null) return { rateMicro: micro, source: 'live (open.er-api)' };
  } catch {
    // Fall through to secondary endpoint
  }

  const fallback = (await fetchJsonWithTimeout(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
  )) as { usd?: { bdt?: number } };
  const micro = toValidMicro(fallback?.usd?.bdt);
  if (micro !== null) return { rateMicro: micro, source: 'live (currency-api)' };

  throw new Error('Could not fetch live exchange rate');
}
