import { io, Socket } from "socket.io-client";
import { apiRequest } from "@/utils/api";

let socketInstance: Socket | null = null;

let socketInitPromise: Promise<Socket> | null = null;
let authPromise: Promise<any> | null = null;

async function getSocketAuth() {
  console.log(
    "[SOCKET AUTH] Starting request"
  );
  
  if (authPromise) {
    return authPromise;
  }

  authPromise = apiRequest(
    "api/users/socket-auth/",
    {
      method: "POST",
    }
  );

  try {
    return await authPromise;
  } finally {
    authPromise = null;
  }
}

export async function getSocket(): Promise<Socket> {
  if (socketInstance) {
    return socketInstance;
  }

  if (socketInitPromise) {
    return socketInitPromise;
  }

  socketInitPromise = (async () => {
    try {
      const socketUrl =
        process.env.EXPO_PUBLIC_SOCKET_URL;

      if (!socketUrl) {
        throw new Error(
          "EXPO_PUBLIC_SOCKET_URL is not configured"
        );
      }

      console.log(
        "[SOCKET] Requesting authentication"
      );

      const auth = await getSocketAuth();

      if (
        !auth?.user_id ||
        !auth?.token
      ) {
        throw new Error(
          "Invalid socket authentication response"
        );
      }

      console.log(
        "[SOCKET] Authentication received"
      );

      const socket = io(socketUrl, {
        autoConnect: false,

        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 30000,
        randomizationFactor: 0.5,

        timeout: 20000,

        auth: {
          user: {
            user_id: auth.user_id,
            username: auth.username,
            avatar: auth.avatar,
            token: auth.token,
          },
        },
      });

      socket.on("connect", () => {
        console.log(
          "[SOCKET] CONNECTED:",
          socket.id
        );
      });

      socket.on("disconnect", (reason) => {
        console.log(
          "[SOCKET] DISCONNECTED:",
          reason
        );
      });

      socket.on("connect_error", (error) => {
        console.error(
          "[SOCKET] CONNECTION ERROR:",
          error.message
        );
      });

      socket.io.on(
        "reconnect_attempt",
        (attempt) => {
          console.log(
            "[SOCKET] RECONNECT ATTEMPT:",
            attempt
          );
        }
      );

      socketInstance = socket;

      return socket;

    } finally {
      socketInitPromise = null;
    }
  })();

  return socketInitPromise;
}

export async function refreshSocketAuth() {
  const socket = await getSocket();

  const auth = await getSocketAuth();

  if (
    !auth?.user_id ||
    !auth?.token
  ) {
    throw new Error(
      "Invalid refreshed socket authentication."
    );
  }

  // Update authentication for the next connection.
  socket.auth = {
    user: {
      user_id: auth.user_id,
      username: auth.username,
      avatar: auth.avatar,
      token: auth.token,
    },
  };

  // If the existing socket is connected,
  // update its authenticated API client on Node.
  if (socket.connected) {
    socket.emit("update_access_token", {
      accessToken: auth.token,
    });
  }

  console.log(
    "🔐 SOCKET AUTH REFRESHED"
  );

  return socket;
}

let connectPromise: Promise<Socket> | null = null;

export async function reconnectSocket(): Promise<Socket> {
  const socket = await getSocket();

  if (socket.connected) {
    return socket;
  }

  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = (async () => {
    try {
      await refreshSocketAuth();

      if (socket.connected) {
        return socket;
      }

      return await new Promise<Socket>(
        (resolve, reject) => {
          const timeout = setTimeout(() => {
            cleanup();

            reject(
              new Error(
                "Socket connection timed out"
              )
            );
          }, 25000);

          const cleanup = () => {
            clearTimeout(timeout);

            socket.off("connect", onConnect);
            socket.off("connect_error", onError);
          };

          const onConnect = () => {
            cleanup();
            resolve(socket);
          };

          const onError = (error: Error) => {
            cleanup();
            reject(error);
          };

          socket.once("connect", onConnect);
          socket.once("connect_error", onError);

          if (!socket.connected) {
            socket.connect();
          }
        }
      );

    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}