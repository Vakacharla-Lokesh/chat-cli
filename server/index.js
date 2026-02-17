import express from "express";
import http from "http";
import { WebSocketServer } from "ws";
import cors from "cors";
import dotenv from "dotenv";
import { randomUUID } from "crypto";

dotenv.config();

const PORT = process.env.PORT || 3000;

/* -------------------- EXPRESS APP (Render needs this) -------------------- */

const app = express();
app.use(cors());

app.get("/", (req, res) => {
  res.send("Chat CLI WebSocket Server is running");
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    rooms: rooms.size,
    timestamp: Date.now(),
  });
});

const server = http.createServer(app);
server.keepAliveTimeout = 120000;
server.headersTimeout = 120000;

/* -------------------- WEBSOCKET SERVER -------------------- */

const wss = new WebSocketServer({ server });

/*
ROOM STRUCTURE

rooms = Map {
   roomCode : {
      users: Map<socket, username>
   }
}
*/

const rooms = new Map();

/* -------------------- HELPERS -------------------- */

function generateRoomCode() {
  return randomUUID().slice(0, 6).toUpperCase();
}

function broadcast(roomCode, data, exceptSocket = null) {
  const room = rooms.get(roomCode);
  if (!room) return;

  const message = JSON.stringify(data);

  for (const [client] of room.users) {
    if (client.readyState === 1 && client !== exceptSocket) {
      client.send(message);
    }
  }
}

function removeUser(socket) {
  for (const [roomCode, room] of rooms) {
    if (room.users.has(socket)) {
      const username = room.users.get(socket);

      room.users.delete(socket);

      broadcast(roomCode, {
        type: "system",
        message: `${username} left the room`,
      });

      console.log(`${username} disconnected from ${roomCode}`);

      // delete room if empty
      if (room.users.size === 0) {
        rooms.delete(roomCode);
        console.log(`Room ${roomCode} deleted (empty)`);
      }
      break;
    }
  }
}

/* -------------------- CONNECTION HANDLER -------------------- */

wss.on("connection", (socket) => {
  console.log("New client connected");

  socket.on("message", (raw) => {
    let data;

    try {
      data = JSON.parse(raw.toString());
    } catch {
      socket.send(
        JSON.stringify({
          type: "error",
          message: "Invalid message format",
        }),
      );
      return;
    }

    /* ---------- CREATE ROOM ---------- */
    if (data.type === "create_room") {
      const roomCode = generateRoomCode();

      rooms.set(roomCode, {
        users: new Map(),
      });

      socket.send(
        JSON.stringify({
          type: "room_created",
          room: roomCode,
        }),
      );

      console.log(`Room created: ${roomCode}`);
    } else if (data.type === "join_room") {
      /* ---------- JOIN ROOM ---------- */
      const { room, username } = data;

      if (!rooms.has(room)) {
        socket.send(
          JSON.stringify({
            type: "error",
            message: "Room does not exist",
          }),
        );
        return;
      }

      const roomData = rooms.get(room);
      roomData.users.set(socket, username);

      socket.roomCode = room;
      socket.username = username;

      socket.send(
        JSON.stringify({
          type: "joined",
          room,
        }),
      );

      broadcast(
        room,
        {
          type: "system",
          message: `${username} joined the room`,
        },
        socket,
      );

      console.log(`${username} joined ${room}`);
    } else if (data.type === "message") {
      /* ---------- CHAT MESSAGE ---------- */
      const { room, text, username } = data;

      if (!rooms.has(room)) return;

      broadcast(room, {
        type: "message",
        username,
        text,
        time: Date.now(),
      });
    } /* ---------- LIST USERS ---------- */ else if (
      data.type === "list_users"
    ) {
      const { room } = data;

      if (!rooms.has(room)) return;

      const roomData = rooms.get(room);
      const userList = [];

      for (const [, name] of roomData.users) {
        userList.push(name);
      }

      socket.send(
        JSON.stringify({
          type: "user_list",
          users: userList,
        }),
      );
    }
  });

  socket.on("close", () => {
    removeUser(socket);
  });
});

/* -------------------- START SERVER -------------------- */

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
