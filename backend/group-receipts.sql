CREATE TABLE IF NOT EXISTS "GroupMessageReceipt" (
  "id" TEXT NOT NULL,
  "groupMessageId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "deliveredAt" TIMESTAMP(3),
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "GroupMessageReceipt_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "GroupMessageReceipt_groupMessageId_fkey"
    FOREIGN KEY ("groupMessageId")
    REFERENCES "GroupMessage"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "GroupMessageReceipt_userId_fkey"
    FOREIGN KEY ("userId")
    REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "GroupMessageReceipt_groupMessageId_userId_key"
ON "GroupMessageReceipt"("groupMessageId", "userId");

CREATE INDEX IF NOT EXISTS "GroupMessageReceipt_userId_idx"
ON "GroupMessageReceipt"("userId");

CREATE INDEX IF NOT EXISTS "GroupMessageReceipt_groupMessageId_idx"
ON "GroupMessageReceipt"("groupMessageId");
