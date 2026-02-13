import bs58 from 'bs58';
import nacl from 'tweetnacl';

export function verifyMessageSignature(
  message: string,
  signatureBase58: string,
  publicKeyBase58: string,
): boolean {
  const encoder = new TextEncoder();
  const msgBytes = encoder.encode(message);
  const sigBytes = bs58.decode(signatureBase58);
  const pubBytes = bs58.decode(publicKeyBase58);
  return nacl.sign.detached.verify(msgBytes, sigBytes, pubBytes);
}
