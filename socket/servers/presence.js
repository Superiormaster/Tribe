const onlineUsers = new Map();


/*
 * Each user has:
 *
 * {
 *   sockets: Map(socketId, state)
 * }
 */


// ==========================================
// ADD SOCKET
// ==========================================

function addUserSocket(userId, socketId) {

  const id = Number(userId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return;
  }

  if (!onlineUsers.has(id)) {

    onlineUsers.set(id, {
      sockets: new Map(),
    });

  }

  onlineUsers.get(id).sockets.set(
    String(socketId),
    "foreground"
  );
}


// ==========================================
// REMOVE SOCKET
// ==========================================

function removeUserSocket(userId, socketId) {

  const id = Number(userId);

  const user = onlineUsers.get(id);

  if (!user) {
    return true;
  }

  user.sockets.delete(
    String(socketId)
  );

  if (user.sockets.size === 0) {

    onlineUsers.delete(id);

    return true;
  }

  return false;
}


// ==========================================
// UPDATE INDIVIDUAL SOCKET STATE
// ==========================================

function setSocketState(
  userId,
  socketId,
  state
) {

  const id = Number(userId);

  if (
    state !== "foreground" &&
    state !== "background"
  ) {
    return;
  }

  const user = onlineUsers.get(id);

  if (!user) {
    return;
  }

  const socketKey = String(socketId);

  if (!user.sockets.has(socketKey)) {
    return;
  }

  user.sockets.set(
    socketKey,
    state
  );
}


// ==========================================
// BACKWARD-COMPATIBLE USER STATE
// ==========================================

function setUserState(userId, state) {

  const id = Number(userId);

  if (
    state !== "foreground" &&
    state !== "background"
  ) {
    return;
  }

  const user = onlineUsers.get(id);

  if (!user) {
    return;
  }

  for (const socketId of user.sockets.keys()) {

    user.sockets.set(
      socketId,
      state
    );

  }
}


// ==========================================
// GET USER STATE
// ==========================================

function getUserState(userId) {

  const id = Number(userId);

  const user = onlineUsers.get(id);

  if (!user || user.sockets.size === 0) {
    return "offline";
  }

  for (const state of user.sockets.values()) {

    if (state === "foreground") {
      return "foreground";
    }

  }

  return "background";
}


// ==========================================
// ONLINE CHECK
// ==========================================

function isUserOnline(userId) {

  const id = Number(userId);

  const user = onlineUsers.get(id);

  return Boolean(
    user &&
    user.sockets.size > 0
  );
}


// ==========================================
// GET USER SOCKETS
// ==========================================

function getUserSockets(userId) {

  const id = Number(userId);

  const user = onlineUsers.get(id);

  if (!user) {
    return new Set();
  }

  return new Set(
    user.sockets.keys()
  );
}


module.exports = {
  onlineUsers,
  addUserSocket,
  removeUserSocket,
  isUserOnline,
  getUserSockets,
  setUserState,
  setSocketState,
  getUserState,
};