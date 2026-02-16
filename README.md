# Chat-CLI 💬

A real-time multi-user chat application that runs entirely inside the terminal.

**Chat-CLI** lets anyone create a chat room and share a short room code.
Other users can join the room from anywhere in the world and communicate instantly — directly from their command line.

This project is powered by a persistent WebSocket server and a custom interactive CLI interface built with Node.js.

---

## Demo (What it does)

```
$ chat-cli

Welcome to Chat CLI

1) Create Room
2) Join Room

Choose option (1 or 2): 1

Room created: 7GKF2A

> hello everyone
Rahul: hi!
Ankit: joined the room
```

Users connect in real-time — no browser, no GUI, no polling.

---

## Features

- Real-time messaging using WebSockets
- Room based chat (share a simple code to join)
- Persistent server (hosted on cloud)
- Multi-user communication
- Colored terminal interface
- System join/leave notifications
- List active users
- Built-in commands
- Cross-platform CLI (Windows / Linux / macOS)

---

## Commands

Inside a room:

```
/help      → Show commands
/users     → List users in current room
/clear     → Clear chat screen
/exit      → Leave the room
```

---

## Architecture

The project is split into two components:

### 1. WebSocket Server

- Node.js + Express
- Persistent connections
- Room manager
- Message broadcasting
- Auto room cleanup

### 2. CLI Client

- Interactive terminal UI
- Real-time message rendering
- Command handling
- Local configuration storage

Communication is done using a custom JSON messaging protocol over WebSockets.

---

## Tech Stack

**Backend**

- Node.js
- Express
- ws (WebSocket server)

**CLI**

- Node.js
- Inquirer
- Chalk
- Readline
- Ora

---

## Installation

You can run without installing globally:

```
npx chat-cli
```

Or install globally:

```
npm install -g chat-cli
```

---

## First Time Setup

Configure the server once:

```
chat-cli setup
```

Enter the server URL:

```
wss://your-server-url.onrender.com
```

This will be saved locally and reused automatically.

---

## Running the Server Locally

```
cd server
npm install
npm start
```

Server will start on:

```
ws://localhost:3000
```

---

## Project Structure

```
chat-cli/
│
├── server/   → WebSocket backend
└── cli/      → Terminal client
```

---

## How it Works

1. A user creates a room
2. Server generates a unique room code
3. Other users join using the code
4. Messages are broadcast to all connected clients instantly

No HTTP polling is used — communication happens through a persistent WebSocket connection.

---

## Future Improvements

- Private messaging (/dm username)
- Message timestamps
- Username colors
- Chat history
- Redis-backed rooms
- Public lobby rooms

---

## Why This Project

This project demonstrates:

- Real-time networking
- WebSocket communication
- Terminal UI rendering
- Client-server architecture
- Distributed communication systems

It is essentially a minimal implementation of a chat infrastructure similar to IRC/Discord, but fully inside the terminal.

---

## License

MIT License
