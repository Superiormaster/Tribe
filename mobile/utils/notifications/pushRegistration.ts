import {
  getMessaging,
  getToken,
  registerDeviceForRemoteMessages,
  onTokenRefresh,
} from "@react-native-firebase/messaging";

import { Platform } from "react-native";

import { apiRequest } from "@/utils/api";

let tokenPromise: Promise<string | null> | null = null;

/**
 * Get the native Firebase Cloud Messaging token.
 */
export async function getFCMToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return null;
  }

  try {
    if (tokenPromise) {
      return await tokenPromise;
    }

    tokenPromise = (async () => {
      const messagingInstance = getMessaging();

      await registerDeviceForRemoteMessages(
        messagingInstance
      );

      const token = await getToken(
        messagingInstance
      );

      return token || null;
    })();

    return await tokenPromise;
  } catch (error) {
    console.error(
      "[Push] Failed to get FCM token:",
      error
    );

    return null;
  } finally {
    tokenPromise = null;
  }
}

/**
 * Send an FCM token to Django.
 */
export async function registerPushToken(
  suppliedToken?: string
): Promise<string | null> {
  try {
    const token =
      suppliedToken || await getFCMToken();

    if (!token) {
      console.warn(
        "[Push] No FCM token available"
      );

      return null;
    }

    await apiRequest(
      "api/users/fcm-token/",
      {
        method: "POST",
        data: {
          token,
          platform: Platform.OS,
          browser: "",
        },
      }
    );

    return token;
  } catch (error) {
    console.error(
      "[Push] Django token registration failed:",
      error
    );

    throw error;
  }
}

/**
 * Listen for Firebase token refreshes.
 */
export function onFCMTokenRefresh(
  callback: (token: string) => void
) {
  if (Platform.OS === "web") {
    return () => {};
  }

  const messagingInstance = getMessaging();

  return onTokenRefresh(
    messagingInstance,
    callback
  );
}