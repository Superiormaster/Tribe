const {
  USER_ROOM,
} = require("../servers/rooms");


const {
  onlineUsers,
  addUserSocket,
  removeUserSocket,
  setSocketState,
} = require("../servers/presence");


const {
  emitCommunityOnlineCount,
} = require("../servers/communityOnline");


async function updateUserCommunityPresence(
  io,
  socket
) {

  try {

    const res = await socket.api.get(
      "chats/presence-communities/"
    );


    const communityIds =
      Array.isArray(res.data.community_ids)
        ? res.data.community_ids
        : [];


    for (const communityId of communityIds) {

      await emitCommunityOnlineCount(
        io,
        socket,
        communityId
      );

    }

  } catch (err) {

    console.error(
      "COMMUNITY PRESENCE UPDATE FAILED:",
      {
        status: err.response?.status,
        message: err.message,
      }
    );

  }

}


// ==========================================
// PRESENCE SOCKET
// ==========================================

module.exports = function presenceSocket(
  io,
  socket
) {

  const userId = Number(
    socket.user.id
  );

  const socketId = socket.id;


  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    socket.disconnect(true);
    return;
  }


  const wasOffline =
    !onlineUsers.has(userId);


  addUserSocket(
    userId,
    socketId
  );


  socket.join(
    USER_ROOM(userId)
  );


  console.log(
    `PRESENCE CONNECTED: user=${userId} socket=${socketId}`
  );


  let disconnected = false;


  // ========================================
  // DISCONNECT HANDLER
  // REGISTER BEFORE ASYNC OPERATIONS
  // ========================================

  socket.once(
    "disconnect",
    async (reason) => {

      disconnected = true;


      if (socket.heartbeatInterval) {

        clearInterval(
          socket.heartbeatInterval
        );

      }


      const isOffline = removeUserSocket(
        userId,
        socketId
      );


      console.log(
        `PRESENCE DISCONNECTED: user=${userId} reason=${reason} offline=${isOffline}`
      );


      // Another device is still connected.

      if (!isOffline) {
        return;
      }


      try {

        const friends = await socket.api.get(
          "users/presence-receivers/"
        );
        
        // Another socket may have connected while this
        // disconnect handler was waiting for Django.
        if (onlineUsers.has(userId)) {
          return;
        }
        
        const response = await socket.api.post(
          "users/presence/offline/"
        );
        
        // Check again in case a new socket connected
        // while the offline request was processing.
        if (onlineUsers.has(userId)) {
          await socket.api.post(
            "users/presence/online/"
          );
        
          return;
        }
        
        for (const friendId of friends.data) {
          io.to(USER_ROOM(friendId)).emit(
            "user_status",
            {
              userId,
              status: "offline",
              last_seen: response.data.last_seen,
            }
          );
        }
        
        await updateUserCommunityPresence(
          io,
          socket
        );
        
        console.log(`USER OFFLINE: ${userId}`);

      } catch (err) {

        console.error(
          "PRESENCE DISCONNECT ERROR:",
          {
            status: err.response?.status,
            message: err.message,
          }
        );

      }

    }
  );


  // ========================================
  // FIRST CONNECTION
  // ========================================

  async function initializePresence() {
    try {
      // Always restore Redis presence for a newly connected socket.
      await socket.api.post(
        "users/presence/online/"
      );
  
      if (disconnected) {
        return;
      }
  
      const friends = await socket.api.get(
        "users/presence-receivers/"
      );
  
      if (disconnected) {
        return;
      }
  
      for (const friendId of friends.data) {
        console.log("PRESENCE BROADCAST:", {
          from: userId,
          to: friendId,
          room: USER_ROOM(friendId),
          socketsInRoom: io.sockets.adapter.rooms
            .get(USER_ROOM(friendId))?.size || 0,
        });
      
        io.to(USER_ROOM(friendId)).emit("user_status", {
          userId,
          status: "online",
        });
      }
  
      await updateUserCommunityPresence(
        io,
        socket
      );
  
      console.log(
        `USER ONLINE: ${userId}`
      );
  
    } catch (err) {
      console.error(
        "PRESENCE INITIALIZATION FAILED:",
        {
          status: err.response?.status,
          message: err.message,
        }
      );
    }
  }


  initializePresence();


  // ========================================
  // HEARTBEAT
  // ========================================

  socket.heartbeatInterval = setInterval(
    async () => {

      if (disconnected || !socket.connected) {
        return;
      }

      try {

        await socket.api.post(
          "users/presence/heartbeat/"
        );

      } catch (err) {

        console.error(
          "PRESENCE HEARTBEAT FAILED:",
          {
            status: err.response?.status,
            message: err.message,
          }
        );

      }

    },
    15000
  );


  // ========================================
  // APP STATE
  // ========================================

  socket.on(
    "app_state",
    ({ state } = {}) => {

      if (
        state !== "foreground" &&
        state !== "background"
      ) {
        return;
      }


      setSocketState(
        userId,
        socketId,
        state
      );


      console.log(
        `APP STATE: user=${userId} socket=${socketId} state=${state}`
      );

    }
  );

};