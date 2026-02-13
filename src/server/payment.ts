import type { PaymentSummary } from '@/kernel/payment';
import type {
  HeliusEnhancedTransaction,
  HeliusNativeTransfer,
  HeliusTokenTransfer,
} from './helius';
import { fetchEnhancedTransaction, fetchSignatureStatus } from './helius';

export async function getConfirmedPaymentSummary(
  txSig: string,
  apiKey: string,
): Promise<PaymentSummary> {
  const status = await fetchSignatureStatus(txSig, apiKey);
  if (!status) {
    throw new Error('SIGNATURE_NOT_CONFIRMED');
  }

  const tx = await fetchEnhancedTransaction(txSig, apiKey);
  if (!tx) {
    throw new Error('ENHANCED_TX_NOT_FOUND');
  }

  return mapEnhancedTransaction(tx);
}

export function mapEnhancedTransaction(
  tx: HeliusEnhancedTransaction,
): PaymentSummary {
  return {
    signature: tx.signature,
    transactionError: tx.transactionError,
    nativeTransfers: mapNativeTransfers(tx.nativeTransfers),
    tokenTransfers: mapTokenTransfers(tx.tokenTransfers),
  };
}

function mapNativeTransfers(
  transfers?: HeliusNativeTransfer[],
): PaymentSummary['nativeTransfers'] {
  if (!transfers) {
    return undefined;
  }

  return transfers.map((transfer) => ({
    fromUserAccount: transfer.fromUserAccount,
    toUserAccount: transfer.toUserAccount,
    amount: transfer.amount,
  }));
}

function mapTokenTransfers(
  transfers?: HeliusTokenTransfer[],
): PaymentSummary['tokenTransfers'] {
  if (!transfers) {
    return undefined;
  }

  return transfers.map((transfer) => ({
    fromUserAccount: transfer.fromUserAccount,
    toUserAccount: transfer.toUserAccount,
    amount: transfer.tokenAmount,
    mint: transfer.mint,
    decimals: transfer.decimals,
  }));
}
