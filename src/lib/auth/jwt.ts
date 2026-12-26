import type { UserRole } from "@/lib/db/schema";

export const SESSION_COOKIE_NAME = "barbersaas_session";

export interface SessionPayload {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string | null;
  tenantSlug: string | null;
}

interface JwtClaims extends SessionPayload {
  iat: number;
  exp: number;
}

function getSecretBytes(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "barbersaas-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(): Promise<CryptoKey> {
  const keyData = getSecretBytes();
  return crypto.subtle.importKey(
    "raw",
    keyData.buffer.slice(
      keyData.byteOffset,
      keyData.byteOffset + keyData.byteLength
    ) as ArrayBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Assina JWT HS256 usando WebCrypto puro (100% compatível com Edge Runtime e Node.js,
 * zero dependências que usem APIs incompatíveis no build do Middleware).
 */
export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  const encoder = new TextEncoder();
  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = toBase64Url(
    encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" }))
  );
  const claims: JwtClaims = {
    ...payload,
    iat: nowSec,
    exp: nowSec + 60 * 60 * 24 * 7,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(claims)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await getHmacKey();
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(signingInput)
  );

  return `${signingInput}.${toBase64Url(new Uint8Array(sigBuffer))}`;
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, sigB64] = parts;
    const key = await getHmacKey();
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer.slice(
        sigBytes.byteOffset,
        sigBytes.byteOffset + sigBytes.byteLength
      ) as ArrayBuffer,
      new TextEncoder().encode(`${headerB64}.${payloadB64}`)
    );

    if (!valid) return null;

    const jsonStr = new TextDecoder().decode(fromBase64Url(payloadB64));
    const claims = JSON.parse(jsonStr) as Partial<JwtClaims>;
    const nowSec = Math.floor(Date.now() / 1000);

    if (!claims.userId || !claims.role) return null;
    if (typeof claims.exp === "number" && claims.exp < nowSec) return null;

    return {
      userId: String(claims.userId),
      name: String(claims.name || ""),
      email: String(claims.email || ""),
      role: claims.role as UserRole,
      tenantId: claims.tenantId ? String(claims.tenantId) : null,
      tenantSlug: claims.tenantSlug ? String(claims.tenantSlug) : null,
    };
  } catch {
    return null;
  }
}
