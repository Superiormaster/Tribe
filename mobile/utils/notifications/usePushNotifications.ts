import {
  getMessaging,
  requestPermission,
  onTokenRefresh,
  AuthorizationStatus,
} from "@react-native-firebase/messaging";

import {
  useCallback,
  useEffect,
  useRef,
} from "react";

import {
  Platform,
  PermissionsAndroid,
} from "react-native";

import { useNetwork } from
  "@/components/networkConnection/NetworkContext";

import {
  registerPushToken,
  onFCMTokenRefresh,
} from "@/utils/notifications/pushRegistration";

export function usePushNotifications(
  userId?: number | string | null
) {
  const { isOnline } = useNetwork();

  const registering = useRef(false);
  const permissionGranted = useRef(false);
  const registeredUserId = useRef<string | null>(null);

  /**
   * Request notification permission.
   */
  const requestNotificationPermission =
    useCallback(async (): Promise<boolean> => {
      try {
        if (Platform.OS === "ios") {
          const messagingInstance = getMessaging();

          const status = await requestPermission(
            messagingInstance
          );

          const authorized =
            status === AuthorizationStatus.AUTHORIZED ||
            status === AuthorizationStatus.PROVISIONAL;

          permissionGranted.current = authorized;

          return authorized;
        }

        if (
          Platform.OS === "android" &&
          Number(Platform.Version) >= 33
        ) {
          const result =
            await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
            );

          const granted =
            result === PermissionsAndroid.RESULTS.GRANTED;

          permissionGranted.current = granted;

          return granted;
        }

        permissionGranted.current = true;

        return true;
      } catch (error) {
        console.warn(
          "[Push] Permission request failed:",
          error
        );

        return false;
      }
    }, []);

  /**
   * Register the current FCM token with Django.
   */
  const register = useCallback(
    async (requestPermission = false) => {
      if (!userId || !isOnline) {
        return;
      }

      if (registering.current) {
        return;
      }

      registering.current = true;

      try {
        if (
          requestPermission ||
          !permissionGranted.current
        ) {
          const granted =
            await requestNotificationPermission();

          if (!granted) {
            console.warn(
              "[Push] Notification permission not granted"
            );

            return;
          }
        }

        await registerPushToken();

        console.log(
          "[Push] Registration synchronized"
        );
      } catch (error) {
        console.warn(
          "[Push] Registration failed:",
          error
        );
      } finally {
        registering.current = false;
      }
    },
    [
      userId,
      isOnline,
      requestNotificationPermission,
    ]
  );

  /**
   * Initial registration and network recovery.
   */
  useEffect(() => {
    if (!userId) {
      registeredUserId.current = null;
      return;
    }

    if (!isOnline) {
      return;
    }

    const currentUserId = String(userId);

    const userChanged =
      registeredUserId.current !== currentUserId;

    if (userChanged) {
      registeredUserId.current = currentUserId;
    }

    register(
      userChanged && !permissionGranted.current
    );
  }, [
    userId,
    isOnline,
    register,
  ]);

  /**
   * Synchronize refreshed FCM tokens with Django.
   */
  useEffect(() => {
    if (!userId || Platform.OS === "web") {
      return;
    }

    const unsubscribe = onFCMTokenRefresh(
      async (token) => {
        if (!token) return;

        if (!isOnline) {
          console.log(
            "[Push] Token refreshed while offline."
          );

          return;
        }

        try {
          await registerPushToken(token);

          console.log(
            "[Push] Refreshed token synchronized"
          );
        } catch (error) {
          console.warn(
            "[Push] Token refresh synchronization failed:",
            error
          );
        }
      }
    );

    return unsubscribe;
  }, [
    userId,
    isOnline,
  ]);

  return {
    registerPush: register,
    requestNotificationPermission,
  };
}