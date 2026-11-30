
import express from "express";
import prisma from "../lib/prisma";
import authMiddleware from "../middleware/auth.middleware";
import { getIO } from "../lib/socket";
import multer from "multer";
import path from "path";
import fs from "fs";
import chatMediaUpload from "../middleware/chatMedia.middleware";

const groupUploadDir = path.join(process.cwd(), "uploads", "groups");

if (!fs.existsSync(groupUploadDir)) {
  fs.mkdirSync(groupUploadDir, { recursive: true });
}

const groupStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, groupUploadDir),
  filename: (_req, file, cb) => {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueName + path.extname(file.originalname).toLowerCase());
  },
});

const groupUpload = multer({
  storage: groupStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

const router = express.Router();

const allowedReactions = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

// Create group
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, description, memberIds } = req.body;
    const userId = res.locals.userId as string;

    if (!name?.trim()) {
      res.status(400).json({ message: "Group name is required" });
      return;
    }

    const uniqueMemberIds = [
      ...new Set([userId, ...(Array.isArray(memberIds) ? memberIds : [])]),
    ];

    const users = await prisma.user.findMany({
      where: { id: { in: uniqueMemberIds } },
      select: { id: true },
    });

    if (users.length !== uniqueMemberIds.length) {
      res.status(400).json({ message: "One or more members do not exist" });
      return;
    }

    const group = await prisma.group.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        createdById: userId,
        members: {
          create: uniqueMemberIds.map((id: string) => ({
            userId: id,
            role: id === userId ? "ADMIN" : "MEMBER",
          })),
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    res.status(201).json({ message: "Group created successfully", group });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Group creation failed" });
  }
});

// Get my groups
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = res.locals.userId as string;

    const groups = await prisma.group.findMany({
      where: { members: { some: { userId } } },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    res.json(groups);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch groups" });
  }
});

// Upload group photo (admin only)
router.post(
  "/:groupId/avatar",
  authMiddleware,
  groupUpload.single("avatar"),
  async (req, res) => {
    try {
      const groupId = String(req.params.groupId);
      const userId = res.locals.userId as string;

      if (!req.file) {
        res.status(400).json({ message: "Please select a photo" });
        return;
      }

      const membership = await prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
      });

      if (!membership || membership.role !== "ADMIN") {
        fs.unlinkSync(req.file.path);
        res.status(403).json({
          message: "Only group admins can change group photo",
        });
        return;
      }

      const avatarUrl = `/uploads/groups/${req.file.filename}`;

      const group = await prisma.group.update({
        where: { id: groupId },
        data: { avatarUrl },
      });

      getIO().to(`group:${groupId}`).emit("group-avatar-updated", {
        groupId,
        avatarUrl,
      });

      res.json({ message: "Group photo updated successfully", group });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Group photo upload failed" });
    }
  }
);

// Add member (admin only)
router.post("/:groupId/members", authMiddleware, async (req, res) => {
  try {
    const groupId = String(req.params.groupId);
    const { memberId } = req.body;
    const userId = res.locals.userId as string;

    if (!memberId) {
      res.status(400).json({ message: "Member ID is required" });
      return;
    }

    const admin = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (!admin || admin.role !== "ADMIN") {
      res.status(403).json({ message: "Only group admins can add members" });
      return;
    }

    const [group, member, existingMember] = await Promise.all([
      prisma.group.findUnique({ where: { id: groupId } }),
      prisma.user.findUnique({ where: { id: memberId } }),
      prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId: memberId } },
      }),
    ]);

    if (!group || !member) {
      res.status(404).json({ message: "Group or user not found" });
      return;
    }

    if (existingMember) {
      res.status(400).json({ message: "User is already a group member" });
      return;
    }

    const newMember = await prisma.groupMember.create({
      data: { groupId, userId: memberId, role: "MEMBER" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Create receipt records for this member on existing messages
const existingMessages = await prisma.groupMessage.findMany({
  where: { groupId },
  select: { id: true },
});

if (existingMessages.length > 0) {
  await prisma.groupMessageReceipt.createMany({
    data: existingMessages.map((message) => ({
      groupMessageId: message.id,
      userId: memberId,
    })),
    skipDuplicates: true,
  });
}

    getIO().to(`group:${groupId}`).emit("group-member-added", {
      groupId,
      member: newMember,
    });

    res.status(201).json({
      message: "Member added successfully",
      member: newMember,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to add member" });
  }
});

// Promote or demote a member (creator only)
router.patch("/:groupId/members/:memberId/role", authMiddleware, async (req, res) => {
  try {
    const groupId = String(req.params.groupId);
    const memberId = String(req.params.memberId);
    const userId = res.locals.userId as string;
    const { role } = req.body;

    if (role !== "ADMIN" && role !== "MEMBER") {
      res.status(400).json({ message: "Role must be ADMIN or MEMBER" });
      return;
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
    });

    if (!group) {
      res.status(404).json({ message: "Group not found" });
      return;
    }

    if (group.createdById !== userId) {
      res.status(403).json({
        message: "Only the group creator can change admin roles",
      });
      return;
    }

    if (memberId === group.createdById) {
      res.status(400).json({
        message: "The group creator cannot be demoted",
      });
      return;
    }

    const targetMember = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: memberId } },
    });

    if (!targetMember) {
      res.status(404).json({ message: "Group member not found" });
      return;
    }

    const updatedMember = await prisma.groupMember.update({
      where: { groupId_userId: { groupId, userId: memberId } },
      data: { role },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
    });

    getIO().to(`group:${groupId}`).emit("group-member-role-updated", {
      groupId,
      member: updatedMember,
    });

    res.json({
      message: "Member role updated successfully",
      member: updatedMember,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to update member role" });
  }
});

// Remove member
router.delete("/:groupId/members/:memberId", authMiddleware, async (req, res) => {
  try {
    const groupId = String(req.params.groupId);
    const memberId = String(req.params.memberId);
    const userId = res.locals.userId as string;

    const [group, requester, targetMember] = await Promise.all([
      prisma.group.findUnique({ where: { id: groupId } }),
      prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
      }),
      prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId: memberId } },
      }),
    ]);

    if (!group || !requester || !targetMember) {
      res.status(404).json({ message: "Group or member not found" });
      return;
    }

    if (memberId === group.createdById) {
      res.status(403).json({ message: "The group creator cannot be removed" });
      return;
    }

    const isCreator = group.createdById === userId;
    const isAdmin = requester.role === "ADMIN";

    if (!isCreator && !isAdmin) {
      res.status(403).json({ message: "Only admins can remove members" });
      return;
    }

    if (!isCreator && targetMember.role === "ADMIN") {
      res.status(403).json({
        message: "Only the group creator can remove another admin",
      });
      return;
    }

    await prisma.groupMember.delete({
      where: { groupId_userId: { groupId, userId: memberId } },
    });

    getIO().to(`group:${groupId}`).emit("group-member-removed", {
      groupId,
      userId: memberId,
    });

    getIO().to(memberId).emit("group-member-removed", {
      groupId,
      userId: memberId,
    });

    res.json({ message: "Member removed successfully", userId: memberId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to remove member" });
  }
});

// Get group messages
router.get("/:groupId/messages", authMiddleware, async (req, res) => {
  try {
    const groupId = String(req.params.groupId);
    const userId = res.locals.userId as string;

    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (!membership) {
      res.status(403).json({ message: "You are not a group member" });
      return;
    }

    const messages = await prisma.groupMessage.findMany({
      where: { groupId },
      include: {
        sender: {
          select: { id: true, name: true, avatarUrl: true },
        },
        replyTo: {
          include: {
            sender: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
        },
        reactions: {
          include: {
            user: {
              select: { id: true, name: true },
            },
          },
        },
        receipts: {
  include: {
    user: {
      select: {
        id: true,
        name: true,
        avatarUrl: true,
      },
    },
  },
},
      },
      orderBy: { createdAt: "asc" },
    });

    const deletions = await prisma.groupMessageDeletion.findMany({
      where: {
        userId,
        groupMessageId: { in: messages.map((message) => message.id) },
      },
      select: { groupMessageId: true },
    });

    const deletedIds = new Set(
      deletions.map((deletion) => deletion.groupMessageId)
    );

    const visibleMessages = messages
      .filter((message) => !deletedIds.has(message.id))
      .map((message) => ({
        ...message,
        content: message.deletedForEveryone
          ? "This message was deleted"
          : message.content,
        replyTo: message.replyTo
          ? {
              ...message.replyTo,
              content: message.replyTo.deletedForEveryone
                ? "This message was deleted"
                : message.replyTo.content,
            }
          : null,
      }));

    res.json(visibleMessages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to fetch group messages" });
  }
});

// Send group message (supports reply)
router.post("/:groupId/messages", authMiddleware, async (req, res) => {
  try {
    const groupId = String(req.params.groupId);
    const { content, replyToId } = req.body;
    const userId = res.locals.userId as string;

    if (!content?.trim()) {
      res.status(400).json({ message: "Message cannot be empty" });
      return;
    }

    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (!membership) {
      res.status(403).json({ message: "You are not a group member" });
      return;
    }

    if (replyToId) {
      const originalMessage = await prisma.groupMessage.findFirst({
        where: {
          id: replyToId,
          groupId,
          deletedForEveryone: false,
        },
      });

      if (!originalMessage) {
        res.status(400).json({ message: "Reply message not found" });
        return;
      }
    }


    const groupMembers = await prisma.groupMember.findMany({
  where: {
    groupId,
    userId: { not: userId },
  },
  select: {
    userId: true,
  },
});

    const message = await prisma.groupMessage.create({
      data: {
        content: content.trim(),
        groupId,
        senderId: userId,
        ...(replyToId ? { replyToId } : {}),
      },
      include: {
        sender: {
          select: { id: true, name: true, avatarUrl: true },
        },
        replyTo: {
          include: {
            sender: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
        },
        reactions: true,
      },
    });


    if (groupMembers.length > 0) {
  await prisma.groupMessageReceipt.createMany({
    data: groupMembers.map((member) => ({
      groupMessageId: message.id,
      userId: member.userId,
    })),
    skipDuplicates: true,
  });
}


const receipts = await prisma.groupMessageReceipt.findMany({
  where: { groupMessageId: message.id },
  include: {
    user: {
      select: {
        id: true,
        name: true,
        avatarUrl: true,
      },
    },
  },
});

const messageWithReceipts = {
  ...message,
  receipts,
};

    await prisma.group.update({
      where: { id: groupId },
      data: { updatedAt: new Date() },
    });

    getIO().to(`group:${groupId}`).emit(
  "receive-group-message",
  messageWithReceipts
);

    res.status(201).json({
      message: "Group message sent",
      data: messageWithReceipts,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to send group message" });
  }
});

// Edit group message (sender only)
router.patch(
  "/:groupId/messages/:messageId/edit",
  authMiddleware,
  async (req, res) => {
    try {
      const groupId = String(req.params.groupId);
      const messageId = String(req.params.messageId);
      const userId = res.locals.userId as string;
      const { content } = req.body;

      if (typeof content !== "string" || !content.trim()) {
        res.status(400).json({ message: "Message cannot be empty" });
        return;
      }

      const membership = await prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
      });

      if (!membership) {
        res.status(403).json({ message: "You are not a group member" });
        return;
      }

      const existingMessage = await prisma.groupMessage.findFirst({
        where: { id: messageId, groupId },
      });

      if (!existingMessage) {
        res.status(404).json({ message: "Message not found" });
        return;
      }

      if (existingMessage.senderId !== userId) {
        res.status(403).json({
          message: "You can only edit your own messages",
        });
        return;
      }

      if (existingMessage.deletedForEveryone) {
        res.status(400).json({
          message: "Deleted messages cannot be edited",
        });
        return;
      }

      const updatedMessage = await prisma.groupMessage.update({
        where: { id: messageId },
        data: {
          content: content.trim(),
          editedAt: new Date(),
        },
        include: {
          sender: {
            select: { id: true, name: true, avatarUrl: true },
          },
          replyTo: true,
          reactions: {
            include: {
              user: {
                select: { id: true, name: true },
              },
            },
          },
        },
      });

      getIO().to(`group:${groupId}`).emit("group-message-edited", {
        groupId,
        message: updatedMessage,
      });

      res.json({
        message: "Group message edited successfully",
        data: updatedMessage,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Unable to edit group message" });
    }
  }
);

// Add or remove reaction (one reaction per user per message)
router.post(
  "/:groupId/messages/:messageId/reactions",
  authMiddleware,
  async (req, res) => {
    try {
      const groupId = String(req.params.groupId);
      const messageId = String(req.params.messageId);
      const userId = res.locals.userId as string;
      const { emoji } = req.body;

      if (!allowedReactions.includes(emoji)) {
        res.status(400).json({ message: "Reaction is not supported" });
        return;
      }

      const membership = await prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
      });

      if (!membership) {
        res.status(403).json({ message: "You are not a group member" });
        return;
      }

      const message = await prisma.groupMessage.findFirst({
        where: { id: messageId, groupId },
      });

      if (!message) {
        res.status(404).json({ message: "Message not found" });
        return;
      }

      if (message.deletedForEveryone) {
        res.status(400).json({
          message: "Deleted messages cannot have reactions",
        });
        return;
      }

      const existingReaction = await prisma.groupMessageReaction.findUnique({
        where: {
          groupMessageId_userId: {
            groupMessageId: messageId,
            userId,
          },
        },
      });

      let action: "added" | "removed" | "updated";

      if (existingReaction?.emoji === emoji) {
        await prisma.groupMessageReaction.delete({
          where: {
            groupMessageId_userId: {
              groupMessageId: messageId,
              userId,
            },
          },
        });

        action = "removed";
      } else {
        await prisma.groupMessageReaction.upsert({
          where: {
            groupMessageId_userId: {
              groupMessageId: messageId,
              userId,
            },
          },
          create: {
            groupMessageId: messageId,
            userId,
            emoji,
          },
          update: { emoji },
        });

        action = existingReaction ? "updated" : "added";
      }

      const reactions = await prisma.groupMessageReaction.findMany({
        where: { groupMessageId: messageId },
        include: {
          user: {
            select: { id: true, name: true },
          },
        },
      });

      getIO().to(`group:${groupId}`).emit("group-message-reaction-updated", {
        groupId,
        messageId,
        reactions,
        action,
      });

      res.json({
        message: "Reaction updated successfully",
        messageId,
        reactions,
        action,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Unable to update reaction" });
    }
  }
);

// Delete group message for me
router.delete(
  "/:groupId/messages/:messageId/me",
  authMiddleware,
  async (req, res) => {
    try {
      const groupId = String(req.params.groupId);
      const messageId = String(req.params.messageId);
      const userId = res.locals.userId as string;

      const membership = await prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
      });

      if (!membership) {
        res.status(403).json({ message: "You are not a group member" });
        return;
      }

      const message = await prisma.groupMessage.findFirst({
        where: { id: messageId, groupId },
      });

      if (!message) {
        res.status(404).json({ message: "Message not found" });
        return;
      }

      await prisma.groupMessageDeletion.upsert({
        where: {
          groupMessageId_userId: { groupMessageId: messageId, userId },
        },
        create: { groupMessageId: messageId, userId },
        update: {},
      });

      getIO().to(userId).emit("group-message-deleted-for-me", {
        groupId,
        messageId,
      });

      res.json({ message: "Message deleted for you", messageId });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Unable to delete message" });
    }
  }
);

// Delete group message for everyone (sender or group admin)
router.delete(
  "/:groupId/messages/:messageId/everyone",
  authMiddleware,
  async (req, res) => {
    try {
      const groupId = String(req.params.groupId);
      const messageId = String(req.params.messageId);
      const userId = res.locals.userId as string;

      const [membership, message] = await Promise.all([
        prisma.groupMember.findUnique({
          where: { groupId_userId: { groupId, userId } },
        }),
        prisma.groupMessage.findFirst({
          where: { id: messageId, groupId },
        }),
      ]);

      if (!membership) {
        res.status(403).json({ message: "You are not a group member" });
        return;
      }

      if (!message) {
        res.status(404).json({ message: "Message not found" });
        return;
      }

      if (message.senderId !== userId && membership.role !== "ADMIN") {
        res.status(403).json({
          message: "Only the sender or a group admin can delete this message",
        });
        return;
      }

      await prisma.groupMessage.update({
        where: { id: messageId },
        data: {
          deletedForEveryone: true,
          deletedAt: new Date(),
        },
      });

      getIO().to(`group:${groupId}`).emit(
        "group-message-deleted-for-everyone",
        {
          groupId,
          messageId,
        }
      );

      res.json({ message: "Message deleted for everyone", messageId });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Unable to delete message" });
    }
  }
);



// ==========================================
// UPLOAD GROUP CHAT MEDIA
// ==========================================

router.post(
  "/:groupId/messages/media",
  authMiddleware,

  // Check membership before accepting the upload
  async (req, res, next) => {
    try {
      const groupId = String(req.params.groupId);
      const userId = res.locals.userId as string;

      const membership = await prisma.groupMember.findUnique({
        where: {
          groupId_userId: { groupId, userId },
        },
      });

      if (!membership) {
        res.status(403).json({
          message: "You are not a group member",
        });
        return;
      }

      next();
    } catch (error) {
      console.error("Group media membership error:", error);
      res.status(500).json({
        message: "Unable to verify group membership",
      });
    }
  },

  // Upload file
  (req, res, next) => {
    chatMediaUpload.single("file")(req, res, (error) => {
      if (error) {
        res.status(400).json({
          message: error.message || "File upload failed",
        });
        return;
      }

      next();
    });
  },

  async (req, res) => {
    try {
      const groupId = String(req.params.groupId);
      const userId = res.locals.userId as string;
      const replyToId = req.body.replyToId as string | undefined;

      const content =
        typeof req.body.content === "string"
          ? req.body.content.trim()
          : "";

      const file = req.file;

      if (!file) {
        res.status(400).json({
          message: "Please select a file",
        });
        return;
      }

      // Validate reply message
      if (replyToId) {
        const originalMessage = await prisma.groupMessage.findFirst({
          where: {
            id: replyToId,
            groupId,
            deletedForEveryone: false,
          },
        });

        if (!originalMessage) {
          fs.unlink(file.path, () => {});
          res.status(400).json({
            message: "Reply message not found",
          });
          return;
        }
      }
const mediaType = file.mimetype.startsWith("image/")
  ? "image"
  : file.mimetype.startsWith("video/")
    ? "video"
    : file.mimetype.startsWith("audio/")
      ? "audio"
      : "document";

      const groupMembers = await prisma.groupMember.findMany({
  where: {
    groupId,
    userId: { not: userId },
  },
  select: {
    userId: true,
  },
});

      const message = await prisma.groupMessage.create({
        data: {
          content: content || file.originalname,
          groupId,
          senderId: userId,
          mediaUrl: `/uploads/chat-media/${file.filename}`,
          mediaType,
          fileName: file.originalname,
          fileSize: file.size,
          mimeType: file.mimetype,
          ...(replyToId ? { replyToId } : {}),
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
          replyTo: {
            include: {
              sender: {
                select: {
                  id: true,
                  name: true,
                  avatarUrl: true,
                },
              },
            },
          },
          reactions: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      if (groupMembers.length > 0) {
  await prisma.groupMessageReceipt.createMany({
    data: groupMembers.map((member) => ({
      groupMessageId: message.id,
      userId: member.userId,
    })),
    skipDuplicates: true,
  });
}

const receipts = await prisma.groupMessageReceipt.findMany({
  where: { groupMessageId: message.id },
  include: {
    user: {
      select: {
        id: true,
        name: true,
        avatarUrl: true,
      },
    },
  },
});

const messageWithReceipts = {
  ...message,
  receipts,
};

      await prisma.group.update({
        where: { id: groupId },
        data: { updatedAt: new Date() },
      });
getIO()
  .to(`group:${groupId}`)
  .emit("receive-group-message", messageWithReceipts);

      res.status(201).json({
        message: "Group media sent successfully",
        data: messageWithReceipts,
      });
    } catch (error) {
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }

      console.error("Group media upload error:", error);

      res.status(500).json({
        message: "Failed to upload group media",
      });
    }
  }
);

// Mark group message as delivered
router.post(
  "/:groupId/messages/:messageId/delivered",
  authMiddleware,
  async (req, res) => {
    try {
      const groupId = String(req.params.groupId);
      const messageId = String(req.params.messageId);
      const userId = res.locals.userId as string;

      const membership = await prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId } },
      });

      if (!membership) {
        res.status(403).json({
          message: "You are not a group member",
        });
        return;
      }

      const message = await prisma.groupMessage.findFirst({
        where: { id: messageId, groupId },
        select: { id: true, senderId: true },
      });

      if (!message || message.senderId === userId) {
        res.status(404).json({ message: "Message not found" });
        return;
      }

      const now = new Date();

      let receipt = await prisma.groupMessageReceipt.findUnique({
        where: {
          groupMessageId_userId: {
            groupMessageId: messageId,
            userId,
          },
        },
      });

      if (!receipt) {
        receipt = await prisma.groupMessageReceipt.create({
          data: {
            groupMessageId: messageId,
            userId,
            deliveredAt: now,
          },
        });
      } else if (!receipt.deliveredAt) {
        receipt = await prisma.groupMessageReceipt.update({
          where: {
            groupMessageId_userId: {
              groupMessageId: messageId,
              userId,
            },
          },
          data: {
            deliveredAt: now,
          },
        });
      }

      const receiptWithUser =
        await prisma.groupMessageReceipt.findUnique({
          where: {
            groupMessageId_userId: {
              groupMessageId: messageId,
              userId,
            },
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
        });

      if (!receiptWithUser) {
        res.status(500).json({
          message: "Unable to create delivery receipt",
        });
        return;
      }

      getIO().to(`group:${groupId}`).emit(
        "group-message-receipt-updated",
        {
          groupId,
          messageId,
          receipt: receiptWithUser,
        }
      );

      res.json({
        message: "Message delivered",
        receipt: receiptWithUser,
      });
    } catch (error) {
      console.error("Group message delivered error:", error);
      res.status(500).json({
        message: "Unable to update delivery status",
      });
    }
  }
);

// Mark group message as read
router.post(
  "/:groupId/messages/:messageId/read",
  authMiddleware,
  async (req, res) => {
    try {
      const groupId = String(req.params.groupId);
      const messageId = String(req.params.messageId);
      const userId = res.locals.userId as string;

      const membership = await prisma.groupMember.findUnique({
        where: {
          groupId_userId: { groupId, userId },
        },
      });

      if (!membership) {
        res.status(403).json({ message: "You are not a group member" });
        return;
      }

      const message = await prisma.groupMessage.findFirst({
        where: { id: messageId, groupId },
        select: { id: true, senderId: true },
      });

      if (!message || message.senderId === userId) {
        res.status(404).json({ message: "Message not found" });
        return;
      }

      const now = new Date();

      const existingReceipt =
        await prisma.groupMessageReceipt.findUnique({
          where: {
            groupMessageId_userId: {
              groupMessageId: messageId,
              userId,
            },
          },
        });

      let receipt;

      if (existingReceipt) {
        await prisma.groupMessageReceipt.updateMany({
          where: {
            groupMessageId: messageId,
            userId,
            readAt: null,
          },
          data: {
            deliveredAt: now,
            readAt: now,
          },
        });

        receipt = await prisma.groupMessageReceipt.findUnique({
          where: {
            groupMessageId_userId: {
              groupMessageId: messageId,
              userId,
            },
          },
          include: {
            user: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
        });
      } else {
        receipt = await prisma.groupMessageReceipt.create({
          data: {
            groupMessageId: messageId,
            userId,
            deliveredAt: now,
            readAt: now,
          },
          include: {
            user: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
        });
      }

      if (!receipt) {
        res.status(404).json({ message: "Receipt could not be created" });
        return;
      }

      getIO()
        .to(`group:${groupId}`)
        .emit("group-message-receipt-updated", {
          groupId,
          messageId,
          receipt,
        });

      res.json({ message: "Message read", receipt });
    } catch (error) {
      console.error("Group message read error:", error);
      res.status(500).json({ message: "Unable to update read status" });
    }
  }
);

export default router;
