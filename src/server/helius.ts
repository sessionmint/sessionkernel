export interface HeliusNativeTransfer {
  fromUserAccount: string;
  toUserAccount: string;
  amount: number;
}

export interface HeliusTokenTransfer {
  fromUserAccount: string;
  toUserAccount: string;
  mint: string;
  tokenAmount: number | string;
  decimals?: number;
}

export interface HeliusEnhancedTransaction {
  signature: string;
  transactionError?: unknown;
  nativeTransfers?: HeliusNativeTransfer[];
  tokenTransfers?: HeliusTokenTransfer[];
}

export interface HeliusWebhook {
  webhookID: string;
  webhookURL: string;
  transactionTypes: string[];
  accountAddresses: string[];
  webhookType: string;
  authHeader: string;
}

export async function fetchEnhancedTransaction(
  txSig: string,
  apiKey: string,
): Promise<HeliusEnhancedTransaction | null> {
  const url = `https://api.helius.xyz/v0/transactions?api-key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      transactions: [txSig],
      commitment: 'confirmed',
    }),
  });

  if (!res.ok) {
    throw new Error(`HELIUS_HTTP_${res.status}`);
  }

  const json = (await res.json()) as HeliusEnhancedTransaction[];
  if (!Array.isArray(json) || json.length === 0) {
    return null;
  }

  return json[0] ?? null;
}

export async function fetchSignatureStatus(
  txSig: string,
  apiKey: string,
): Promise<'confirmed' | 'finalized' | null> {
  const rpcUrl = `https://mainnet.helius-rpc.com/?api-key=${apiKey}`;
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getSignatureStatuses',
      params: [[txSig], { searchTransactionHistory: true }],
    }),
  });

  if (!res.ok) {
    throw new Error(`HELIUS_RPC_${res.status}`);
  }

  const json = (await res.json()) as {
    result?: {
      value?: Array<{
        confirmationStatus?: 'processed' | 'confirmed' | 'finalized' | null;
        err?: unknown;
      } | null>;
    };
  };

  const status = json?.result?.value?.[0];
  if (!status || status.err) {
    return null;
  }

  if (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized') {
    return status.confirmationStatus;
  }

  return null;
}

export async function createWebhook(
  apiKey: string,
  params: {
    webhookURL: string;
    transactionTypes: string[];
    accountAddresses: string[];
    webhookType: string;
    authHeader: string;
    encoding?: string;
    txnStatus?: string;
  },
): Promise<HeliusWebhook> {
  const url = `https://api.helius.xyz/v0/webhooks?api-key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HELIUS_WEBHOOK_CREATE_${res.status}:${text}`);
  }

  return (await res.json()) as HeliusWebhook;
}

export async function updateWebhook(
  apiKey: string,
  webhookId: string,
  params: {
    webhookURL?: string;
    transactionTypes?: string[];
    accountAddresses?: string[];
    webhookType?: string;
    authHeader?: string;
    encoding?: string;
    txnStatus?: string;
  },
): Promise<HeliusWebhook> {
  const url = `https://api.helius.xyz/v0/webhooks/${webhookId}?api-key=${apiKey}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HELIUS_WEBHOOK_UPDATE_${res.status}:${text}`);
  }

  return (await res.json()) as HeliusWebhook;
}
