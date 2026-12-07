import fs from "fs";
import express, { Request, Response } from "express";
import prisma from "../lib/prisma";
import authMiddleware from "../middleware/auth.middleware";
import { getIO } from "../lib/socket";
import chatMediaUpload from "../middleware/chatMedia.middleware";

const router = express.Router();

const ALLOWED_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];


// ==========================================
// UPLOAD PERSONAL CHAT MEDIA
// ==========================================

router.post(
  "/media",
  authMiddleware,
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
   async (req: Request, res: Response) => {
    const file = req.file;

    const cleanupUploadedFile = () => {
      if (!file?.path) return;

      try {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      } catch (cleanupError) {
        console.error("Uploaded file cleanup error:", cleanupError);
      }
    };

    try {
      const senderId = res.locals.userId as string;
      const receiverId = req.body.receiverId as string;
      const replyToId = req.body.replyToId as string | undefined;
      const content =
        typeof req.body.content === "string"
          ? req.body.content.trim()
          : "";

     
      if (!file) {
        res.status(400).json({
          message: "Please select a file",
        });
        return;
      }

      if (!receiverId || senderId === receiverId) {
        cleanupUploadedFile();
        res.status(400).json({
          message: "Invalid receiver",
        });
        return;
      }

      const receiver = await prisma.user.findUnique({
        where: { id: receiverId },
        select: { id: true },
      });

     if (!receiver) {
  cleanupUploadedFile();
  

  res.status(404).json({
    message: "Receiver not found",
  });
  return;
}

      if (replyToId) {
        const parentMessage = await prisma.message.findUnique({
          where: { id: replyToId },
        });

        if (
          !parentMessage ||
          parentMessage.deletedForEveryone ||
          !(
            (parentMessage.senderId === senderId &&
              parentMessage.receiverId === receiverId) ||
            (parentMessage.senderId === receiverId &&
              parentMessage.receiverId === senderId)
          )
               ) {
          cleanupUploadedFile();

          res.status(400).json({
            message: "Invalid reply message",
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

      const message = await prisma.message.create({
        data: {
          senderId,
          receiverId,
          content: content || file.originalname,
          mediaUrl: `/uploads/chat-media/${file.filename}`,
          mediaType,
          fileName: file.originalname,
          fileSize: file.size,
          mimeType: file.mimetype,
          ...(replyToId ? { replyToId } : {}),
        },
        include: {
          replyTo: {
            select: {
              id: true,
              content: true,
              senderId: true,
              deletedForEveryone: true,
            },
          },
          reactions: true,
        },
      });

      getIO().to(receiverId).emit("receive-message", message);
      getIO().to(senderId).emit("receive-message", message);

      res.status(201).json({
        message: "Media sent successfully",
        data: message,
      });
   } catch (error) {
  cleanupUploadedFile();

  console.error("Personal media upload error:", error);

  res.status(500).json({
    message: "Failed to upload media",
  });
}
  }
);

// ==========================================
// SEND PERSONAL MESSAGE (WITH REPLY SUPPORT)
// ==========================================

router.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const senderId = res.locals.userId as string;
    const receiverId = req.body.receiverId as string;
    const content = req.body.content as string;
    const replyToId = req.body.replyToId as string | undefined;

    if (
      !receiverId ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      res.status(400).json({
        message: "Receiver and message content are required",
      });
      return;
    }

    if (content.trim().length > 10000) {
      res.status(400).json({
        message: "Message is too long",
      });
      return;
    }

    if (senderId === receiverId) {
      res.status(400).json({
        message: "You cannot send a message to yourself",
      });
      return;
    }

    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true },
    });

    if (!receiver) {
      res.status(404).json({
        message: "Receiver not found",
      });
      return;
    }

    if (replyToId) {
      const parentMessage = await prisma.message.findUnique({
        where: { id: replyToId },
      });

      if (
        !parentMessage ||
        parentMessage.deletedForEveryone ||
        !(
          (parentMessage.senderId === senderId &&
            parentMessage.receiverId === receiverId) ||
          (parentMessage.senderId === receiverId &&
            parentMessage.receiverId === senderId)
        )
      ) {
        res.status(400).json({
          message: "Invalid reply message",
        });
        return;
      }
    }

    const message = await prisma.message.create({
      data: {
        senderId,
        receiverId,
        content: content.trim(),
        ...(replyToId ? { replyToId } : {}),
      },
      include: {
        replyTo: {
          select: {
            id: true,
            content: true,
            senderId: true,
            deletedForEveryone: true,
          },
        },
        reactions: true,
      },
    });

    getIO().to(receiverId).emit("receive-message", message);
getIO().to(senderId).emit("receive-message", message);
    res.status(201).json({
      message: "Message sent successfully",
      data: message,
    });
  } catch (error) {
    console.error("Send message error:", error);

    res.status(500).json({
      message: "Failed to send message",
    });
  }
});

// ==========================================
// GET CONVERSATION
// ==========================================

router.get(
  "/:userId",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const currentUserId = res.locals.userId as string;
      const otherUserId = req.params.userId as string;

      const messages = await prisma.message.findMany({
        where: {
          OR: [
            {
              senderId: currentUserId,
              receiverId: otherUserId,
            },
            {
              senderId: otherUserId,
              receiverId: currentUserId,
            },
          ],
        },
        include: {
          replyTo: {
            select: {
              id: true,
              content: true,
              senderId: true,
              deletedForEveryone: true,
            },
          },
          reactions: true,
        },
        orderBy: {
          createdAt: "asc",
        },
      });

      const deletedMessages = await prisma.messageDeletion.findMany({
        where: {
          userId: currentUserId,
          messageId: {
            in: messages.map((message) => message.id),
          },
        },
        select: {
          messageId: true,
        },
      });

      const deletedIds = new Set(
        deletedMessages.map((item) => item.messageId)
      );

      const incomingUndelivered = messages.filter(
        (message) =>
          message.senderId === otherUserId &&
          message.receiverId === currentUserId &&
          !message.deliveredAt &&
          !message.deletedForEveryone
      );

      if (incomingUndelivered.length > 0) {
        const deliveredAt = new Date();

        await prisma.message.updateMany({
          where: {
            id: {
              in: incomingUndelivered.map((message) => message.id),
            },
            receiverId: currentUserId,
            deliveredAt: null,
          },
          data: {
            deliveredAt,
          },
        });

        for (const message of incomingUndelivered) {
          getIO().to(message.senderId).emit("message-delivered", {
            messageId: message.id,
            deliveredAt,
          });
        }
      }

      const updatedMessages =
        incomingUndelivered.length > 0
          ? await prisma.message.findMany({
              where: {
                id: {
                  in: messages.map((message) => message.id),
                },
              },
              include: {
                replyTo: {
                  select: {
                    id: true,
                    content: true,
                    senderId: true,
                    deletedForEveryone: true,
                  },
                },
                reactions: true,
              },
            })
          : messages;

      const updatedMessageMap = new Map(
        updatedMessages.map((message) => [message.id, message])
      );

      const visibleMessages = messages
        .filter((message) => !deletedIds.has(message.id))
        .map((message) => {
          const updatedMessage =
            updatedMessageMap.get(message.id) || message;

          return {
            ...updatedMessage,
            content: updatedMessage.deletedForEveryone
              ? "This message was deleted"
              : updatedMessage.content,
            replyTo: updatedMessage.replyTo
              ? {
                  ...updatedMessage.replyTo,
                  content: updatedMessage.replyTo.deletedForEveryone
                    ? "This message was deleted"
                    : updatedMessage.replyTo.content,
                }
              : null,
          };
        });

      res.status(200).json(visibleMessages);
    } catch (error) {
      console.error("Get messages error:", error);

      res.status(500).json({
        message: "Failed to fetch messages",
      });
    }
  }
);

// ==========================================
// EDIT PERSONAL MESSAGE
// ==========================================

router.patch(
  "/:messageId/edit",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const currentUserId = res.locals.userId as string;
      const messageId = req.params.messageId as string;
      const content = req.body.content as string;

      if (
        typeof content !== "string" ||
        !content.trim()
      ) {
        res.status(400).json({
          message: "Message content is required",
        });
        return;
      }

      if (content.trim().length > 10000) {
        res.status(400).json({
          message: "Message is too long",
        });
        return;
      }

      const message = await prisma.message.findUnique({
        where: { id: messageId },
      });

      if (!message) {
        res.status(404).json({
          message: "Message not found",
        });
        return;
      }

      if (message.senderId !== currentUserId) {
        res.status(403).json({
          message: "Only the sender can edit this message",
        });
        return;
      }

      if (message.deletedForEveryone) {
        res.status(400).json({
          message: "Deleted messages cannot be edited",
        });
        return;
      }

      const updatedMessage = await prisma.message.update({
        where: { id: messageId },
        data: {
          content: content.trim(),
          editedAt: new Date(),
        },
        include: {
          replyTo: {
            select: {
              id: true,
              content: true,
              senderId: true,
              deletedForEveryone: true,
            },
          },
          reactions: true,
        },
      });

      const payload = {
        message: updatedMessage,
      };

      getIO()
        .to(message.senderId)
        .emit("message-edited", payload);

      getIO()
        .to(message.receiverId)
        .emit("message-edited", payload);

      res.status(200).json({
        message: "Message edited successfully",
        data: updatedMessage,
      });
    } catch (error) {
      console.error("Edit message error:", error);

      res.status(500).json({
        message: "Failed to edit message",
      });
    }
  }
);

// ==========================================
// ADD / CHANGE / REMOVE PERSONAL REACTION
// ==========================================

router.post(
  "/:messageId/reactions",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const currentUserId = res.locals.userId as string;
      const messageId = req.params.messageId as string;
      const emoji = req.body.emoji as string;

      if (
        typeof emoji !== "string" ||
        !ALLOWED_REACTIONS.includes(emoji)
      ) {
        res.status(400).json({
          message: "Invalid reaction emoji",
        });
        return;
      }

      const message = await prisma.message.findUnique({
        where: { id: messageId },
      });

      if (!message) {
        res.status(404).json({
          message: "Message not found",
        });
        return;
      }

      if (
        message.senderId !== currentUserId &&
        message.receiverId !== currentUserId
      ) {
        res.status(403).json({
          message: "You cannot react to this message",
        });
        return;
      }

      if (message.deletedForEveryone) {
        res.status(400).json({
          message: "Deleted messages cannot have reactions",
        });
        return;
      }

      const existingReaction =
        await prisma.messageReaction.findUnique({
          where: {
            messageId_userId: {
              messageId,
              userId: currentUserId,
            },
          },
        });

      let action: "added" | "changed" | "removed";
      let reaction = null;

      if (existingReaction?.emoji === emoji) {
        await prisma.messageReaction.delete({
          where: {
            messageId_userId: {
              messageId,
              userId: currentUserId,
            },
          },
        });

        action = "removed";
      } else {
        reaction = await prisma.messageReaction.upsert({
          where: {
            messageId_userId: {
              messageId,
              userId: currentUserId,
            },
          },
          update: { emoji },
          create: {
            messageId,
            userId: currentUserId,
            emoji,
          },
        });

        action = existingReaction ? "changed" : "added";
      }

      const reactions = await prisma.messageReaction.findMany({
        where: { messageId },
      });

      const payload = {
        messageId,
        reactions,
        action,
      };

      getIO()
        .to(message.senderId)
        .emit("message-reaction-updated", payload);

      getIO()
        .to(message.receiverId)
        .emit("message-reaction-updated", payload);

      res.status(200).json({
        message: `Reaction ${action} successfully`,
        data: {
          reaction,
          reactions,
          action,
        },
      });
    } catch (error) {
      console.error("Personal reaction error:", error);

      res.status(500).json({
        message: "Failed to update reaction",
      });
    }
  }
);

// ==========================================
// MARK MESSAGE AS DELIVERED
// ==========================================

router.patch(
  "/:messageId/delivered",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const currentUserId = res.locals.userId as string;
      const messageId = req.params.messageId as string;

      const message = await prisma.message.findUnique({
        where: { id: messageId },
      });

      if (!message) {
        res.status(404).json({
          message: "Message not found",
        });
        return;
      }

      if (message.receiverId !== currentUserId) {
        res.status(403).json({
          message: "You cannot update this delivery status",
        });
        return;
      }

      if (message.deletedForEveryone) {
        res.status(400).json({
          message: "Deleted messages cannot be marked as delivered",
        });
        return;
      }

      let deliveredAt = message.deliveredAt;

      if (!deliveredAt) {
        deliveredAt = new Date();

        await prisma.message.updateMany({
          where: {
            id: messageId,
            receiverId: currentUserId,
            deliveredAt: null,
          },
          data: { deliveredAt },
        });
      }

      const payload = {
        messageId,
        deliveredAt,
      };

      getIO().to(message.senderId).emit(
        "message-delivered",
        payload
      );

      res.status(200).json({
        message: "Message marked as delivered",
        data: payload,
      });
    } catch (error) {
      console.error("Mark delivered error:", error);

      res.status(500).json({
        message: "Failed to update delivery status",
      });
    }
  }
);

// ==========================================
// MARK MESSAGE AS READ
// ==========================================

router.patch(
  "/:messageId/read",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const currentUserId = res.locals.userId as string;
      const messageId = req.params.messageId as string;

      const message = await prisma.message.findUnique({
        where: { id: messageId },
      });

      if (!message) {
        res.status(404).json({
          message: "Message not found",
        });
        return;
      }

      if (message.receiverId !== currentUserId) {
        res.status(403).json({
          message: "You cannot update this read status",
        });
        return;
      }

      if (message.deletedForEveryone) {
        res.status(400).json({
          message: "Deleted messages cannot be marked as read",
        });
        return;
      }

      const now = new Date();

      await prisma.message.updateMany({
        where: {
          id: messageId,
          receiverId: currentUserId,
          readAt: null,
        },
        data: {
          deliveredAt: message.deliveredAt || now,
          readAt: now,
        },
      });

      const updatedMessage = await prisma.message.findUnique({
        where: { id: messageId },
      });

      if (!updatedMessage) {
        res.status(404).json({
          message: "Message not found",
        });
        return;
      }

      const payload = {
        messageId,
        deliveredAt: updatedMessage.deliveredAt,
        readAt: updatedMessage.readAt,
      };

      getIO().to(message.senderId).emit(
        "message-read",
        payload
      );

      res.status(200).json({
        message: "Message marked as read",
        data: payload,
      });
    } catch (error) {
      console.error("Mark read error:", error);

      res.status(500).json({
        message: "Failed to update read status",
      });
    }
  }
);

// ==========================================
// DELETE MESSAGE FOR ME
// ==========================================

router.delete(
  "/:messageId/me",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const currentUserId = res.locals.userId as string;
      const messageId = req.params.messageId as string;

      const message = await prisma.message.findUnique({
        where: { id: messageId },
      });

      if (!message) {
        res.status(404).json({
          message: "Message not found",
        });
        return;
      }

      if (
        message.senderId !== currentUserId &&
        message.receiverId !== currentUserId
      ) {
        res.status(403).json({
          message: "You cannot delete this message",
        });
        return;
      }

      await prisma.messageDeletion.upsert({
        where: {
          messageId_userId: {
            messageId,
            userId: currentUserId,
          },
        },
        update: {},
        create: {
          messageId,
          userId: currentUserId,
        },
      });

      getIO().to(currentUserId).emit(
        "message-deleted-for-me",
        { messageId }
      );

      res.status(200).json({
        message: "Message deleted for you",
        messageId,
      });
    } catch (error) {
      console.error("Delete message for me error:", error);

      res.status(500).json({
        message: "Failed to delete message",
      });
    }
  }
);

// ==========================================
// DELETE MESSAGE FOR EVERYONE
// ==========================================

router.delete(
  "/:messageId/everyone",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const currentUserId = res.locals.userId as string;
      const messageId = req.params.messageId as string;

      const message = await prisma.message.findUnique({
        where: { id: messageId },
      });

      if (!message) {
        res.status(404).json({
          message: "Message not found",
        });
        return;
      }

      if (message.senderId !== currentUserId) {
        res.status(403).json({
          message: "Only the sender can delete this message for everyone",
        });
        return;
      }

      if (!message.deletedForEveryone) {
        await prisma.message.update({
          where: { id: messageId },
          data: {
            deletedForEveryone: true,
            deletedAt: new Date(),
          },
        });
      }

      const payload = {
        messageId,
        senderId: message.senderId,
        receiverId: message.receiverId,
      };

      getIO()
        .to(message.senderId)
        .emit("message-deleted-for-everyone", payload);

      getIO()
        .to(message.receiverId)
        .emit("message-deleted-for-everyone", payload);

      res.status(200).json({
        message: "Message deleted for everyone",
        messageId,
      });
    } catch (error) {
      console.error("Delete message for everyone error:", error);

      res.status(500).json({
        message: "Failed to delete message",
      });
    }
  }
);

export default router;
