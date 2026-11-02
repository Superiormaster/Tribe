import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  ReactNode,
  useMemo,
  useCallback,
} from "react";

import NetInfo from "@react-native-community/netinfo";
import { DeviceEventEmitter } from "react-native";

import { apiRequest } from "@/utils/api";

export type NetworkStatus =
  | "offline"
  | "poor"
  | "slow"
  | "good";

export type ConnectionType =
  | "wifi"
  | "cellular"
  | "unknown";

interface NetworkContextType {
  isOnline: boolean;
  serverReachable: boolean;
  socketConnected: boolean;
  canCommunicate: boolean;
  reconnecting: boolean;

  latency: number | null;

  networkStatus: NetworkStatus;
  connectionType: ConnectionType;

  startReconnect: () => void;
  finishReconnect: () => void;

  reportNetworkError: (
    message?: string
  ) => void;
}

const NetworkContext =
  createContext<NetworkContextType>({
    isOnline: false,
    serverReachable: false,
    socketConnected: false,
    canCommunicate: false,
    reconnecting: false,

    latency: null,

    networkStatus: "offline",
    connectionType: "unknown",

    startReconnect: () => {},
    finishReconnect: () => {},

    reportNetworkError: () => {},
  });

export function NetworkProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [mounted, setMounted] =
    useState(false);

  const [isOnline, setIsOnline] =
    useState(false);

  const [serverReachable, setServerReachable] =
    useState(false);

  const [socketConnected, setSocketConnected] =
    useState(false);

  const [reconnecting, setReconnecting] =
    useState(false);

  const [latency, setLatency] =
    useState<number | null>(null);

  const [networkStatus, setNetworkStatus] =
    useState<NetworkStatus>("offline");

  const [connectionType, setConnectionType] =
    useState<ConnectionType>("unknown");

  const checkGenerationRef =
    useRef(0);

  const reconnectingRef =
    useRef(false);

  const hadNetworkFailureRef =
    useRef(false);

  const initializedRef =
    useRef(false);

  const startReconnect =
    useCallback(() => {
      if (reconnectingRef.current) {
        return;
      }

      reconnectingRef.current = true;
      setReconnecting(true);
    }, []);

  const finishReconnect =
    useCallback(() => {
      reconnectingRef.current = false;
      setReconnecting(false);
    }, []);

  const reportNetworkError =
    useCallback(
      (message = "Network unavailable") => {
        if (!initializedRef.current) {
          return;
        }

        hadNetworkFailureRef.current = true;

        DeviceEventEmitter.emit(
          "network-error",
          {
            message,
          }
        );
      },
      []
    );

  const updateConnection =
    useCallback(
      (state?: any) => {
        const connection =
          state ??
          NetInfo.fetch();

        if (
          connection instanceof Promise
        ) {
          connection.then(
            (resolved) =>
              updateConnection(resolved)
          );

          return;
        }

        const online =
          connection.isConnected === true &&
          connection.isInternetReachable !==
            false;

        setIsOnline(online);

        if (!online) {
          setNetworkStatus("offline");
          setConnectionType("unknown");
          return;
        }

        const type =
          connection.type === "wifi"
            ? "wifi"
            : connection.type === "cellular"
            ? "cellular"
            : "unknown";

        setConnectionType(type);

        /*
         * NetInfo does not expose the browser's
         * effectiveType/downlink properties.
         *
         * Use connection details where available
         * and otherwise classify the connection as good.
         */
        const details =
          connection.details;

        const cellularGeneration =
          details?.cellularGeneration;

        const isSlowCellular =
          type === "cellular" &&
          (
            cellularGeneration === "2g" ||
            cellularGeneration === "3g"
          );

        if (isSlowCellular) {
          setNetworkStatus("slow");
        } else if (
          networkStatus !== "poor"
        ) {
          setNetworkStatus("good");
        }
      },
      [networkStatus]
    );

  const checkServer =
    useCallback(async () => {
      const state =
        await NetInfo.fetch();

      const online =
        state.isConnected === true &&
        state.isInternetReachable !== false;

      if (!online) {
        checkGenerationRef.current++;

        setIsOnline(false);
        setServerReachable(false);
        setNetworkStatus("offline");

        if (initializedRef.current) {
          hadNetworkFailureRef.current =
            true;
        }

        return false;
      }

      const generation =
        ++checkGenerationRef.current;

      const start =
        Date.now();

      try {
        const response =
          await apiRequest(
            "api/users/ping/"
          );

        if (
          generation !==
          checkGenerationRef.current
        ) {
          return false;
        }

        const currentState =
          await NetInfo.fetch();

        const stillOnline =
          currentState.isConnected === true &&
          currentState.isInternetReachable !==
            false;

        if (!stillOnline) {
          setIsOnline(false);
          setServerReachable(false);
          setNetworkStatus("offline");

          if (initializedRef.current) {
            hadNetworkFailureRef.current =
              true;
          }

          return false;
        }

        const elapsed =
          Date.now() - start;

        const rounded =
          Math.round(elapsed / 100) * 100;

        const status: NetworkStatus =
          elapsed < 300
            ? "good"
            : elapsed < 1000
            ? "slow"
            : "poor";

        const ok =
          response?.status === "ok";

        setIsOnline(true);
        setLatency(rounded);
        setNetworkStatus(status);
        setServerReachable(ok);

        if (!initializedRef.current) {
          initializedRef.current = true;

          if (ok) {
            finishReconnect();
          }

          return ok;
        }

        if (
          ok &&
          hadNetworkFailureRef.current
        ) {
          hadNetworkFailureRef.current =
            false;

          startReconnect();

          DeviceEventEmitter.emit(
            "network:available"
          );

          DeviceEventEmitter.emit(
            "network-reconnected"
          );

          finishReconnect();
        }

        if (!ok) {
          hadNetworkFailureRef.current =
            true;

          finishReconnect();

          return false;
        }

        return true;
      } catch (error) {
        if (
          generation !==
          checkGenerationRef.current
        ) {
          return false;
        }

        setServerReachable(false);

        const currentState =
          await NetInfo.fetch();

        const stillOnline =
          currentState.isConnected === true &&
          currentState.isInternetReachable !==
            false;

        if (!stillOnline) {
          setIsOnline(false);
          setNetworkStatus("offline");
        } else {
          setIsOnline(true);
          setNetworkStatus("poor");
        }

        if (initializedRef.current) {
          hadNetworkFailureRef.current =
            true;
        }

        finishReconnect();

        return false;
      }
    }, [
      finishReconnect,
      startReconnect,
    ]);

  const handleOffline =
    useCallback(() => {
      checkGenerationRef.current++;

      if (initializedRef.current) {
        hadNetworkFailureRef.current =
          true;
      }

      setIsOnline(false);
      setServerReachable(false);
      setReconnecting(false);

      reconnectingRef.current =
        false;

      setNetworkStatus("offline");
      setConnectionType("unknown");

      DeviceEventEmitter.emit(
        "network-offline"
      );
    }, []);

  const handleOnline =
    useCallback(async () => {
      updateConnection();

      setIsOnline(true);
      setServerReachable(false);

      await checkServer();
    }, [
      updateConnection,
      checkServer,
    ]);

  useEffect(() => {
    setMounted(true);

    let cancelled = false;

    const initialize =
      async () => {
        const state =
          await NetInfo.fetch();

        if (cancelled) {
          return;
        }

        updateConnection(state);

        const online =
          state.isConnected === true &&
          state.isInternetReachable !== false;

        if (online) {
          await checkServer();
        } else {
          setIsOnline(false);
          setServerReachable(false);
          setNetworkStatus("offline");

          initializedRef.current =
            true;
        }
      };

    initialize();

    const unsubscribe =
      NetInfo.addEventListener(
        (state) => {
          const online =
            state.isConnected === true &&
            state.isInternetReachable !==
              false;

          updateConnection(state);

          if (!online) {
            handleOffline();
            return;
          }

          handleOnline();
        }
      );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [
    updateConnection,
    checkServer,
    handleOnline,
    handleOffline,
  ]);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    const interval =
      setInterval(() => {
        NetInfo.fetch().then(
          (state) => {
            const online =
              state.isConnected === true &&
              state.isInternetReachable !==
                false;

            if (online) {
              checkServer();
            }
          }
        );
      }, 60000);

    return () => {
      clearInterval(interval);
    };
  }, [
    mounted,
    checkServer,
  ]);

  useEffect(() => {
    const connectedSubscription =
      DeviceEventEmitter.addListener(
        "socket-connected",
        () => {
          setSocketConnected(true);
        }
      );

    const disconnectedSubscription =
      DeviceEventEmitter.addListener(
        "socket-disconnected",
        () => {
          setSocketConnected(false);
        }
      );

    return () => {
      connectedSubscription.remove();
      disconnectedSubscription.remove();
    };
  }, []);

  const canCommunicate =
    mounted &&
    isOnline &&
    serverReachable;

  const value =
    useMemo(
      () => ({
        isOnline,
        serverReachable,
        socketConnected,
        canCommunicate,
        reconnecting,
        latency,
        networkStatus,
        connectionType,
        startReconnect,
        finishReconnect,
        reportNetworkError,
      }),
      [
        isOnline,
        serverReachable,
        socketConnected,
        canCommunicate,
        reconnecting,
        latency,
        networkStatus,
        connectionType,
        startReconnect,
        finishReconnect,
        reportNetworkError,
      ]
    );

  return (
    <NetworkContext.Provider
      value={value}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  return useContext(
    NetworkContext
  );
}