#!/usr/bin/env node

import WebSocket from "ws";
import inquirer from "inquirer";
import chalk from "chalk";
import ora from "ora";
import readline from "readline";
import cliWidth from "cli-width";
import fs from "fs";
import os from "os";
import path from "path";

/* -------- CONFIG -------- */

const CONFIG_PATH = path.join(os.homedir(), ".chatclirc");

function getServerURL() {
  // 1. user config
  if (fs.existsSync(CONFIG_PATH)) {
    const data = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
    if (data.server) return data.server;
  }

  // 2. fallback (local dev)
  return "ws://localhost:3000";
}

const SERVER_URL = getServerURL();

async function setupServer() {
  const answer = await inquirer.prompt([
    {
      type: "input",
      name: "url",
      message: "Enter chat server URL (example: wss://myserver.onrender.com):",
    },
  ]);

  fs.writeFileSync(
    CONFIG_PATH,
    JSON.stringify({ server: answer.url }, null, 2),
  );

  console.log(chalk.green("Server saved successfully!"));
  process.exit(0);
}

if (!SERVER_URL) {
  console.log("SERVER_URL missing in .env");
  process.exit(1);
}

let socket;
let currentRoom = null;
let username = null;
let messages = [];
let users = [];

/* ---------------- CONNECT ---------------- */

async function connect() {
  const spinner = ora("Connecting to chat server...").start();

  socket = new WebSocket(SERVER_URL);

  return new Promise((resolve, reject) => {
    socket.on("open", () => {
      spinner.succeed("Connected to server");
      resolve();
    });

    socket.on("error", () => {
      spinner.fail("Cannot connect to server");
      process.exit(1);
    });
  });
}

/* ---------------- MAIN MENU ---------------- */

async function mainMenu() {
  console.log("\nWelcome to Chat CLI\n");
  console.log("1) Create Room");
  console.log("2) Join Room\n");

  const answer = await inquirer.prompt([
    {
      type: "input",
      name: "action",
      message: "Choose option (1 or 2):",
      validate: (input) => {
        if (input === "1" || input === "2") return true;
        return "Please enter 1 or 2";
      },
    },
  ]);

  if (answer.action === "1") {
    socket.send(JSON.stringify({ type: "create_room" }));
  } else {
    const join = await inquirer.prompt([
      {
        type: "input",
        name: "room",
        message: "Enter room code:",
      },
      {
        type: "input",
        name: "username",
        message: "Enter your username:",
      },
    ]);

    username = join.username;

    socket.send(
      JSON.stringify({
        type: "join_room",
        room: join.room.toUpperCase(),
        username,
      }),
    );
  }
}

/* -------- TERMINAL RENDERER -------- */

function drawScreen(rl) {
  const width = cliWidth({ defaultWidth: 80 });

  console.clear();

  // Header
  console.log(chalk.bgBlue.white(` Chat Room: ${currentRoom} `));
  console.log(chalk.gray("Commands: /users  /help  /clear  /exit"));
  console.log(chalk.gray("-".repeat(width)));

  // Messages area
  const maxMessages = 15;
  const recent = messages.slice(-maxMessages);

  for (const msg of recent) {
    if (msg.type === "message") {
      console.log(
        chalk.cyan(msg.username) + chalk.gray(": ") + chalk.white(msg.text),
      );
    }

    if (msg.type === "system") {
      console.log(chalk.yellow(`[${msg.text}]`));
    }
  }

  console.log(chalk.gray("-".repeat(width)));

  // Restore prompt
  rl.prompt(true);
}

/* -------- CHAT MODE -------- */

function startChat() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: chalk.green("> "),
  });

  drawScreen(rl);

  /* USER INPUT */
  rl.on("line", (line) => {
    const input = line.trim();

    /* COMMANDS */

    if (input.startsWith("/")) {
      if (input === "/exit") {
        console.log(chalk.red("Leaving room..."));
        process.exit(0);
      }

      if (input === "/clear") {
        messages = [];
        drawScreen(rl);
        return;
      }

      if (input === "/help") {
        messages.push({
          type: "system",
          text: "Commands: /users /clear /exit /help",
        });
        drawScreen(rl);
        return;
      }

      if (input === "/users") {
        socket.send(
          JSON.stringify({
            type: "list_users",
            room: currentRoom,
          }),
        );
        return;
      }

      return;
    }

    /* NORMAL MESSAGE */

    socket.send(
      JSON.stringify({
        type: "message",
        room: currentRoom,
        username,
        text: input,
      }),
    );
  });

  /* RECEIVE MESSAGES */
  socket.on("message", (raw) => {
    const data = JSON.parse(raw.toString());

    if (data.type === "message") {
      messages.push({
        type: "message",
        username: data.username,
        text: data.text,
      });
      drawScreen(rl);
    }

    if (data.type === "system") {
      messages.push({
        type: "system",
        text: data.message,
      });
      drawScreen(rl);
    }

    if (data.type === "user_list") {
      messages.push({
        type: "system",
        text: "Users in room: " + data.users.join(", "),
      });
      drawScreen(rl);
    }
  });
}

/* ---------------- SOCKET EVENTS ---------------- */

function setupSocketListeners() {
  socket.on("message", async (raw) => {
    const data = JSON.parse(raw.toString());

    if (data.type === "room_created") {
      currentRoom = data.room;

      const user = await inquirer.prompt([
        {
          type: "input",
          name: "username",
          message: `Room created! Code: ${data.room}\nEnter your username:`,
        },
      ]);

      username = user.username;

      socket.send(
        JSON.stringify({
          type: "join_room",
          room: currentRoom,
          username,
        }),
      );
    }

    if (data.type === "joined") {
      currentRoom = data.room;
      startChat();
    }

    if (data.type === "error") {
      console.log(chalk.red(data.message));
      process.exit(0);
    }
  });
}

/* ---------------- START APP ---------------- */

async function start() {
  // setup mode
  if (process.argv.includes("setup")) {
    await setupServer();
    return;
  }

  await connect();
  setupSocketListeners();
  await mainMenu();
}

start();
