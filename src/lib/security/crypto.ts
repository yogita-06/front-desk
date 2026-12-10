import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";

const ENC_PREFIX = "enc:v1:";

function getEncryptionSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET must be configured in production.");
    }
    return "dev-only-fallback-secret-change-in-env";
  }
  return secret;
}

function deriveAesKey(): Buffer {
  return crypto.createHash("sha256").update(getEncryptionSecret()).digest();
}

export function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveAesKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSecret(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  if (!value.startsWith(ENC_PREFIX)) {
    // Legacy plaintext fallback only if not prefixed
    return value;
  }
  const rest = value.slice(ENC_PREFIX.length);
  const parts = rest.split(".");
  if (parts.length !== 3) return null;
  try {
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, "base64url");
    const authTag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", deriveAesKey(), iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export interface OAuthStatePayload {
  nonce: string;
  userId: string;
  businessId: string;
}

function getJwtKey(): Uint8Array {
  return new TextEncoder().encode(getEncryptionSecret());
}

export async function signOAuthState(payload: OAuthStatePayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getJwtKey());
}

export async function verifyOAuthState(
  token: string
): Promise<OAuthStatePayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtKey());
    if (
      typeof payload.nonce === "string" &&
      typeof payload.userId === "string" &&
      typeof payload.businessId === "string"
    ) {
      return {
        nonce: payload.nonce,
        userId: payload.userId,
        businessId: payload.businessId,
      };
    }
    return null;
  } catch {
    return null;
  }
}
