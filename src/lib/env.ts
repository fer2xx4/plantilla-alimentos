const DEFAULT_DEV_SECRET =
  "dev-plantilla-alimentos-secret-key-change-in-production-2026";

/**
 * Returns the HMAC secret used to sign admin session tokens.
 * Fails loudly in production if AUTH_SECRET is missing or left at the dev default.
 */
export function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret === DEFAULT_DEV_SECRET || secret.length < 32) {
      throw new Error(
        "AUTH_SECRET must be set to a strong secret (>= 32 chars) in production."
      );
    }
  }
  return new TextEncoder().encode(secret || DEFAULT_DEV_SECRET);
}

export function getStorageProviderName(): "local" | "cloud" {
  return process.env.STORAGE_PROVIDER === "cloud" ? "cloud" : "local";
}
