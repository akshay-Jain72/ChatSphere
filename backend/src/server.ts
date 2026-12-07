
import "dotenv/config";

import { createServer } from "http";
import path from "path";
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
const httpServer = createServer(app);

// CORS configuration
const allowedOrigins = [
  "http://localhost:3000",
  "https://chat-sphere-steel.vercel.app",
  process.env.FRONTEND_URL,
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: "1mb" }));

// Static uploads
app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "uploads"))
);

// Initialize Socket.IO
initializeSocket(httpServer);

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/calls", callRoutes);

// Home API
app.get("/", (req, res) => {
  res.status(200).send("ChatSphere Backend is Running!");
});

// Database Test API
app.get("/db-test", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).send(
      "PostgreSQL Database Connected Successfully!"
    );
  } catch (error) {
    console.error("Database Error:", error);

    return res.status(500).send(
      "Database Connection Failed!"
    );
  }
});

// Start Server
const PORT = Number(process.env.PORT) || 5000;

httpServer.listen(PORT, () => {
  console.log(`ChatSphere server running on port ${PORT}`);
});
