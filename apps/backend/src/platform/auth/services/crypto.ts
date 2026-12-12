import { createHash } from "node:crypto"

/** 32 random bytes, base64url without padding (43 chars). Used for refresh, verify and reset tokens. */
export const generateToken = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Buffer.from(bytes).toString("base64url")
}

/** SHA-256 hex. Tokens are stored hashed so a leaked database yields nothing usable. */
export const hashToken = (token: string): string => createHash("sha256").update(token).digest("hex")
