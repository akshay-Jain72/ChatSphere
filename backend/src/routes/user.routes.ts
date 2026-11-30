
import express from "express";
import prisma from "../lib/prisma";
import authMiddleware from "../middleware/auth.middleware";
import upload from "../middleware/upload.middleware";

const router = express.Router();

// Get all users except logged-in user
router.get("/", authMiddleware, async (req, res) => {
  try {
    const currentUserId = res.locals.userId;

    const users = await prisma.user.findMany({
      where: {
        id: {
          not: currentUserId,
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        lastSeen: true,
        avatarUrl: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch users",
    });
  }
});

// Upload profile picture
router.post(
  "/avatar",
  authMiddleware,
  upload.single("avatar"),
  async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({
          message: "Please select an image",
        });
        return;
      }

      const userId = res.locals.userId;
      const avatarUrl = `/uploads/${req.file.filename}`;

      const user = await prisma.user.update({
        where: { id: userId },
        data: { avatarUrl },
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      });

      res.json({
        message: "Profile picture uploaded successfully",
        user,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        message: "Profile picture upload failed",
      });
    }
  }
);

export default router;
