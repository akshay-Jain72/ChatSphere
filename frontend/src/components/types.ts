
export type User = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  lastSeen: string | null;
  avatarUrl: string | null;
};

export type Chat = {
  id: string;
  name: string;
  avatar: string;
  email: string;
  online: boolean;
  lastSeen: string | null;
  avatarUrl: string | null;
  lastMessage: string;
  time: string;
};

export type ReactionUser = {
  id: string;
  name: string;
};

export type MessageReaction = {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  createdAt: string;
  user?: ReactionUser;
};

export type GroupMessageReaction = {
  id: string;
  groupMessageId: string;
  userId: string;
  emoji: string;
  createdAt: string;
  user?: ReactionUser;
};

export type GroupMessageReceipt = {
  id: string;
  groupMessageId: string;
  userId: string;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
};

export type Message = {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  createdAt: string;
  deliveredAt?: string | null;
  readAt?: string | null;
  deletedForEveryone: boolean;
  deletedAt?: string | null;
  editedAt?: string | null;
  replyToId?: string | null;
  replyTo?: Message | null;
  reactions?: MessageReaction[];

  // Media attachments
  mediaUrl?: string | null;
  mediaType?: "image" | "video" | "audio" | "document" | null;
  fileName?: string | null;
  fileSize?: number | null;
  mimeType?: string | null;
};

export type GroupMessage = {
  id: string;
  content: string;
  senderId: string;
  groupId: string;
  createdAt: string;
  deletedForEveryone: boolean;
  deletedAt?: string | null;
  editedAt?: string | null;
  replyToId?: string | null;
  replyTo?: GroupMessage | null;
  reactions?: GroupMessageReaction[];
  receipts?: GroupMessageReceipt[];

  // Media attachments
  mediaUrl?: string | null;
  mediaType?: "image" | "video" | "audio" | "document" | null;
  fileName?: string | null;
  fileSize?: number | null;
  mimeType?: string | null;
};

export type Group = {
  id: string;
  name: string;
  description: string | null;
  avatarUrl: string | null;
  createdById: string;
  members: {
    id: string;
    userId: string;
    role: string;
    user: {
      id: string;
      name: string;
      email: string;
      avatarUrl: string | null;
    };
  }[];
  messages: {
    id: string;
    content: string;
    senderId: string;
    createdAt: string;
    editedAt?: string | null;
    replyToId?: string | null;
    deletedForEveryone?: boolean;
    reactions?: GroupMessageReaction[];

    // Media attachments
    mediaUrl?: string | null;
    mediaType?: "image" | "video" | "audio" | "document" | null;
    fileName?: string | null;
    fileSize?: number | null;
    mimeType?: string | null;
  }[];
};
