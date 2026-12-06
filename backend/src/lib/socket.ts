
import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import prisma from "./prisma";

interface JwtPayload {
  userId: string;
}

let io: Server;

// Track online users and their connected sockets
const onlineUsers = new Map<string, Set<string>>();

function broadcastOnlineUsers() {
  io.emit("online-users", Array.from(onlineUsers.keys()));
}



async function createPersonalCall(
  callerId: string,
  receiverId: string,
  type: "AUDIO" | "VIDEO"
) {
  return prisma.callSession.create({
    data: {
      scope: "PERSONAL",
      type,
      status: "RINGING",
      callerId,
      receiverId,
      participants: {
        create: [
          { userId: callerId, status: "RINGING" },
          { userId: receiverId, status: "RINGING" },
        ],
      },
    },
  });
}

async function acceptPersonalCall(
  callerId: string,
  receiverId: string,
  type: "AUDIO" | "VIDEO"
) {
  const call = await prisma.callSession.findFirst({
    where: {
      scope: "PERSONAL",
      type,
      callerId,
      receiverId,
      status: "RINGING",
    },
    orderBy: { startedAt: "desc" },
  });

  if (!call) return;

  const now = new Date();

  await prisma.$transaction([
    prisma.callSession.update({
      where: { id: call.id },
      data: { status: "CONNECTED", connectedAt: now },
    }),
    prisma.callParticipant.updateMany({
      where: { callSessionId: call.id },
      data: { status: "JOINED", joinedAt: now },
    }),
  ]);
}

async function rejectPersonalCall(
  callerId: string,
  receiverId: string,
  type: "AUDIO" | "VIDEO"
) {
  const call = await prisma.callSession.findFirst({
    where: {
      scope: "PERSONAL",
      type,
      callerId,
      receiverId,
      status: "RINGING",
    },
    orderBy: { startedAt: "desc" },
  });

  if (!call) return;

  const now = new Date();

  await prisma.$transaction([
    prisma.callSession.update({
      where: { id: call.id },
      data: { status: "REJECTED", endedAt: now },
    }),
    prisma.callParticipant.updateMany({
      where: { callSessionId: call.id },
      data: { status: "REJECTED", leftAt: now },
    }),
  ]);
}

async function endPersonalCall(
  userId: string,
  otherUserId: string,
  type: "AUDIO" | "VIDEO"
) {
  const call = await prisma.callSession.findFirst({
    where: {
      scope: "PERSONAL",
      type,
      status: "CONNECTED",
      OR: [
        { callerId: userId, receiverId: otherUserId },
        { callerId: otherUserId, receiverId: userId },
      ],
    },
    orderBy: { startedAt: "desc" },
  });

  if (!call) return;

  const now = new Date();

  await prisma.$transaction([
    prisma.callSession.update({
      where: { id: call.id },
      data: {
        status: "COMPLETED",
        endedAt: now,
        durationSeconds: call.connectedAt
          ? Math.floor(
              (now.getTime() - call.connectedAt.getTime()) / 1000
            )
          : 0,
      },
    }),
    prisma.callParticipant.updateMany({
      where: { callSessionId: call.id },
      data: { status: "COMPLETED", leftAt: now },
    }),
  ]);
}

async function createGroupCall(
  groupId: string,
  callerId: string,
  mode: "audio" | "video"
) {
  const members = await prisma.groupMember.findMany({
    where: { groupId },
    select: { userId: true },
  });

  const now = new Date();

  return prisma.callSession.create({
    data: {
      scope: "GROUP",
      type: mode === "video" ? "VIDEO" : "AUDIO",
      status: "RINGING",
      callerId,
      groupId,
      participants: {
        create: members.map((member) => ({
          userId: member.userId,
          status: member.userId === callerId ? "JOINED" : "INVITED",
          ...(member.userId === callerId ? { joinedAt: now } : {}),
        })),
      },
    },
  });
}

export function initializeSocket(server: HttpServer) {
   io = new Server(server, {
    cors: {
      origin: [
        "http://localhost:3000",
        "https://chat-sphere-steel.vercel.app",
      ],
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Authenticate every socket using the JWT token
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token || typeof token !== "string") {
        return next(new Error("Authentication token missing"));
      }

      const secret = process.env.JWT_SECRET;

      if (!secret) {
        return next(new Error("JWT_SECRET is not configured"));
      }

      const decoded = jwt.verify(token, secret) as JwtPayload;

      if (!decoded.userId) {
        return next(new Error("Invalid authentication token"));
      }

      socket.data.userId = decoded.userId;

      next();
    } catch {
      next(new Error("Invalid or expired authentication token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;

    console.log("Authenticated user connected:", userId);

    // Automatically join the authenticated user's personal room
    socket.join(userId);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }

    onlineUsers.get(userId)!.add(socket.id);

    broadcastOnlineUsers();

    // Join group room after verifying membership
    socket.on("join-group", async (groupId: string) => {
      try {
        if (!groupId || typeof groupId !== "string") return;

        const membership = await prisma.groupMember.findUnique({
          where: {
            groupId_userId: {
              groupId,
              userId,
            },
          },
        });

        if (!membership) {
          console.log("Unauthorized group room access:", userId);
          return;
        }

        socket.join(`group:${groupId}`);

        console.log(`User ${userId} joined group room: ${groupId}`);
      } catch (error) {
        console.error("Group room join failed:", error);
      }
    });

    // Leave group room
    socket.on("leave-group", (groupId: string) => {
      if (!groupId || typeof groupId !== "string") return;

      socket.leave(`group:${groupId}`);
      console.log(`User ${userId} left group room: ${groupId}`);
    });

    // Typing start - sender identity comes from authenticated socket
    socket.on("typing", (data: { receiverId: string }) => {
      if (!data?.receiverId || typeof data.receiverId !== "string") return;

      socket.to(data.receiverId).emit("user-typing", {
        senderId: userId,
      });
    });

    // Typing stop
    socket.on("stop-typing", (data: { receiverId: string }) => {
      if (!data?.receiverId || typeof data.receiverId !== "string") return;

      socket.to(data.receiverId).emit("user-stop-typing", {
        senderId: userId,
      });
    });

     
    // Incoming call request
    socket.on("call:request", async (data: { receiverId: string }) => {
      const receiverId = data?.receiverId;

      if (
        !receiverId ||
        typeof receiverId !== "string" ||
        receiverId === userId
      ) {
        return;
      }

      // Save audio call history
      try {
        await createPersonalCall(userId, receiverId, "AUDIO");
      } catch (error) {
        console.error("Audio call history create failed:", error);
      }

      // Existing incoming call signal
      io.to(receiverId).emit("call:incoming", {
        callerId: userId,
      });
    });

    // Call accepted
    socket.on("call:accept", async (data: { callerId: string }) => {
      const callerId = data?.callerId;

      if (
        !callerId ||
        typeof callerId !== "string" ||
        callerId === userId
      ) return;

      try {
        await acceptPersonalCall(callerId, userId, "AUDIO");
      } catch (error) {
        console.error("Audio call accept history failed:", error);
      }

      io.to(callerId).emit("call:accepted", {
        receiverId: userId,
      });
    });

    // Call rejected
    socket.on("call:reject", async (data: { callerId: string }) => {
      const callerId = data?.callerId;

      if (
        !callerId ||
        typeof callerId !== "string" ||
        callerId === userId
      ) return;

      try {
        await rejectPersonalCall(callerId, userId, "AUDIO");
      } catch (error) {
        console.error("Audio call reject history failed:", error);
      }

      io.to(callerId).emit("call:rejected", {
        receiverId: userId,
      });
    });

    // End call
    socket.on("call:end", async (data: { receiverId: string }) => {
      const receiverId = data?.receiverId;

      if (
        !receiverId ||
        typeof receiverId !== "string" ||
        receiverId === userId
      ) return;

      try {
        await endPersonalCall(userId, receiverId, "AUDIO");
      } catch (error) {
        console.error("Audio call end history failed:", error);
      }

      io.to(receiverId).emit("call:ended", {
        userId,
      });
    });



    // WebRTC audio offer
    socket.on(
      "call:offer",
      (data: { receiverId: string; offer: unknown }) => {
        const { receiverId, offer } = data || {};

        if (
          !receiverId ||
          typeof receiverId !== "string" ||
          receiverId === userId ||
          !offer
        ) {
          return;
        }

        io.to(receiverId).emit("call:offer", {
          callerId: userId,
          offer,
        });
      }
    );

    // WebRTC audio answer
    socket.on(
      "call:answer",
      (data: { receiverId: string; answer: unknown }) => {
        const { receiverId, answer } = data || {};

        if (
          !receiverId ||
          typeof receiverId !== "string" ||
          receiverId === userId ||
          !answer
        ) {
          return;
        }

        io.to(receiverId).emit("call:answer", {
          answer,
        });
      }
    );

    // WebRTC audio ICE candidate
    socket.on(
      "call:ice-candidate",
      (data: { receiverId: string; candidate: unknown }) => {
        const { receiverId, candidate } = data || {};

        if (
          !receiverId ||
          typeof receiverId !== "string" ||
          receiverId === userId ||
          !candidate
        ) {
          return;
        }

        io.to(receiverId).emit("call:ice-candidate", {
          candidate,
        });
      }
    );



     
    // Incoming video call request
    socket.on(
      "video-call:request",
      async (data: { receiverId: string }) => {
        const receiverId = data?.receiverId;

        if (
          !receiverId ||
          typeof receiverId !== "string" ||
          receiverId === userId
        ) {
          return;
        }

        try {
          await createPersonalCall(userId, receiverId, "VIDEO");
        } catch (error) {
          console.error("Video call history create failed:", error);
        }

        io.to(receiverId).emit("video-call:incoming", {
          callerId: userId,
        });
      }
    );

    // Video call accepted
    socket.on(
      "video-call:accept",
      async (data: { callerId: string }) => {
        const callerId = data?.callerId;

        if (
          !callerId ||
          typeof callerId !== "string" ||
          callerId === userId
        ) {
          return;
        }

        try {
          await acceptPersonalCall(callerId, userId, "VIDEO");
        } catch (error) {
          console.error("Video call accept history failed:", error);
        }

        io.to(callerId).emit("video-call:accepted", {
          receiverId: userId,
        });
      }
    );


    // WebRTC video offer
socket.on(
  "video-call:offer",
  (data: { receiverId: string; offer: unknown }) => {
    const { receiverId, offer } = data || {};

    if (
      !receiverId ||
      typeof receiverId !== "string" ||
      receiverId === userId ||
      !offer
    ) {
      return;
    }

    io.to(receiverId).emit("video-call:offer", {
      callerId: userId,
      offer,
    });
  }
);

    // WebRTC video answer
socket.on(
  "video-call:answer",
  (data: { receiverId: string; answer: unknown }) => {
    const { receiverId, answer } = data || {};

    if (
      !receiverId ||
      typeof receiverId !== "string" ||
      receiverId === userId ||
      !answer
    ) {
      return;
    }

    io.to(receiverId).emit("video-call:answer", {
      receiverId: userId,
      answer,
    });
  }
);


// WebRTC video ICE candidate
socket.on(
  "video-call:ice-candidate",
  (data: { receiverId: string; candidate: unknown }) => {
    const { receiverId, candidate } = data || {};

    if (
      !receiverId ||
      typeof receiverId !== "string" ||
      receiverId === userId ||
      !candidate
    ) {
      return;
    }

    io.to(receiverId).emit("video-call:ice-candidate", {
      senderId: userId,
      candidate,
    });
  }
);

    // Video call rejected
    socket.on(
      "video-call:reject",
      async (data: { callerId: string }) => {
        const callerId = data?.callerId;

        if (
          !callerId ||
          typeof callerId !== "string" ||
          callerId === userId
        ) {
          return;
        }

        try {
          await rejectPersonalCall(callerId, userId, "VIDEO");
        } catch (error) {
          console.error("Video call reject history failed:", error);
        }

        io.to(callerId).emit("video-call:rejected", {
          receiverId: userId,
        });
      }
    );

    // End video call
    socket.on(
      "video-call:end",
      async (data: { receiverId: string }) => {
        const receiverId = data?.receiverId;

        if (
          !receiverId ||
          typeof receiverId !== "string" ||
          receiverId === userId
        ) {
          return;
        }

        try {
          await endPersonalCall(userId, receiverId, "VIDEO");
        } catch (error) {
          console.error("Video call end history failed:", error);
        }

        io.to(receiverId).emit("video-call:ended", {
          userId,
        });
      }
    );

        // ==========================================
    // GROUP AUDIO / VIDEO CALLING SIGNALING

        // Start and announce a group call
    socket.on(
      "group-call:invite",
      async (data: { groupId: string; mode: "audio" | "video" }) => {
        try {
          const { groupId, mode } = data || {};

          if (
            typeof groupId !== "string" ||
            !groupId ||
            (mode !== "audio" && mode !== "video")
          ) {
            return;
          }

          const membership = await prisma.groupMember.findUnique({
            where: {
              groupId_userId: {
                groupId,
                userId,
              },
            },
          });

        if (!membership) return;

// Save group call history
try {
  await createGroupCall(groupId, userId, mode);
} catch (error) {
  console.error("Group call history create failed:", error);
}

// Existing incoming call signal - keep this
io.to(`group:${groupId}`).emit("group-call:incoming", {
  groupId,
  callerId: userId,
  mode,
});
        } catch (error) {
          console.error("Group call invite failed:", error);
        }
      }
    );
    // ==========================================

    // Join a group call
    socket.on(
      "group-call:join",
      async (data: { groupId: string; mode: "audio" | "video" }) => {
        try {
          const groupId = data?.groupId;
          const mode = data?.mode;

          if (
            !groupId ||
            typeof groupId !== "string" ||
            (mode !== "audio" && mode !== "video")
          ) {
            return;
          }

          // Verify that the user is a member of this group
          const membership = await prisma.groupMember.findUnique({
            where: {
              groupId_userId: {
                groupId,
                userId,
              },
            },
          });

          if (!membership) {
            socket.emit("group-call:error", {
              message: "You are not a member of this group.",
            });
            return;
          }

          const room = `group-call:${groupId}`;

          if (socket.rooms.has(room)) return;

          socket.data.groupCallMode = mode;
          socket.join(room);

          // Get participants already in this call
          const connectedSockets = await io.in(room).fetchSockets();

          const participantsMap = new Map<
            string,
            { userId: string; mode: string }
          >();

          connectedSockets.forEach((connectedSocket) => {
            const participantId = connectedSocket.data.userId as string;

            if (participantId && participantId !== userId) {
              participantsMap.set(participantId, {
                userId: participantId,
                mode:
                  connectedSocket.data.groupCallMode === "video"
                    ? "video"
                    : "audio",
              });
            }
          });

          // Send existing participants to the joining user
          socket.emit("group-call:participants", {
            groupId,
            participants: Array.from(participantsMap.values()),
          });

          // Notify other participants
          socket.to(room).emit("group-call:participant-joined", {
            groupId,
            userId,
            mode,
          });

          console.log(
            `User ${userId} joined ${mode} group call: ${groupId}`
          );
        } catch (error) {
          console.error("Group call join failed:", error);

          socket.emit("group-call:error", {
            message: "Unable to join group call.",
          });
        }
      }
    );

    // WebRTC offer
    socket.on(
      "group-call:offer",
      async (data: {
        groupId: string;
        targetUserId: string;
        offer: unknown;
      }) => {
        try {
          const { groupId, targetUserId, offer } = data || {};

          if (
            typeof groupId !== "string" ||
            typeof targetUserId !== "string" ||
            targetUserId === userId ||
            !offer ||
            !socket.rooms.has(`group-call:${groupId}`)
          ) {
            return;
          }

          const targetMembership = await prisma.groupMember.findUnique({
            where: {
              groupId_userId: {
                groupId,
                userId: targetUserId,
              },
            },
          });

          if (!targetMembership) return;

          io.to(targetUserId).emit("group-call:offer", {
            groupId,
            fromUserId: userId,
            offer,
          });
        } catch (error) {
          console.error("Group call offer failed:", error);
        }
      }
    );

    // WebRTC answer
    socket.on(
      "group-call:answer",
      async (data: {
        groupId: string;
        targetUserId: string;
        answer: unknown;
      }) => {
        try {
          const { groupId, targetUserId, answer } = data || {};

          if (
            typeof groupId !== "string" ||
            typeof targetUserId !== "string" ||
            targetUserId === userId ||
            !answer ||
            !socket.rooms.has(`group-call:${groupId}`)
          ) {
            return;
          }

          const targetMembership = await prisma.groupMember.findUnique({
            where: {
              groupId_userId: {
                groupId,
                userId: targetUserId,
              },
            },
          });

          if (!targetMembership) return;

          io.to(targetUserId).emit("group-call:answer", {
            groupId,
            fromUserId: userId,
            answer,
          });
        } catch (error) {
          console.error("Group call answer failed:", error);
        }
      }
    );

    // ICE candidate exchange
    socket.on(
      "group-call:ice-candidate",
      async (data: {
        groupId: string;
        targetUserId: string;
        candidate: unknown;
      }) => {
        try {
          const { groupId, targetUserId, candidate } = data || {};

          if (
            typeof groupId !== "string" ||
            typeof targetUserId !== "string" ||
            targetUserId === userId ||
            !candidate ||
            !socket.rooms.has(`group-call:${groupId}`)
          ) {
            return;
          }

          const targetMembership = await prisma.groupMember.findUnique({
            where: {
              groupId_userId: {
                groupId,
                userId: targetUserId,
              },
            },
          });

          if (!targetMembership) return;

          io.to(targetUserId).emit("group-call:ice-candidate", {
            groupId,
            fromUserId: userId,
            candidate,
          });
        } catch (error) {
          console.error("Group call ICE candidate failed:", error);
        }
      }
    );

    // Leave or end participation in a group call
    socket.on(
      "group-call:leave",
      (data: { groupId: string }) => {
        const groupId = data?.groupId;

        if (
          !groupId ||
          typeof groupId !== "string"
        ) {
          return;
        }

        const room = `group-call:${groupId}`;

        if (!socket.rooms.has(room)) return;

        socket.to(room).emit("group-call:participant-left", {
          groupId,
          userId,
        });

        socket.leave(room);
        delete socket.data.groupCallMode;

        console.log(
          `User ${userId} left group call: ${groupId}`
        );
      }
    );

    // Disconnect
    socket.on("disconnect", () => {
            // Notify group call participants when user disconnects
      for (const room of socket.rooms) {
        if (room.startsWith("group-call:")) {
          const groupId = room.replace("group-call:", "");

          socket.to(room).emit("group-call:participant-left", {
            groupId,
            userId,
          });
        }
      }
      const userSockets = onlineUsers.get(userId);

      userSockets?.delete(socket.id);

      // Update last seen only when all connections close
      if (userSockets && userSockets.size === 0) {
        onlineUsers.delete(userId);

        prisma.user
          .update({
            where: { id: userId },
            data: { lastSeen: new Date() },
          })
          .catch((error) => {
            console.error("Last seen update failed:", error);
          });
      }

      broadcastOnlineUsers();

      console.log("User disconnected:", userId);
    });
  });

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error("Socket.IO is not initialized");
  }

  return io;
}
