
import { Router, Request, Response } from "express";
import prisma from "../lib/prisma";
import authMiddleware from "../middleware/auth.middleware";

const router = Router();

// GET: Current user's call history
router.get("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = res.locals.userId;

    const calls = await prisma.callParticipant.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      include: {
        callSession: {
          include: {
            caller: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
            receiver: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
            group: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
            participants: {
              where: {
                deletedAt: null,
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
            },
          },
        },
      },
      orderBy: {
        callSession: {
          startedAt: "desc",
        },
      },
    });

    const history = calls.map((participant) => ({
      id: participant.callSession.id,
      scope: participant.callSession.scope,
      type: participant.callSession.type,
      status: participant.status,
      callStatus: participant.callSession.status,
      callerId: participant.callSession.callerId,
      receiverId: participant.callSession.receiverId,
      groupId: participant.callSession.groupId,
      caller: participant.callSession.caller,
      receiver: participant.callSession.receiver,
      group: participant.callSession.group,
      participants: participant.callSession.participants.map((item) => ({
        id: item.user.id,
        name: item.user.name,
        avatarUrl: item.user.avatarUrl,
        status: item.status,
      })),
      startedAt: participant.callSession.startedAt,
      connectedAt: participant.callSession.connectedAt,
      endedAt: participant.callSession.endedAt,
      durationSeconds: participant.callSession.durationSeconds,
    }));

    return res.json(history);
  } catch (error) {
    console.error("Get call history error:", error);
    return res.status(500).json({
      message: "Failed to fetch call history",
    });
  }
});

// DELETE: Hide a call from current user's history only
router.delete(
  "/:callId",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const userId = res.locals.userId;
      const callId = String(req.params.callId);

      const result = await prisma.callParticipant.updateMany({
        where: {
          callSessionId: callId,
          userId,
          deletedAt: null,
        },
        data: {
          deletedAt: new Date(),
        },
      });

      if (result.count === 0) {
        return res.status(404).json({
          message: "Call history not found",
        });
      }

      return res.json({
        message: "Call removed from your history",
      });
    } catch (error) {
      console.error("Delete call history error:", error);
      return res.status(500).json({
        message: "Failed to delete call history",
      });
    }
  }
);

export default router;
