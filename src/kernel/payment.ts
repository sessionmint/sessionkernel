import { MINSTR_MINT, type Currency, type KernelSnapshotBase } from './types';

export interface PaymentTransfer {
  fromUserAccount: string;
  toUserAccount: string;
  amount: number | string;
  mint?: string;
  decimals?: number;
}

export interface PaymentSummary {
  signature: string;
  transactionError?: unknown;
  nativeTransfers?: PaymentTransfer[];
  tokenTransfers?: PaymentTransfer[];
}

export interface PaymentMatch {
  payerWallet: string;
  currency: Currency;
  amountLamports?: number;
  tokenAmountRaw?: string;
}

export function toRawTokenAmount(
  amount: number | string,
  decimals?: number,
): bigint {
  if (decimals === undefined || decimals === null) {
    return BigInt(Math.trunc(Number(amount)));
  }

  const normalized = String(amount);
  const [whole, frac = ''] = normalized.split('.');
  const padded = frac.padEnd(decimals, '0').slice(0, decimals);
  const wholeValue = whole === '' ? '0' : whole;
  const fracValue = padded === '' ? '0' : padded;
  return (
    BigInt(wholeValue) * 10n ** BigInt(decimals) + BigInt(fracValue)
  );
}

export function findNativeTransfer(
  summary: PaymentSummary,
  recipient: string,
  minLamports: number,
): PaymentMatch | null {
  if (!summary.nativeTransfers) {
    return null;
  }

  for (const transfer of summary.nativeTransfers) {
    if (transfer.toUserAccount !== recipient) {
      continue;
    }
    const lamports = Number(transfer.amount);
    if (!Number.isFinite(lamports) || lamports < minLamports) {
      continue;
    }
    return {
      payerWallet: transfer.fromUserAccount,
      currency: 'SOL',
      amountLamports: lamports,
    };
  }

  return null;
}

export function findMinstrTransfer(
  summary: PaymentSummary,
  recipient: string,
  minRaw: string,
): PaymentMatch | null {
  if (!summary.tokenTransfers) {
    return null;
  }

  const minRawBig = BigInt(minRaw);

  for (const transfer of summary.tokenTransfers) {
    if (transfer.toUserAccount !== recipient) {
      continue;
    }
    if (transfer.mint !== MINSTR_MINT) {
      continue;
    }
    const raw = toRawTokenAmount(transfer.amount, transfer.decimals);
    if (raw < minRawBig) {
      continue;
    }
    return {
      payerWallet: transfer.fromUserAccount,
      currency: 'MINSTR',
      tokenAmountRaw: raw.toString(),
    };
  }

  return null;
}

export function verifySolPayment(
  snapshot: KernelSnapshotBase,
  summary: PaymentSummary,
  minLamports: number,
): PaymentMatch {
  if (summary.transactionError) {
    throw new Error('TRANSACTION_FAILED');
  }
  if (!snapshot.custodianWallet) {
    throw new Error('CUSTODIAN_WALLET_MISSING');
  }

  const match = findNativeTransfer(summary, snapshot.custodianWallet, minLamports);
  if (!match) {
    throw new Error('PAYMENT_NOT_FOUND');
  }

  return match;
}

export function verifyMinstrPayment(
  snapshot: KernelSnapshotBase,
  summary: PaymentSummary,
  minRaw: string,
): PaymentMatch {
  if (summary.transactionError) {
    throw new Error('TRANSACTION_FAILED');
  }
  if (!snapshot.custodianWallet) {
    throw new Error('CUSTODIAN_WALLET_MISSING');
  }

  const match = findMinstrTransfer(summary, snapshot.custodianWallet, minRaw);
  if (!match) {
    throw new Error('PAYMENT_NOT_FOUND');
  }

  return match;
}
