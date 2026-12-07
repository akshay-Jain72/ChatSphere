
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
): Promise<boolean> {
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

  if (!call) return false;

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

  return true;
}


async function rejectPersonalCall(
  callerId: string,
  receiverId: string,
  type: "AUDIO" | "VIDEO"
): Promise<boolean> {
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

  if (!call) return false;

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

  return true;
}

async function endPersonalCall(
  userId: string,
  otherUserId: string,
  type: "AUDIO" | "VIDEO"
): Promise<boolean> {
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

  if (!call) return false;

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

  return true;
}

async function hasConnectedPersonalCall(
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
    select: {
      id: true,
    },
  });

  return Boolean(call);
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


async function areActiveGroupCallParticipants(
  groupId: string,
  senderId: string,
  targetUserId: string
): Promise<boolean> {
  const activeCall = await prisma.callSession.findFirst({
    where: {
      scope: "GROUP",
      groupId,
      status: "CONNECTED",
      participants: {
        some: {
          userId: senderId,
          status: "JOINED",
        },
      },
    },
    select: {
      id: true,
    },
  });

  if (!activeCall) return false;

  const targetParticipant = await prisma.callParticipant.findFirst({
    where: {
      callSessionId: activeCall.id,
      userId: targetUserId,
      status: "JOINED",
    },
    select: {
      id: true,
    },
  });

  return Boolean(targetParticipant);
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

  try {
    await createPersonalCall(userId, receiverId, "AUDIO");

    io.to(receiverId).emit("call:incoming", {
      callerId: userId,
    });
  } catch (error) {
    console.error("Audio call history create failed:", error);
  }
});

   // Call accepted
socket.on("call:accept", async (data: { callerId: string }) => {
  const callerId = data?.callerId;

  if (
    !callerId ||
    typeof callerId !== "string" ||
    callerId === userId
  ) {
    return;
  }

  try {
    const accepted = await acceptPersonalCall(
      callerId,
      userId,
      "AUDIO"
    );

    if (!accepted) return;

    io.to(callerId).emit("call:accepted", {
      receiverId: userId,
    });
  } catch (error) {
    console.error("Audio call accept history failed:", error);
  }
});

   // Call rejected
socket.on("call:reject", async (data: { callerId: string }) => {
  const callerId = data?.callerId;

  if (
    !callerId ||
    typeof callerId !== "string" ||
    callerId === userId
  ) {
    return;
  }

  try {
    const rejected = await rejectPersonalCall(
      callerId,
      userId,
      "AUDIO"
    );

    if (!rejected) return;

    io.to(callerId).emit("call:rejected", {
      receiverId: userId,
    });
  } catch (error) {
    console.error("Audio call reject history failed:", error);
  }
});

    // End call
socket.on("call:end", async (data: { receiverId: string }) => {
  const receiverId = data?.receiverId;

  if (
    !receiverId ||
    typeof receiverId !== "string" ||
    receiverId === userId
  ) {
    return;
  }

  try {
    const ended = await endPersonalCall(
      userId,
      receiverId,
      "AUDIO"
    );

    if (!ended) return;

    io.to(receiverId).emit("call:ended", {
      userId,
    });
  } catch (error) {
    console.error("Audio call end history failed:", error);
  }
});



    // WebRTC audio offer
socket.on(
  "call:offer",
  async (data: { receiverId: string; offer: unknown }) => {
    try {
      const { receiverId, offer } = data || {};

      if (
        !receiverId ||
        typeof receiverId !== "string" ||
        receiverId === userId ||
        !offer
      ) {
        return;
      }

      const isActiveCall = await hasConnectedPersonalCall(
        userId,
        receiverId,
        "AUDIO"
      );

      if (!isActiveCall) return;

      io.to(receiverId).emit("call:offer", {
        callerId: userId,
        offer,
      });
    } catch (error) {
      console.error("Audio call offer failed:", error);
    }
  }
);



    // WebRTC audio answer
socket.on(
  "call:answer",
  async (data: { receiverId: string; answer: unknown }) => {
    try {
      const { receiverId, answer } = data || {};

      if (
        !receiverId ||
        typeof receiverId !== "string" ||
        receiverId === userId ||
        !answer
      ) {
        return;
      }

      const isActiveCall = await hasConnectedPersonalCall(
        userId,
        receiverId,
        "AUDIO"
      );

      if (!isActiveCall) return;

      io.to(receiverId).emit("call:answer", {
        answer,
      });
    } catch (error) {
      console.error("Audio call answer failed:", error);
    }
  }
);

   // WebRTC audio ICE candidate
socket.on(
  "call:ice-candidate",
  async (data: { receiverId: string; candidate: unknown }) => {
    try {
      const { receiverId, candidate } = data || {};

      if (
        !receiverId ||
        typeof receiverId !== "string" ||
        receiverId === userId ||
        !candidate
      ) {
        return;
      }

      const isActiveCall = await hasConnectedPersonalCall(
        userId,
        receiverId,
        "AUDIO"
      );

      if (!isActiveCall) return;

      io.to(receiverId).emit("call:ice-candidate", {
        candidate,
      });
    } catch (error) {
      console.error("Audio call ICE candidate failed:", error);
    }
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

      io.to(receiverId).emit("video-call:incoming", {
        callerId: userId,
      });
    } catch (error) {
      console.error("Video call history create failed:", error);
    }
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
      const accepted = await acceptPersonalCall(
        callerId,
        userId,
        "VIDEO"
      );

      if (!accepted) return;

      io.to(callerId).emit("video-call:accepted", {
        receiverId: userId,
      });
    } catch (error) {
      console.error("Video call accept history failed:", error);
    }
  }
);


    // WebRTC video offer
socket.on(
  "video-call:offer",
  async (data: { receiverId: string; offer: unknown }) => {
    try {
      const { receiverId, offer } = data || {};

      if (
        !receiverId ||
        typeof receiverId !== "string" ||
        receiverId === userId ||
        !offer
      ) {
        return;
      }

      const isActiveCall = await hasConnectedPersonalCall(
        userId,
        receiverId,
        "VIDEO"
      );

      if (!isActiveCall) return;

      io.to(receiverId).emit("video-call:offer", {
        callerId: userId,
        offer,
      });
    } catch (error) {
      console.error("Video call offer failed:", error);
    }
  }
);

   // WebRTC video answer
socket.on(
  "video-call:answer",
  async (data: { receiverId: string; answer: unknown }) => {
    try {
      const { receiverId, answer } = data || {};

      if (
        !receiverId ||
        typeof receiverId !== "string" ||
        receiverId === userId ||
        !answer
      ) {
        return;
      }

      const isActiveCall = await hasConnectedPersonalCall(
        userId,
        receiverId,
        "VIDEO"
      );

      if (!isActiveCall) return;

      io.to(receiverId).emit("video-call:answer", {
        receiverId: userId,
        answer,
      });
    } catch (error) {
      console.error("Video call answer failed:", error);
    }
  }
);


// WebRTC video ICE candidate
socket.on(
  "video-call:ice-candidate",
  async (data: { receiverId: string; candidate: unknown }) => {
    try {
      const { receiverId, candidate } = data || {};

      if (
        !receiverId ||
        typeof receiverId !== "string" ||
        receiverId === userId ||
        !candidate
      ) {
        return;
      }

      const isActiveCall = await hasConnectedPersonalCall(
        userId,
        receiverId,
        "VIDEO"
      );

      if (!isActiveCall) return;

      io.to(receiverId).emit("video-call:ice-candidate", {
        senderId: userId,
        candidate,
      });
    } catch (error) {
      console.error("Video call ICE candidate failed:", error);
    }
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
      const rejected = await rejectPersonalCall(
        callerId,
        userId,
        "VIDEO"
      );

      if (!rejected) return;

      io.to(callerId).emit("video-call:rejected", {
        receiverId: userId,
      });
    } catch (error) {
      console.error("Video call reject history failed:", error);
    }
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
      const ended = await endPersonalCall(
        userId,
        receiverId,
        "VIDEO"
      );

      if (!ended) return;

      io.to(receiverId).emit("video-call:ended", {
        userId,
      });
    } catch (error) {
      console.error("Video call end history failed:", error);
    }
  }
);

        // ==========================================
    // GROUP AUDIO / VIDEO CALLING SIGNALING

 
// Start and announce a group call
socket.on(
  "group-call:invite",
  async (
    data: { groupId: string; mode: "audio" | "video" },
    ack?: (result: {
      success: boolean;
      message?: string;
    }) => void
  ) => {
    try {
      const { groupId, mode } = data || {};

      if (
        typeof groupId !== "string" ||
        !groupId ||
        (mode !== "audio" && mode !== "video")
      ) {
        ack?.({
          success: false,
          message: "Invalid group call details.",
        });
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

      if (!membership) {
        ack?.({
          success: false,
          message: "You are not a member of this group.",
        });
        return;
      }

      const activeCall = await prisma.callSession.findFirst({
        where: {
          scope: "GROUP",
          groupId,
          status: {
            in: ["RINGING", "CONNECTED"],
          },
        },
        select: {
          id: true,
        },
      });

      if (activeCall) {
        ack?.({
          success: false,
          message: "A group call is already active.",
        });
        return;
      }

      await createGroupCall(groupId, userId, mode);

      io.to(`group:${groupId}`).emit("group-call:incoming", {
        groupId,
        callerId: userId,
        mode,
      });

      // Confirm to the caller that the call was created.
      ack?.({ success: true });

    } catch (error) {
      console.error("Group call invite failed:", error);

      ack?.({
        success: false,
        message: "Unable to start group call.",
      });
    }
  }
);

   


// Join a group call
socket.on(
  "group-call:join",
  async (
    data: { groupId: string; mode: "audio" | "video" },
    ack?: (result: {
      success: boolean;
      message?: string;
    }) => void
  ) => {
    try {
      const groupId = data?.groupId;
      const mode = data?.mode;

      if (
        !groupId ||
        typeof groupId !== "string" ||
        (mode !== "audio" && mode !== "video")
      ) {
        ack?.({
          success: false,
          message: "Invalid group call details.",
        });
        return;
      }

      // Verify group membership
      const membership = await prisma.groupMember.findUnique({
        where: {
          groupId_userId: {
            groupId,
            userId,
          },
        },
      });

      if (!membership) {
        ack?.({
          success: false,
          message: "You are not a member of this group.",
        });
        return;
      }

      // Find the active call
      const activeCall = await prisma.callSession.findFirst({
        where: {
          scope: "GROUP",
          groupId,
          type: mode === "video" ? "VIDEO" : "AUDIO",
          status: {
            in: ["RINGING", "CONNECTED"],
          },
        },
        select: {
          id: true,
        },
      });

      if (!activeCall) {
        ack?.({
          success: false,
          message: "No active group call found.",
        });
        return;
      }

      // Verify this user is an invited participant
      const callParticipant = await prisma.callParticipant.findFirst({
        where: {
          callSessionId: activeCall.id,
          userId,
        },
      });

      if (!callParticipant) {
        ack?.({
          success: false,
          message: "You are not invited to this group call.",
        });
        return;
      }

      if (
        callParticipant.status !== "JOINED" &&
        callParticipant.status !== "INVITED" &&
        callParticipant.status !== "RINGING"
      ) {
        ack?.({
          success: false,
          message: "You cannot join this call.",
        });
        return;
      }

      const room = `group-call:${groupId}`;

      // Prevent duplicate joining from the same socket
      if (socket.rooms.has(room)) {
        ack?.({ success: true });
        return;
      }

      const now = new Date();

      // Mark this participant as JOINED
      await prisma.$transaction([
        prisma.callParticipant.updateMany({
          where: {
            callSessionId: activeCall.id,
            userId,
            status: {
              in: ["INVITED", "RINGING"],
            },
          },
          data: {
            status: "JOINED",
            joinedAt: now,
            leftAt: null,
          },
        }),

        prisma.callSession.updateMany({
          where: {
            id: activeCall.id,
            status: "RINGING",
          },
          data: {
            status: "CONNECTED",
            connectedAt: now,
          },
        }),
      ]);

      // Save call mode on socket
      socket.data.groupCallMode = mode;

      await socket.join(room);

      // Get participants already connected to this call room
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

      // Confirm successful join
      ack?.({ success: true });

      // Send existing participants to the joining user
      socket.emit("group-call:participants", {
        groupId,
        participants: Array.from(participantsMap.values()),
      });

      // Notify existing participants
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

      ack?.({
        success: false,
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
        !groupId ||
        typeof targetUserId !== "string" ||
        !targetUserId ||
        targetUserId === userId ||
        !offer ||
        !socket.rooms.has(`group-call:${groupId}`)
      ) {
        return;
      }

      // Verify both users are JOINED participants
      const isParticipant = await areActiveGroupCallParticipants(
        groupId,
        userId,
        targetUserId
      );

      if (!isParticipant) {
        console.log("Unauthorized group call offer:", {
          groupId,
          senderId: userId,
          targetUserId,
        });
        return;
      }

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
        !groupId ||
        typeof targetUserId !== "string" ||
        !targetUserId ||
        targetUserId === userId ||
        !answer ||
        !socket.rooms.has(`group-call:${groupId}`)
      ) {
        return;
      }

      // Verify both users are JOINED participants
      const isParticipant = await areActiveGroupCallParticipants(
        groupId,
        userId,
        targetUserId
      );

      if (!isParticipant) {
        console.log("Unauthorized group call answer:", {
          groupId,
          senderId: userId,
          targetUserId,
        });
        return;
      }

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
        !groupId ||
        typeof targetUserId !== "string" ||
        !targetUserId ||
        targetUserId === userId ||
        !candidate ||
        !socket.rooms.has(`group-call:${groupId}`)
      ) {
        return;
      }

      // Verify both users are JOINED participants
      const isParticipant = await areActiveGroupCallParticipants(
        groupId,
        userId,
        targetUserId
      );

      if (!isParticipant) {
        console.log("Unauthorized group call ICE candidate:", {
          groupId,
          senderId: userId,
          targetUserId,
        });
        return;
      }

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
  async (data: { groupId: string }) => {
    const groupId = data?.groupId;


    if (!groupId || typeof groupId !== "string") {
      return;
    }

    const room = `group-call:${groupId}`;

    try {
      // Find the active group call even if the socket
      // has not joined the call room yet.
      const activeCall = await prisma.callSession.findFirst({
        where: {
          scope: "GROUP",
          groupId,
          status: {
            in: ["RINGING", "CONNECTED"],
          },
        },
        select: {
          id: true,
        },
      });

      if (activeCall) {
        // Mark this user's participation as LEFT.
        await prisma.callParticipant.updateMany({
          where: {
            callSessionId: activeCall.id,
            userId,
            status: "JOINED",
          },
          data: {
            status: "LEFT",
            leftAt: new Date(),
          },
        });

        // Check whether anyone is still in the call.
        const remainingParticipants =
          await prisma.callParticipant.count({
            where: {
              callSessionId: activeCall.id,
              status: "JOINED",
            },
          });

        // End the call if nobody remains.
        if (remainingParticipants === 0) {
          await prisma.callSession.updateMany({
            where: {
              id: activeCall.id,
              status: {
                in: ["RINGING", "CONNECTED"],
              },
            },
            data: {
              status: "COMPLETED",
              endedAt: new Date(),
            },
          });

          io.to(room).emit("group-call:ended", {
            groupId,
          });
        } else {
          // Notify other participants that this user left.
          io.to(room).emit("group-call:participant-left", {
            groupId,
            userId,
          });
        }
      }

      // Leave the room if this socket had joined it.
      if (socket.rooms.has(room)) {
        socket.leave(room);
      }

      delete socket.data.groupCallMode;

      console.log(`User ${userId} left group call: ${groupId}`);
    } catch (error) {
      console.error("Group call leave failed:", error);
    }
  }
);

    

 
socket.on("disconnect", async () => {
  const userSockets = onlineUsers.get(userId);

  userSockets?.delete(socket.id);

  // Process disconnect only when the user's last socket closes
  if (!userSockets || userSockets.size === 0) {
    onlineUsers.delete(userId);

    try {
      // Find all active group calls where this user is still JOINED
      const activeParticipants = await prisma.callParticipant.findMany({
        where: {
          userId,
          status: "JOINED",
          callSession: {
            is: {
              scope: "GROUP",
              status: {
                in: ["RINGING", "CONNECTED"],
              },
            },
          },
        },
        select: {
          callSessionId: true,
          callSession: {
            select: {
              groupId: true,
            },
          },
        },
      });

      for (const participant of activeParticipants) {
        const groupId = participant.callSession.groupId;

        await prisma.callParticipant.updateMany({
          where: {
            callSessionId: participant.callSessionId,
            userId,
            status: "JOINED",
          },
          data: {
            status: "LEFT",
            leftAt: new Date(),
          },
        });

        // Check whether any participant is still in the call
        const remainingParticipants =
          await prisma.callParticipant.count({
            where: {
              callSessionId: participant.callSessionId,
              status: "JOINED",
            },
          });

        // Complete the call if nobody remains
        if (remainingParticipants === 0) {
          await prisma.callSession.updateMany({
            where: {
              id: participant.callSessionId,
              status: {
                in: ["RINGING", "CONNECTED"],
              },
            },
            data: {
              status: "COMPLETED",
              endedAt: new Date(),
            },
          });

          if (groupId) {
            io.to(`group-call:${groupId}`).emit(
              "group-call:ended",
              {
                groupId,
              }
            );
          }
        } else if (groupId) {
          io.to(`group-call:${groupId}`).emit(
            "group-call:participant-left",
            {
              groupId,
              userId,
            }
          );
        }
      }
    } catch (error) {
      console.error("Group call disconnect update failed:", error);
    }

    // Update last seen only when all connections close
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


  }); // io.on("connection") close
} // initializeSocket close

export function getIO() {
  if (!io) {
    throw new Error("Socket.IO is not initialized");
  }

  return io;
}
