import { createHash } from 'crypto';

function sha256hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * Computes the X-Signature header value.
 *
 * Formula: sha256( sha256(salt) + sha256(sha256(body)) )
 * All intermediate digests are hex strings.
 */
export function computeSignature(salt: string, body: string): string {
  const saltHash   = sha256hex(salt);
  const bodyHash   = sha256hex(sha256hex(body));
  return sha256hex(saltHash + bodyHash);
}
