
import "dotenv/config";

import { createServer } from "http";
import express from "express";
import cors from "cors";

import prisma from "./lib/prisma";
import { initializeSocket } from "./lib/socket";

import userRoutes from "./routes/user.routes";
import authRoutes from "./routes/auth.routes";
import messageRoutes from "./routes/message.routes";
import groupRoutes from "./routes/group.routes";
import callRoutes from "./routes/call.routes";

const app = express();
app.use("/uploads", express.static("uploads"));
const httpServer = createServer(app);

// Initialize Socket.IO
initializeSocket(httpServer);

// Middleware
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "https://chat-sphere-steel.vercel.app",
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);
app.use(express.json());

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/calls", callRoutes);

// Home API
app.get("/", (req, res) => {
  res.send("ChatSphere Backend is Running!");
});

// Database Test API
app.get("/db-test", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.send("PostgreSQL Database Connected Successfully!");
  } catch (error) {
    console.error("Database Error:", error);
    res.status(500).send("Database Connection Failed!");
  }
});

// Start Server
const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`ChatSphere server running on port ${PORT}`);
});
