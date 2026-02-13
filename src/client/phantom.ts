import type { Transaction } from '@solana/web3.js';
import bs58 from 'bs58';

export type PhantomProvider = {
  isPhantom?: boolean;
  publicKey?: { toString(): string };
  connect?: () => Promise<{ publicKey: { toString(): string } }>;
  disconnect?: () => Promise<void>;
  signMessage?: (message: Uint8Array) => Promise<{ signature: Uint8Array }>;
  signAndSendTransaction?: (transaction: Transaction) => Promise<{ signature: string }>;
};

export function getPhantomProvider(): PhantomProvider | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const anyWindow = window as Window & {
    phantom?: {
      solana?: PhantomProvider;
    };
  };

  return anyWindow.phantom?.solana ?? null;
}

export async function connectPhantom(): Promise<PhantomProvider> {
  const provider = getPhantomProvider();
  if (!provider || !provider.connect) {
    throw new Error('PHANTOM_NOT_AVAILABLE');
  }
  await provider.connect();
  return provider;
}

export async function disconnectPhantom(provider: PhantomProvider): Promise<void> {
  if (provider.disconnect) {
    await provider.disconnect();
  }
}

export async function signMessage(
  provider: PhantomProvider,
  message: string,
): Promise<string> {
  if (!provider.signMessage) {
    throw new Error('PHANTOM_SIGN_MESSAGE_UNAVAILABLE');
  }
  const encoder = new TextEncoder();
  const result = await provider.signMessage(encoder.encode(message));
  return bs58.encode(result.signature);
}

export async function signAndSendTransaction(
  provider: PhantomProvider,
  transaction: Transaction,
): Promise<string> {
  if (!provider.signAndSendTransaction) {
    throw new Error('PHANTOM_SIGN_AND_SEND_UNAVAILABLE');
  }
  const result = await provider.signAndSendTransaction(transaction);
  return result.signature;
}
