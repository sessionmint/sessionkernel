export interface DexScreenerPairData {
  priceUsd: number;
  priceChange24h?: number | null;
  volume24hUsd?: number | null;
}

export async function fetchDexScreenerTokenData(
  tokenMint: string,
): Promise<DexScreenerPairData | null> {
  const url = `https://api.dexscreener.com/latest/dex/tokens/${tokenMint}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`DEXSCREENER_${res.status}`);
  }

  const json = (await res.json()) as {
    pairs?: Array<{
      priceUsd?: string;
      priceChange?: { h24?: number };
      volume?: { h24?: number };
    }>;
  };

  const pair = json.pairs?.[0];
  if (!pair || !pair.priceUsd) {
    return null;
  }

  return {
    priceUsd: Number(pair.priceUsd),
    priceChange24h: pair.priceChange?.h24 ?? null,
    volume24hUsd: pair.volume?.h24 ?? null,
  };
}
