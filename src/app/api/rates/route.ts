import { NextRequest, NextResponse } from 'next/server';

// Static fallback table vs USD in case external rate API is unreachable offline
const FALLBACK_VS_USD: Record<string, number> = {
  USD: 1,
  AUD: 1.54,
  GBP: 0.79,
  EUR: 0.92,
  KRW: 1380,
  JPY: 152,
  CAD: 1.38,
  NZD: 1.67,
  SGD: 1.34,
  THB: 35.5,
  VND: 25400,
  IDR: 15800,
  MXN: 19.2,
  CNY: 7.25,
  TWD: 32.3,
  CHF: 0.88,
};

export async function GET(req: NextRequest) {
  const from = (req.nextUrl.searchParams.get('from') || 'USD').toUpperCase();
  const to = (req.nextUrl.searchParams.get('to') || 'USD').toUpperCase();

  if (from === to) {
    return NextResponse.json({ from, to, rate: 1, source: 'identity' });
  }

  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`, {
      next: { revalidate: 21600 }, // 6h cache
    });
    if (res.ok) {
      const data = await res.json();
      const rate = data?.rates?.[to];
      if (typeof rate === 'number' && rate > 0) {
        return NextResponse.json({ from, to, rate, source: 'live' });
      }
    }
  } catch {
    // fallback below
  }

  const fromUsd = FALLBACK_VS_USD[from] || 1;
  const toUsd = FALLBACK_VS_USD[to] || 1;
  return NextResponse.json({
    from,
    to,
    rate: toUsd / fromUsd,
    source: 'estimated',
  });
}
