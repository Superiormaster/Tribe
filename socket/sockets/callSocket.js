const {
  USER_ROOM,
} = require("../servers/rooms");


module.exports = function callSocket(
  io,
  socket
) {

  if (!socket.user || !socket.user.id) {

    socket.disconnect(true);

    return;
  }


  const userId = String(
    socket.user.id
  );


  // Every authenticated device joins
  // its owner's private Socket.IO room.

  socket.join(
    USER_ROOM(userId)
  );


  console.log(
    `User ${userId} joined call signaling room.`
  );

};