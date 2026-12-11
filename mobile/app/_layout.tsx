import { StatusBar } from "expo-status-bar";

import {
  Stack,
  useRouter,
} from "expo-router";

import {
  useCallback,
  useEffect,
  useRef,
  useContext,
} from "react";

import AsyncStorage from
  "@react-native-async-storage/async-storage";
import * as SplashScreen from "expo-splash-screen";

import {
  Platform,
  View,
  AppState,
} from "react-native";

import notifee from "@notifee/react-native";

import { UserContext } from
  "@/components/UserContext";

import "../styles/global.css";

import { SafeAreaProvider } from
  "react-native-safe-area-context";

import { GestureHandlerRootView } from
  "react-native-gesture-handler";

// Providers
import { UserProvider } from
  "@/components/UserContext";

import { NetworkProvider } from
  "@/components/networkConnection/NetworkContext";

import { AppearanceProvider } from
  "@/components/AppearanceContext";

import {
  GlobalMediaPickerProvider,
} from "@/components/media/GlobalMediaPickerContext";
import GlobalIncomingCallOverlay
  from "@/components/calls/GlobalIncomingCallOverlay";
import GlobalOutgoingCallOverlay from
  "@/components/calls/GlobalOutgoingCallOverlay";

import { CurrencyProvider } from
  "@/components/CurrencyProvider";

import GlobalSocketProvider from
  "@/components/GlobalSocketProvider";

import { CallProvider } from
  "@/components/calls/CallContext";

import { NotificationProvider } from
  "@/components/NotificationContext";

// Global components
import GlobalError from
  "@/components/GlobalError";

import NetworkBannerWrapper from
  "@/components/networkConnection/NetworkBannerWrapper";

import NotificationToast from
  "@/components/NotificationToast";

import ReferralCapture from
  "@/components/ReferralCapture";

SplashScreen.preventAutoHideAsync().catch(() => {});

// =====================================================
// ANDROID INCOMING CALL ACTION HANDLER
// =====================================================

const PENDING_CALL_ACTION_KEY =
  "@tribe/pending_incoming_call_action";

function IncomingCallActionHandler() {
  const router = useRouter();

  const {
    user,
    authReady,
    loadingUser,
  } = useContext(UserContext) || {};

  const processing = useRef(false);

  const processPendingAction = useCallback(async () => {
    if (
      Platform.OS !== "android" ||
      !authReady ||
      loadingUser ||
      !user ||
      processing.current
    ) {
      return;
    }

    processing.current = true;

    try {
      const initialNotification =
        await notifee.getInitialNotification();

      if (initialNotification) {
        const data =
          initialNotification.notification.data;

        const callId = data?.callId;

        const pressAction =
          initialNotification.pressAction?.id || "default";

        if (callId) {
          const action =
            pressAction === "answer"
              ? "answer"
              : pressAction === "decline"
                ? "decline"
                : "open";

          await AsyncStorage.setItem(
            PENDING_CALL_ACTION_KEY,
            JSON.stringify({
              callId: String(callId),
              action,
              timestamp: Date.now(),
            })
          );
        }
      }

      const stored = await AsyncStorage.getItem(
        PENDING_CALL_ACTION_KEY
      );

      if (!stored) return;

      const pending = JSON.parse(stored);

      const callId = String(pending.callId || "");
      const action = pending.action;

      if (
        !callId ||
        !["open", "answer", "decline"].includes(action)
      ) {
        await AsyncStorage.removeItem(
          PENDING_CALL_ACTION_KEY
        );
        return;
      }

      const age = Date.now() - Number(pending.timestamp);

      if (
        !Number.isFinite(age) ||
        age < 0 ||
        age > 90000
      ) {
        await AsyncStorage.removeItem(
          PENDING_CALL_ACTION_KEY
        );
        return;
      }

      console.log(
        "[Android Calls] Processing startup action:",
        action,
        callId
      );

      router.replace({
        pathname: "/call/incoming",
        params: {
          callId,
          ...(action === "answer"
            ? { autoAnswer: "1" }
            : {}),
          ...(action === "decline"
            ? { autoDecline: "1" }
            : {}),
        },
      });

      await AsyncStorage.removeItem(
        PENDING_CALL_ACTION_KEY
      );

    } catch (error) {
      console.error(
        "[Android Calls] Startup action failed:",
        error
      );
    } finally {
      processing.current = false;
    }
  }, [
    router,
    user,
    authReady,
    loadingUser,
  ]);

  useEffect(() => {
    // Process an action when Tribe starts.
    processPendingAction();
  
    // Also process an action when Tribe returns
    // from the background.
    const subscription = AppState.addEventListener(
      "change",
      (state) => {
        if (state === "active") {
          processPendingAction();
        }
      }
    );
  
    return () => {
      subscription.remove();
    };
  }, [processPendingAction]);

  return null;
}

// =====================================================
// APP CONTENT
// =====================================================

function AppContent() {
  return (
    <View style={{ flex: 1 }}>

      <IncomingCallActionHandler />
      <ReferralCapture />

      <NetworkBannerWrapper />

      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
        }}
      />

      <NotificationToast />

    </View>
  );
}

// =====================================================
// PROVIDERS
// =====================================================

function AppProviders() {
  return (
    <AppearanceProvider>
      <NetworkProvider>
        <CurrencyProvider>
          <UserProvider>

            <GlobalSocketProvider>

              <CallProvider>
                <GlobalIncomingCallOverlay />
                <GlobalOutgoingCallOverlay />

                <GlobalMediaPickerProvider>

                  <NotificationProvider>

                    <AppContent />

                  </NotificationProvider>

                </GlobalMediaPickerProvider>

              </CallProvider>

            </GlobalSocketProvider>

          </UserProvider>
        </CurrencyProvider>
      </NetworkProvider>
    </AppearanceProvider>
  );
}

// =====================================================
// ROOT LAYOUT
// =====================================================

export default function RootLayout() {
  const handleLayout = useCallback(async () => {
    try {
      await SplashScreen.hideAsync();
    } catch (error) {
      console.warn(
        "[SplashScreen] Hide failed:",
        error
      );
    }
  }, []);

  return (
    <GestureHandlerRootView
      style={{ flex: 1 }}
      onLayout={handleLayout}
    >
      <SafeAreaProvider>

        <GlobalError>

          <StatusBar
            style="auto"
            translucent
          />

          <AppProviders />

        </GlobalError>

      </SafeAreaProvider>

    </GestureHandlerRootView>
  );
}