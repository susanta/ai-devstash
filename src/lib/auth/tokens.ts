import {
  createCipheriv,
  createDecipheriv,
  createHash,
  hkdfSync,
  randomBytes,
} from "node:crypto";

const CIPHER = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_INFO = "devstash-refresh-token-successor";

let cachedKey: Buffer | undefined;

function getEncryptionKey(): Buffer {
  if (cachedKey) return cachedKey;

  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not set");
  }

  cachedKey = Buffer.from(hkdfSync("sha256", secret, "", KEY_INFO, 32));
  return cachedKey;
}

/** A random single-use token (32 bytes, base64url) for refresh, verification and reset links. */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Encrypts a successor token as `iv.authTag.ciphertext` (base64url parts). */
export function encryptSuccessor(token: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(CIPHER, getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [iv, authTag, ciphertext].map((part) => part.toString("base64url")).join(".");
}

export function decryptSuccessor(payload: string): string {
  const [iv, authTag, ciphertext] = payload
    .split(".")
    .map((part) => Buffer.from(part, "base64url"));

  if (!iv || !authTag || !ciphertext) {
    throw new Error("Malformed successor payload");
  }

  const decipher = createDecipheriv(CIPHER, getEncryptionKey(), iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
