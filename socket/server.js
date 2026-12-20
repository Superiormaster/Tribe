require("dotenv").config()
const express =
  require("express");

const http =
  require("http");

const { Server } =
  require("socket.io");

const cors =
  require("cors");

const authenticate =
  require("./servers/auth");

const privateChatSocket =
  require("./sockets/privateChatSocket");

const communitySocket =
  require("./sockets/communitySocket");

const presenceSocket =
  require("./sockets/presenceSocket");

const callSocket =
  require("./sockets/callSocket");

const pushRoutes =
  require("./routes/push");

const internalCallRoutes =
  require("./routes/internalCalls");

const app =
  express();

app.use(
  express.json()
);

const CLIENT_URLS = (
  process.env.CLIENT_URLS ||
  process.env.CLIENT_URL ||
  "http://localhost:3000"
)
  .split(",")
  .map(url => url.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || CLIENT_URLS.includes(origin)) {
      return callback(null, true);
    }

    console.log("CORS BLOCKED:", origin);

    return callback(
      new Error("Origin not allowed")
    );
  },
  credentials: true,
};

app.use(cors(corsOptions));

app.use(
  "/push",
  pushRoutes
);

app.use("/internal", internalCallRoutes);

const server =
  http.createServer(app);

const io = new Server(server, {
  cors: corsOptions,

  transports: ["websocket", "polling"],

  pingInterval: 25000,
  pingTimeout: 60000,

  connectTimeout: 45000,
});

app.set("io", io);
console.log("SERVER PID", process.pid);

// ==========================================
// SOCKET AUTHENTICATION
// ==========================================

io.use(authenticate);


// ==========================================
// AUTHENTICATED CONNECTION
// ==========================================

io.on(
  "connection",
  (socket) => {

    console.log(
      `SOCKET CONNECTED: user=${socket.user.id} socket=${socket.id}`
    );


    presenceSocket(
      io,
      socket
    );


    privateChatSocket(
      io,
      socket
    );


    communitySocket(
      io,
      socket
    );


    callSocket(
      io,
      socket
    );

  }
);

const PORT =
  process.env.PORT || 5000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Socket server running on ${PORT}`);
});

/*API_URL=http://127.0.0.1:8000/api*/