import { Connection, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';

export const DEFAULT_SOLANA_RPC_URL = 'https://api.mainnet-beta.solana.com';

export async function buildSolTransferTransaction(params: {
  from: string;
  to: string;
  lamports: number;
  rpcUrl?: string;
}): Promise<{ transaction: Transaction; blockhash: string } > {
  const connection = new Connection(params.rpcUrl ?? DEFAULT_SOLANA_RPC_URL);
  const { blockhash } = await connection.getLatestBlockhash();

  const tx = new Transaction({
    feePayer: new PublicKey(params.from),
    recentBlockhash: blockhash,
  });

  tx.add(
    SystemProgram.transfer({
      fromPubkey: new PublicKey(params.from),
      toPubkey: new PublicKey(params.to),
      lamports: params.lamports,
    }),
  );

  return { transaction: tx, blockhash };
}
