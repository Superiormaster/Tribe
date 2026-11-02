const REFERRAL_STORAGE_KEY = "tribe_pending_referral_code";

const SITE_URL = "https://tribe-app.app";

/**
 * Normalize an invitation code before storing or using it.
 */
export function normalizeReferralCode(
  value: string | null | undefined
): string | null {
  if (!value) return null;

  const code = value.trim().toUpperCase();

  // Your backend generates 10-character alphanumeric codes.
  if (!/^[A-Z0-9]{10}$/.test(code)) {
    return null;
  }

  return code;
}

/**
 * Read the referral code from the current URL.
 */
export function readReferralCodeFromUrl(): string | null {
  if (typeof window === "undefined") return null;

  const params = new URLSearchParams(window.location.search);

  return normalizeReferralCode(params.get("ref"));
}

/**
 * Preserve a referral code temporarily until registration or
 * Google sign-up can submit it to the backend.
 *
 * This stores only the invitation code, never authentication tokens.
 */
export function rememberReferralCode(
  code: string | null | undefined
): string | null {
  if (typeof window === "undefined") return null;

  const normalized = normalizeReferralCode(code);

  if (!normalized) return null;

  try {
    // Do not overwrite an existing invitation with an invalid value.
    window.sessionStorage.setItem(
      REFERRAL_STORAGE_KEY,
      normalized
    );

    return normalized;
  } catch {
    return null;
  }
}

/**
 * Capture a referral code from the URL, if present.
 *
 * If there is no referral parameter, preserve an existing pending code.
 */
export function captureReferralCode(): string | null {
  if (typeof window === "undefined") return null;

  const fromUrl = readReferralCodeFromUrl();

  if (fromUrl) {
    return rememberReferralCode(fromUrl);
  }

  return getPendingReferralCode();
}

/**
 * Get the pending referral code.
 */
export function getPendingReferralCode(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return normalizeReferralCode(
      window.sessionStorage.getItem(REFERRAL_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

/**
 * Remove the pending code after the backend has successfully
 * accepted the registration or Google sign-up request.
 */
export function clearPendingReferralCode(): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(REFERRAL_STORAGE_KEY);
  } catch {
    // Referral attribution must not crash the application.
  }
}

/**
 * Build a complete invitation URL.
 */
export function buildReferralUrl(code: string): string {
  const normalized = normalizeReferralCode(code);

  if (!normalized) {
    throw new Error("Invalid referral code.");
  }

  const url = new URL(SITE_URL);
  url.searchParams.set("ref", normalized);

  return url.toString();
}