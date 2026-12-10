import AsyncStorage from "@react-native-async-storage/async-storage";
import { Linking } from "react-native";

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

// Backend generates 10-character alphanumeric codes.
if (!/^[A-Z0-9]{10}$/.test(code)) {
return null;
}

return code;
}

/**

* Read the referral code from the incoming app URL.
  */
  export async function readReferralCodeFromUrl(): Promise<string | null> {
  try {
  const url = await Linking.getInitialURL();
  
  if (!url) return null;
  
  const params = new URL(url).searchParams;
  
  return normalizeReferralCode(params.get("ref"));
  } catch {
  return null;
  }
  }

/**

* Preserve a referral code temporarily until registration
* or Google sign-up submits it to the backend.
* 
* Stores only the invitation code, never authentication tokens.
  */
  export async function rememberReferralCode(
  code: string | null | undefined
  ): Promise<string | null> {
  const normalized = normalizeReferralCode(code);

if (!normalized) return null;

try {
await AsyncStorage.setItem(
REFERRAL_STORAGE_KEY,
normalized
);

return normalized;

} catch {
return null;
}
}

/**

* Capture a referral code from the incoming URL.
* 
* If there is no referral parameter, preserve an existing
* pending referral code.
  */
  export async function captureReferralCode(): Promise<string | null> {
  const fromUrl = await readReferralCodeFromUrl();

if (fromUrl) {
return rememberReferralCode(fromUrl);
}

return getPendingReferralCode();
}

/**

* Get the pending referral code.
  */
  export async function getPendingReferralCode(): Promise<string | null> {
  try {
  const storedCode = await AsyncStorage.getItem(
  REFERRAL_STORAGE_KEY
  );
  
  return normalizeReferralCode(storedCode);
  } catch {
  return null;
  }
  }

/**

* Remove the pending code after the backend successfully
* accepts registration or Google sign-up.
  */
  export async function clearPendingReferralCode(): Promise<void> {
  try {
  await AsyncStorage.removeItem(REFERRAL_STORAGE_KEY);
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

return `${SITE_URL}/?ref=${encodeURIComponent(normalized)}`;
}