import {
AppState,
AppStateStatus,
DeviceEventEmitter,
} from "react-native";

import {
useEffect,
useRef,
useCallback,
useState,
} from "react";

import { apiRequest } from "@/utils/api";
import { ensureConnected } from "@/utils/chat/waitForConnect";
import {
flushOutbox,
} from "@/utils/chat/outboxProcessor";
import { useNetwork } from "@/components/networkConnection/NetworkContext";
import {
  getSocket,
  reconnectSocket,
  refreshSocketAuth,
} from "@/lib/socket";
import {
rejoinAllCommunities,
} from "@/lib/communitySocket";

type UserPresence = {
  status: "online" | "offline";
  last_seen: string | null;
};

export function useGlobalSocket(
currentUser: any,
socketEnabled: boolean
) {
const socketRef = useRef<any>(null);

const [presence, setPresence] = useState<
  Map<number, UserPresence>
>(new Map());

const handlersRef = useRef<{
onConnect?: () => void;

onDelivered?: (data: any) => void;
onSeen?: (data: any) => void;
onUserStatus?: (data: any) => void;

onCommunityDelivered?: (
  data: any
) => void;

onCommunitySeen?: (
  data: any
) => void;

onSendState?: () => void;

onSocketConnected?: () => void;
onSocketDisconnected?: () => void;

onReconnectAttempt?: (
  n: number
) => void;

onReconnect?: (
  n: number
) => void;

onConnectError?: (
  err: any
) => void;

onMessageDeliveredAck?: (
  data: any
) => void;

}>({});

const {
isOnline,
finishReconnect,
} = useNetwork();

const isOnlineRef = useRef(isOnline);

isOnlineRef.current = isOnline;

const reconnectPromiseRef =
useRef<Promise<any> | null>(null);

  const ensureGlobalSocket =
  useCallback(
  async () => {
  if (
  !socketEnabled ||
  !currentUser?.id ||
  !isOnline
  ) {
  return null;
  }
  
  if (
  reconnectPromiseRef.current
  ) {
  return reconnectPromiseRef.current;
  }
  
  const promise =
  (async () => {
  try {
  let socket =
  await getSocket();
  
       if (!socket) {
       console.warn(
         "⚠️ GLOBAL: getSocket() returned null"
       );

       return null;
     }

     socketRef.current =
       socket;

     if (
       socket.connected
     ) {
       await ensureConnected(
         socket
       );

       return socket;
     }

     console.log(
       "🔌 GLOBAL: socket disconnected — reconnecting"
     );

     socket =
       await reconnectSocket();

     if (!socket) {
       console.warn(
         "⚠️ GLOBAL: reconnectSocket() returned null"
       );

       return null;
     }

     socketRef.current =
       socket;

     await ensureConnected(
       socket
     );

     console.log(
       "🟢 GLOBAL: socket ensured",
       socket.id
     );

     return socket;

   } catch (error) {
     console.error(
       "❌ GLOBAL SOCKET ENSURE FAILED",
       error
     );

     return null;

   } finally {
     reconnectPromiseRef.current =
       null;
   }
 })();
  
  reconnectPromiseRef.current =
  promise;
  
  return promise;
  },
  [
  currentUser?.id,
  socketEnabled,
  isOnline,
  ]
  );

  const reconnect = useCallback(
  async () => {
  if (
  !socketEnabled ||
  !isOnline ||
  !currentUser?.id
  ) {
  finishReconnect();
  return;
  }
  
  try {
  const socket =
  await ensureGlobalSocket();
  
  console.log(
  "Socket instance",
  socket
  );
  
  if (!socket) {
  return;
  }
  
  console.log(
  "Socket id",
  socket.id
  );
  
  console.log(
  "Connected",
  socket.connected
  );
  
  socket.emit(
  "user_online"
  );
  
  console.log(
  "Reconnect finished"
  );
  
  console.log(
  "Calling flush"
  );
  
  try {
  await flushOutbox({
  ownerId:
  currentUser.id,
  
     privateSocket:
     socket,

   communitySocket:
     socket,

   isOnline: isOnlineRef.current,
 });
  
  } catch (error) {
  console.error(
  "❌ Initial outbox flush failed",
  error
  );
  }
  
  } catch (err) {
  console.error(
  "Reconnect failed",
  err
  );
  
  } finally {
  finishReconnect();
  }
  },
  [
  isOnline,
  currentUser?.id,
  socketEnabled,
  finishReconnect,
  ensureGlobalSocket,
  ]
  );
  
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      "access-token-refreshed",
      async (data: {
        accessToken?: string;
      }) => {
        const accessToken = data?.accessToken;
  
        if (!socketEnabled || !accessToken) {
          return;
        }
  
        try {
          const socket =
            socketRef.current || await getSocket();
  
          if (!socket) {
            return;
          }
  
          // Update authentication for future reconnections.
          socket.auth = {
            ...socket.auth,
            user: {
              ...(socket.auth as any)?.user,
              token: accessToken,
            },
          };
  
          // Update the existing Node socket connection.
          if (socket.connected) {
            socket.emit("update_access_token", {
              accessToken,
            });
          }
  
          console.log(
            "🔐 GLOBAL SOCKET TOKEN SYNCHRONIZED"
          );
  
        } catch (error) {
          console.error(
            "GLOBAL SOCKET TOKEN UPDATE FAILED:",
            error
          );
        }
      }
    );
  
    return () => {
      subscription.remove();
    };
  }, [socketEnabled]);

  useEffect(() => {
    if (socketEnabled) {
      return;
    }

    const socket = socketRef.current;

    if (socket?.connected) {
      console.log(
        "🔒 GLOBAL SOCKET DISCONNECTED — AUTH NOT READY"
      );

      socket.disconnect();
    }

    socketRef.current = null;
    setPresence(new Map());
  }, [socketEnabled]);

  useEffect(() => {
  if (!socketEnabled || !currentUser?.id) {
    return;
  }

let recovering = false;

const recoverConnection =
  async () => {
    if (
      recovering ||
      !isOnline
    ) {
      return;
    }

    recovering = true;

    try {
      console.log(
        "🌐 GLOBAL NETWORK RECOVERY"
      );

      const existingSocket = await getSocket();

      const wasConnected = existingSocket.connected;
      
      const socket = await ensureGlobalSocket();
      
      if (!socket) {
        console.warn(
          "⚠️ GLOBAL NETWORK RECOVERY: socket unavailable"
        );
      
        return;
      }
      
      // If the socket never disconnected, explicitly refresh
      // its authentication and update Node.
      if (wasConnected && socket.connected) {
        await refreshSocketAuth();
      }
      
      if (socket.connected) {
        socket.emit("user_online");
      
        await flushOutbox({
          ownerId: currentUser.id,
          privateSocket: socket,
          communitySocket: socket,
          isOnline: isOnlineRef.current,
        });
      }

      console.log(
        "✅ GLOBAL NETWORK RECOVERY COMPLETE"
      );

    } catch (error) {
      console.error(
        "❌ GLOBAL NETWORK RECOVERY FAILED",
        error
      );

    } finally {
      recovering = false;
    }
  };

const networkSubscription =
  DeviceEventEmitter.addListener(
    "network-reconnected",
    recoverConnection
  );

if (isOnline) {
  void recoverConnection();
}

return () => {
  networkSubscription.remove();
};

}, [
currentUser?.id,
socketEnabled,
ensureGlobalSocket,
isOnline,
]);

  useEffect(() => {
  if (!socketEnabled || !currentUser?.id) {
    return;
  }

let mounted = true;

const startup =
  async () => {
    if (
      !isOnline ||
      !mounted
    ) {
      return;
    }

    try {
      console.log(
        "🚀 GLOBAL SOCKET STARTUP"
      );

      const socket =
        await ensureGlobalSocket();

      if (
        !mounted ||
        !socket
      ) {
        return;
      }

      if (
        socket.connected
      ) {
        console.log(
          "🚀 APP START — CHECKING OUTBOX"
        );

        await flushOutbox({
          ownerId:
            currentUser.id,

          privateSocket:
            socket,

          communitySocket:
            socket,

          isOnline: isOnlineRef.current,
        });
      }

    } catch (error) {
      console.error(
        "❌ GLOBAL STARTUP FAILED",
        error
      );
    }
  };

void startup();

return () => {
  mounted = false;
};

}, [
currentUser?.id,
socketEnabled,
ensureGlobalSocket,
isOnline,
]);

  useEffect(() => {
  if (!socketEnabled || !currentUser?.id) {
    return;
  }

let stopped = false;

const checkSocket =
  async () => {
    if (
      stopped ||
      !isOnline
    ) {
      return;
    }

    try {
      const socket =
        await getSocket();

      if (stopped) {
        return;
      }

      if (
        socket?.connected
      ) {
        return;
      }

      console.log(
        "🔌 GLOBAL HEALTH CHECK — SOCKET DISCONNECTED"
      );

      await ensureGlobalSocket();

    } catch (error) {
      console.warn(
        "⚠️ GLOBAL SOCKET HEALTH CHECK FAILED",
        error
      );
    }
  };

const interval =
  setInterval(
    checkSocket,
    5000
  );

void checkSocket();

return () => {
  stopped = true;

  clearInterval(
    interval
  );
};

}, [
currentUser?.id,
socketEnabled,
ensureGlobalSocket,
isOnline,
]);

  useEffect(() => {
  if (!socketEnabled || !currentUser?.id) {
    return;
  }

const interval =
  setInterval(
    async () => {
      if (!isOnline) {
        return;
      }

      try {
        const socket =
          await getSocket();

        if (
          !socket ||
          !socket.connected
        ) {
          return;
        }

        await flushOutbox({
          ownerId:
            currentUser.id,

          privateSocket:
            socket,

          communitySocket:
            socket,

          isOnline: isOnlineRef.current,
        });

      } catch (error) {
        console.error(
          "❌ PERIODIC OUTBOX FLUSH FAILED",
          error
        );
      }
    },
    60_000
  );

return () => {
  clearInterval(
    interval
  );
};

}, [
currentUser?.id,
socketEnabled,
isOnline,
]);

let appStateSubscription:
  ReturnType<typeof AppState.addEventListener> | null = null;

  useEffect(() => {
  if (!socketEnabled || !currentUser?.id) {
    return;
  }

let mounted = true;

const init =
  async () => {
    try {
      const socket =
        await getSocket();

      if (!mounted) {
        return;
      }

      if (!socket) {
        return;
      }

      socketRef.current =
        socket;

      const sendState =
        () => {
          if (
            !socket.connected
          ) {
            return;
          }

          const state =
            AppState.currentState;

          socket.emit(
            "app_state",
            {
              state:
                state === "active"
                  ? "foreground"
                  : "background",
            }
          );
        };

      const handleAppStateChange =
        (
          nextState: AppStateStatus
        ) => {
          if (
            !socket.connected
          ) {
            return;
          }

          socket.emit(
            "app_state",
            {
              state:
                nextState === "active"
                  ? "foreground"
                  : "background",
            }
          );
        };

      appStateSubscription =
        AppState.addEventListener(
          "change",
          handleAppStateChange
        );

      socket.on(
        "connect",
        sendState
      );

      sendState();

      const onSocketConnected =
        () => {
          DeviceEventEmitter.emit(
            "socket-connected"
          );
        };

      const onSocketDisconnected =
        () => {
          DeviceEventEmitter.emit(
            "socket-disconnected"
          );
        };

      const onReconnectAttempt =
        (
          attempt: number
        ) => {
          console.log(
            "reconnect attempt",
            attempt
          );
        };

      const onReconnect =
        (
          attempt: number
        ) => {
          console.log(
            "reconnected",
            attempt
          );
        };

      const onConnectError =
        (
          err: any
        ) => {
          console.error(
            "connect error",
            err
          );
        };

      if (
        handlersRef.current
          .onConnect
      ) {
        socket.off(
          "connect",
          handlersRef.current
            .onConnect
        );

        socket.off(
          "delivered",
          handlersRef.current
            .onDelivered
        );

        socket.off(
          "seen",
          handlersRef.current
            .onSeen
        );
      }

      if (
        handlersRef.current
          .onSendState
      ) {
        socket.off(
          "connect",
          handlersRef.current
            .onSendState
        );
      }

      const onConnect =
        async () => {
          if (!socketEnabled || !currentUser?.id) {
    return;
  }

          console.log(
            "🌍 Global socket connected"
          );

          console.log(
            "Connected",
            socket.id
          );

          socket.emit(
            "user_online"
          );

          rejoinAllCommunities(
            socket
          );

          sendState();

          socket.emit(
            "join_notifications"
          );

          try {
            await flushOutbox({
              ownerId:
                currentUser.id,

              privateSocket:
                socket,

              communitySocket:
                socket,

              isOnline: isOnlineRef.current,
            });

          } catch (err) {
            console.error(
              "Flush failed",
              err
            );
          }
        };

      const onDelivered =
        (
          data: any
        ) => {
          DeviceEventEmitter.emit(
            "message-delivered",
            data
          );
        };

      const onSeen =
        (
          data: any
        ) => {
          DeviceEventEmitter.emit(
            "message-seen",
            data
          );
        };

      const onCommunityDelivered =
        (
          data: any
        ) => {
          console.log(
            "📬 COMMUNITY DELIVERED:",
            data
          );

          DeviceEventEmitter.emit(
            "community-message-delivered",
            data
          );
        };

      const onCommunitySeen =
        (
          data: any
        ) => {
          console.log(
            "👁️ COMMUNITY SEEN:",
            data
          );

          DeviceEventEmitter.emit(
            "community-message-seen",
            data
          );
        };

      const onMessageDeliveredAck =
        (
          data: any
        ) => {
          DeviceEventEmitter.emit(
            "message-delivered-ack",
            data
          );
        };
  
      const onUserStatus = ({
        userId,
        status,
        last_seen,
      }: {
        userId: number;
        status: "online" | "offline";
        last_seen?: string | null;
      }) => {
        const id = Number(userId);
      
        if (
          !id ||
          id === Number(currentUser.id)
        ) {
          return;
        }
      
        setPresence((prev) => {
          const next = new Map(prev);
      
          next.set(id, {
            status,
            last_seen:
              last_seen ??
              next.get(id)?.last_seen ??
              null,
          });
      
          return next;
        });
      
        console.log("🌍 GLOBAL USER STATUS:", {
          userId: id,
          status,
          last_seen,
        });
      };

      handlersRef.current = {
        onSendState:
          sendState,

        onConnect,

        onDelivered,

        onSeen,

        onCommunityDelivered,

        onCommunitySeen,

        onMessageDeliveredAck,

        onSocketConnected,

        onSocketDisconnected,

        onReconnectAttempt,

        onReconnect,

        onConnectError,
        onUserStatus,
      };

      socket.on(
        "connect",
        onConnect
      );

      socket.on(
        "connect",
        onSocketConnected
      );

      socket.on(
        "disconnect",
        onSocketDisconnected
      );

      socket.io.on(
        "reconnect_attempt",
        onReconnectAttempt
      );

      socket.io.on(
        "reconnect",
        onReconnect
      );

      socket.on(
        "connect_error",
        onConnectError
      );

      socket.on(
        "delivered",
        onDelivered
      );

      socket.on(
        "community_delivered",
        onCommunityDelivered
      );

      socket.on(
        "seen",
        onSeen
      );

      socket.on(
        "community_seen",
        onCommunitySeen
      );

      socket.on(
        "message_delivered_ack",
        onMessageDeliveredAck
      );
  
      socket.on(
        "user_status",
        onUserStatus
      );

      if (
        !socket.connected
      ) {
        socket.connect();
      }

    } catch (err) {
      console.error(
        "Global socket init failed:",
        err
      );
    }
  };

void init();

return () => {
  mounted = false;

  // Remove the AppState listener
  appStateSubscription?.remove();
  appStateSubscription = null;

  const socket =
    socketRef.current;

  const h =
    handlersRef.current;

  socket?.off(
    "connect",
    h.onConnect
  );

  socket?.off(
    "connect",
    h.onSocketConnected
  );

  socket?.off(
    "disconnect",
    h.onSocketDisconnected
  );

  socket?.off(
    "connect",
    h.onSendState
  );

  socket?.off(
    "delivered",
    h.onDelivered
  );

  socket?.off(
    "community_delivered",
    h.onCommunityDelivered
  );

  socket?.off(
    "message_delivered_ack",
    h.onMessageDeliveredAck
  );

  socket?.off(
    "seen",
    h.onSeen
  );

  socket?.off(
    "community_seen",
    h.onCommunitySeen
  );
  
  socket?.off(
    "user_status",
    h.onUserStatus
  );

  socket?.off(
    "connect_error",
    h.onConnectError
  );

  socket?.io?.off(
    "reconnect_attempt",
    h.onReconnectAttempt
  );

  socket?.io?.off(
    "reconnect",
    h.onReconnect
  );

  handlersRef.current =
    {};
};

}, [
currentUser?.id,
socketEnabled,
]);

return {
  socketRef,
  presence,
};
}