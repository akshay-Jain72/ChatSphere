
import { io } from "socket.io-client";

const SOCKET_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const socket = io(SOCKET_URL, {
  autoConnect: false,

  auth: (callback) => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("token")
        : null;

    callback({ token });
  },

  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
});

socket.on("connect", () => {
  console.log("ChatSphere socket connected:", socket.id);
});

socket.on("connect_error", (error) => {
  console.error("ChatSphere socket connection error:", error.message);
});

export default socket;
