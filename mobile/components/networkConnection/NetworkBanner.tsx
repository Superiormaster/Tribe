import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  DeviceEventEmitter,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  WifiOff,
  RotateCw,
  Signal,
} from "lucide-react-native";

import { useNetwork } from "./NetworkContext";

export default function NetworkBanner() {
  const {
    isOnline,
    serverReachable,
    reconnecting,
    networkStatus,
  } = useNetwork();

  const [visible, setVisible] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const hasInitialized =
    useRef(false);

  const hadFailure =
    useRef(false);

  const slowShown =
    useRef(false);

  useEffect(() => {
    if (!hasInitialized.current) {
      if (
        isOnline &&
        serverReachable
      ) {
        hasInitialized.current = true;
      }

      return;
    }

    if (
      !isOnline ||
      !serverReachable
    ) {
      hadFailure.current = true;

      setMessage(
        !isOnline
          ? "You're offline"
          : "Network unavailable"
      );

      setVisible(true);

      return;
    }

    /*
     * Slow/poor network warning.
     *
     * Only show it once while the connection
     * remains slow so the banner doesn't keep
     * resetting on every render.
     */
    const slow =
      networkStatus === "slow" ||
      networkStatus === "poor";

    if (slow) {
      if (!slowShown.current) {
        slowShown.current = true;

        setMessage(
          networkStatus === "poor"
            ? "Network is very slow"
            : "Slow network"
        );

        setVisible(true);
      }

      return;
    }

    /*
     * Network has recovered from slow/poor
     * without necessarily going offline.
     */
    if (!slow) {
      slowShown.current = false;
    }

    if (
      isOnline &&
      serverReachable &&
      hadFailure.current
    ) {
      hadFailure.current = false;

      setMessage("Back online");
      setVisible(true);

      const timer =
        setTimeout(() => {
          setVisible(false);
        }, 2500);

      return () => {
        clearTimeout(timer);
      };
    }
  }, [
    isOnline,
    serverReachable,
    networkStatus,
  ]);

  useEffect(() => {
    const subscription =
      DeviceEventEmitter.addListener(
        "network-error",
        (event?: {
          message?: string;
        }) => {
          hadFailure.current = true;

          setMessage(
            event?.message ||
              "Network unavailable"
          );

          setVisible(true);
        }
      );

    return () => {
      subscription.remove();
    };
  }, []);

  /*
   * Also react immediately to an explicit
   * network-offline event.
   */
  useEffect(() => {
    const subscription =
      DeviceEventEmitter.addListener(
        "network-offline",
        () => {
          hadFailure.current = true;
          slowShown.current = false;

          setMessage("You're offline");
          setVisible(true);
        }
      );

    return () => {
      subscription.remove();
    };
  }, []);

  /*
   * Hide the slow-network banner after the
   * connection becomes good again.
   */
  useEffect(() => {
    if (
      networkStatus === "good" &&
      isOnline &&
      serverReachable &&
      !hadFailure.current
    ) {
      slowShown.current = false;
    }
  }, [
    networkStatus,
    isOnline,
    serverReachable,
  ]);

  const slow =
    networkStatus === "slow" ||
    networkStatus === "poor";

  const reconnectingNow =
    reconnecting;

  const Icon =
    reconnectingNow
      ? RotateCw
      : slow
      ? Signal
      : WifiOff;

  if (!visible) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      className="absolute bottom-32 left-0 right-0 z-[99999] items-center"
    >
      <View className="flex-row items-center gap-2 rounded-full border border-white/10 bg-black/65 px-3 py-2 shadow-xl">
        <Icon
          size={15}
          color="#ffffff"
        />

        <Text className="text-xs font-semibold text-white">
          {message}
        </Text>
      </View>
    </View>
  );
}