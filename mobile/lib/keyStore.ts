import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ACTIVE_ACCOUNT_KEY = "active_account";

function encodeKeyPart(value: string) {
  return Array.from(value.trim().toLowerCase())
    .map((char) => char.charCodeAt(0).toString(16).padStart(2, "0"))
    .join("");
}

function getRefreshTokenKey(email: string) {
  return `refresh_${encodeKeyPart(email)}`;
}

function getPrivateKeyKey(email: string) {
  return `private_${encodeKeyPart(email)}`;
}

function validateKey(key: string) {
  console.log("🔑 SecureStore key:", JSON.stringify(key));

  if (
    !key ||
    !/^[A-Za-z0-9._-]+$/.test(key)
  ) {
    console.error("❌ INVALID SECURESTORE KEY:", JSON.stringify(key));
    throw new Error(`Invalid SecureStore key: ${key}`);
  }
}

export async function setActiveAccount(email: string) {
  console.log("👤 setActiveAccount:", email);
  await AsyncStorage.setItem(
    ACTIVE_ACCOUNT_KEY,
    email
  );
}

export async function getActiveAccount() {
  const value =
    await AsyncStorage.getItem(
      ACTIVE_ACCOUNT_KEY
    );

  console.log("👤 getActiveAccount:", value);

  return value;
}

export async function clearActiveAccount() {
  await AsyncStorage.removeItem(
    ACTIVE_ACCOUNT_KEY
  );
}

export async function storeRefreshToken(
  email: string,
  token: string
) {
  const key = getRefreshTokenKey(email);

  console.log(
    "💾 storeRefreshToken:",
    JSON.stringify(key)
  );

  validateKey(key);

  await SecureStore.setItemAsync(
    key,
    token
  );

  console.log("✅ refresh token stored");
}

export async function getRefreshToken(
  email?: string
) {
  const selected =
    email || (await getActiveAccount());

  console.log(
    "📖 getRefreshToken selected:",
    selected
  );

  if (!selected) {
    console.log(
      "⚠️ No active account"
    );
    return null;
  }

  const key =
    getRefreshTokenKey(selected);

  console.log(
    "📖 getRefreshToken key:",
    JSON.stringify(key)
  );

  validateKey(key);

  try {
    const token =
      await SecureStore.getItemAsync(key);

    console.log(
      "✅ getRefreshToken result:",
      !!token
    );

    return token;
  } catch (error) {
    console.error(
      "❌ SecureStore GET failed:",
      error
    );

    throw error;
  }
}

export async function deleteRefreshToken(
  email?: string
) {
  const selected =
    email || (await getActiveAccount());

  if (!selected) return;

  const key =
    getRefreshTokenKey(selected);

  validateKey(key);

  await SecureStore.deleteItemAsync(key);
}

export async function clearAllTokens() {
  const selected =
    await getActiveAccount();

  if (!selected) return;

  const key =
    getRefreshTokenKey(selected);

  validateKey(key);

  await SecureStore.deleteItemAsync(key);
}

export async function storePrivateKey(
  base64: string,
  email: string
) {
  const selected =
    email || (await getActiveAccount());

  if (!selected) return;

  const key =
    getPrivateKeyKey(selected);

  validateKey(key);

  await SecureStore.setItemAsync(
    key,
    base64
  );
}

export async function getPrivateKey(
  email?: string
) {
  const selected =
    email || (await getActiveAccount());

  if (!selected) return null;

  const key =
    getPrivateKeyKey(selected);

  validateKey(key);

  return SecureStore.getItemAsync(key);
}

export async function clearKeys(
  email?: string
) {
  const selected =
    email || (await getActiveAccount());

  if (!selected) return;

  const key =
    getPrivateKeyKey(selected);

  validateKey(key);

  await SecureStore.deleteItemAsync(key);
}