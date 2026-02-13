export type PhantomProvider = {
  isPhantom?: boolean;
  connect?: () => Promise<unknown>;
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