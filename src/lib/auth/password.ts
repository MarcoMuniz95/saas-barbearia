const PASSWORD_SALT = "barbersaas_salt_v1";

export async function hashPassword(plain: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${PASSWORD_SALT}:${plain}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyPassword(
  plain: string,
  expectedHash: string
): Promise<boolean> {
  const computed = await hashPassword(plain);
  return computed === expectedHash;
}
