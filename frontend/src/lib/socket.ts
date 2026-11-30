
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  autoConnect: false,
  auth: (callback) => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("token")
        : null;

    callback({ token });
  },
});

export default socket;
