"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import { apiRequest, apiUpload } from "@/lib/api";
import socket from "@/lib/socket";

import ChatSidebar from "@/components/sidebar/ChatSidebar";
import PersonalChat from "@/components/chat/PersonalChat";
import GroupChat from "@/components/chat/GroupChat";
import AudioCall from "@/components/call/AudioCall";
import VideoCall from "@/components/call/VideoCall";

import CreateGroupModal from "@/components/modals/CreateGroupModal";
import AddMemberModal from "@/components/modals/AddMemberModal";
import ManageMembersModal from "@/components/modals/ManageMembersModal";

import type {
  User,
  Chat,
  Message,
  GroupMessage,
  Group,
} from "@/components/types";

export default function ChatPage() {
  const router = useRouter();

  // -----------------------------
  // Main states
  // -----------------------------

  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [chats, setChats] = useState<Chat[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);

  const [message, setMessage] = useState("");
  const [groupMessage, setGroupMessage] = useState("");

  const [search, setSearch] = useState("");
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [unreadChats, setUnreadChats] = useState<Record<string, number>>({});
const [unreadGroups, setUnreadGroups] = useState<Record<string, number>>({});
  const [typingUserId, setTypingUserId] = useState<string | null>(null);

  // -----------------------------
  // Loading and errors
  // -----------------------------

  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [avatarUploading, setAvatarUploading] = useState(false);
  const [groupAvatarUploading, setGroupAvatarUploading] = useState(false);

  const [creatingGroup, setCreatingGroup] = useState(false);
  const [addingMember, setAddingMember] = useState<string | null>(null);
  const [processingMemberId, setProcessingMemberId] = useState<string | null>(
    null
  );

  // -----------------------------
  // Modal states
  // -----------------------------

  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showManageMembers, setShowManageMembers] = useState(false);

  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const [addMemberSearch, setAddMemberSearch] = useState("");

  const [openDeleteMenu, setOpenDeleteMenu] = useState<string | null>(null);

  // -----------------------------
  // Refs
  // -----------------------------

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const groupAvatarInputRef = useRef<HTMLInputElement>(null);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentUserId = currentUser?.id ?? "";
  const currentAvatarUrl = currentUser?.avatarUrl ?? null;

  const processingGroupReceiptsRef = useRef<Set<string>>(new Set());

  const updateGroupReceiptInState = (
    messageId: string,
    receipt: NonNullable<GroupMessage["receipts"]>[number]
  ) => {
    setGroupMessages((previous) =>
      previous.map((item) =>
        item.id === messageId
          ? {
              ...item,
              receipts: [
                ...(item.receipts ?? []).filter(
                  (existing) => existing.userId !== receipt.userId
                ),
                receipt,
              ],
            }
          : item
      )
    );
  };

  const markGroupMessageRead = async (
    groupId: string,
    groupMessage: GroupMessage
  ) => {
    if (
      !currentUserId ||
      groupMessage.senderId === currentUserId
    ) {
      return;
    }

    const receiptKey = `${groupId}:${groupMessage.id}`;

    if (processingGroupReceiptsRef.current.has(receiptKey)) {
      return;
    }

    processingGroupReceiptsRef.current.add(receiptKey);

    try {
      const existingReceipt = groupMessage.receipts?.find(
        (receipt) => receipt.userId === currentUserId
      );

      if (existingReceipt?.readAt) return;

      if (!existingReceipt?.deliveredAt) {
        const deliveredResponse = await apiRequest(
          `/groups/${groupId}/messages/${groupMessage.id}/delivered`,
          { method: "POST" }
        );

        const deliveredReceipt =
          deliveredResponse.receipt ??
          deliveredResponse.data?.receipt;

        if (deliveredReceipt) {
          updateGroupReceiptInState(
            groupMessage.id,
            deliveredReceipt
          );
        }
      }

      const readResponse = await apiRequest(
        `/groups/${groupId}/messages/${groupMessage.id}/read`,
        { method: "POST" }
      );

      const readReceipt =
        readResponse.receipt ??
        readResponse.data?.receipt;

      if (readReceipt) {
        updateGroupReceiptInState(
          groupMessage.id,
          readReceipt
        );
      }
    } catch (err) {
      console.error("Group message receipt update failed:", err);
    } finally {
      processingGroupReceiptsRef.current.delete(receiptKey);
    }
  };

  // -----------------------------
  // Helper functions
  // -----------------------------

  const updateGroupInState = useCallback(
    (updatedGroup: Group) => {
      setGroups((previous) =>
        previous.map((group) =>
          group.id === updatedGroup.id ? updatedGroup : group
        )
      );

      setSelectedGroup((previous) =>
        previous?.id === updatedGroup.id ? updatedGroup : previous
      );
    },
    []
  );

  const getSenderName = (senderId: string) => {
    return (
      selectedGroup?.members.find(
        (member) => member.userId === senderId
      )?.user.name ?? "Member"
    );
  };

  const filteredChats = chats.filter((chat) =>
    chat.name.toLowerCase().includes(search.toLowerCase())
  );

  const availableGroupUsers = chats.filter(
    (chat) =>
      !selectedGroup?.members.some(
        (member) => member.userId === chat.id
      )
  );

  // -----------------------------
  // Load logged-in user
  // -----------------------------

 
useEffect(() => {
  let cancelled = false;

  const initializeUser = async () => {
    // Let the effect finish before updating React state.
    await Promise.resolve();

    if (cancelled) return;

    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!token || !savedUser) {
      router.replace("/login");
      return;
    }

    try {
      const parsedUser = JSON.parse(savedUser) as User;

      if (!cancelled) {
        setCurrentUser(parsedUser);
      }
    } catch {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      router.replace("/login");
    }
  };

  void initializeUser();

  return () => {
    cancelled = true;
  };
}, [router]);

  // -----------------------------
  // Fetch users and groups
  // -----------------------------

  
useEffect(() => {
  if (!currentUserId) return;

  let cancelled = false;

  const fetchInitialData = async () => {
    try {
      const [usersData, groupsData] = await Promise.all([
        apiRequest("/users"),
        apiRequest("/groups"),
      ]);

      if (cancelled) return;

      const formattedChats: Chat[] = (usersData as User[]).map((user) => ({
        id: user.id,
        name: user.name,
        avatar: user.name?.charAt(0)?.toUpperCase() ?? "U",
        email: user.email,
        online: false,
        lastSeen: user.lastSeen,
        avatarUrl: user.avatarUrl,
        lastMessage: "",
        time: "",
      }));

      setChats(formattedChats);
      setGroups(groupsData as Group[]);
    } catch (err) {
      if (!cancelled) {
        console.error("Initial data fetch failed:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load users and groups"
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  void fetchInitialData();

  return () => {
    cancelled = true;
  };
}, [currentUserId]);


  // -----------------------------
  // Socket: personal connection
  // -----------------------------

  useEffect(() => {
    if (!currentUserId) return;

const handleConnect = () => {
  console.log("ChatSphere socket connected:", currentUserId);
};

    const handleOnlineUsers = (userIds: string[]) => {
      setOnlineUserIds(userIds);
    };


    const handleReceiveMessage = (newMessage: Message) => {
      setMessages((previous) => {
        const isCurrentConversation =
          selectedChat &&
          ((newMessage.senderId === currentUserId &&
            newMessage.receiverId === selectedChat.id) ||
            (newMessage.senderId === selectedChat.id &&
              newMessage.receiverId === currentUserId));

        if (!isCurrentConversation) return previous;

        if (previous.some((item) => item.id === newMessage.id)) {
          return previous;
        }

        return [...previous, newMessage];
      });

      if (
  newMessage.receiverId === currentUserId &&
  selectedChat?.id !== newMessage.senderId
) {
  setUnreadChats((previous) => ({
    ...previous,
    [newMessage.senderId]:
      (previous[newMessage.senderId] ?? 0) + 1,
  }));
}

      setChats((previous) =>
        previous.map((chat) =>
          chat.id === newMessage.senderId ||
          chat.id === newMessage.receiverId
            ? {
                ...chat,
                lastMessage: newMessage.content,
                time: newMessage.createdAt,
              }
            : chat
        )
      );

      if (newMessage.receiverId === currentUserId) {
        void apiRequest(`/messages/${newMessage.id}/delivered`, {
          method: "PATCH",
        }).catch((err) => {
          console.error("Message delivery update failed:", err);
        });
      }
    };

    const handleMessageDelivered = (data: {
      messageId: string;
      deliveredAt?: string | null;
    }) => {
      setMessages((previous) =>
        previous.map((item) =>
          item.id === data.messageId
            ? {
                ...item,
                deliveredAt:
                  data.deliveredAt ?? new Date().toISOString(),
              }
            : item
        )
      );
    };

    const handleMessageRead = (data: {
      messageId: string;
      readAt?: string | null;
      deliveredAt?: string | null;
    }) => {
      setMessages((previous) =>
        previous.map((item) =>
          item.id === data.messageId
            ? {
                ...item,
                deliveredAt:
                  item.deliveredAt ??
                  data.deliveredAt ??
                  new Date().toISOString(),
                readAt: data.readAt ?? new Date().toISOString(),
              }
            : item
        )
      );
    };


    const handleMessageEdited = (data: { message: Message }) => {
  setMessages((previous) =>
    previous.map((item) =>
      item.id === data.message.id
        ? { ...item, ...data.message }
        : item
    )
  );
};

const handleMessageReactionUpdated = (data: {
  messageId: string;
  reactions: Message["reactions"];
}) => {
  setMessages((previous) =>
    previous.map((item) =>
      item.id === data.messageId
        ? { ...item, reactions: data.reactions }
        : item
    )
  );
};

    const handleTyping = (data: { senderId: string }) => {
      if (data.senderId === selectedChat?.id) {
        setTypingUserId(data.senderId);
      }
    };

    const handleStopTyping = (data: { senderId: string }) => {
      if (data.senderId === selectedChat?.id) {
        setTypingUserId(null);
      }
    };

    const handleDeleteForMe = (data: { messageId: string }) => {
      setMessages((previous) =>
        previous.filter((item) => item.id !== data.messageId)
      );
    };

    const handleDeleteForEveryone = (data: {
      messageId: string;
      senderId: string;
      receiverId: string;
    }) => {
      setMessages((previous) =>
        previous.map((item) =>
          item.id === data.messageId
            ? {
                ...item,
                content: "This message was deleted",
                deletedForEveryone: true,
              }
            : item
        )
      );
    };

    socket.on("connect", handleConnect);
    socket.on("online-users", handleOnlineUsers);
    socket.on("receive-message", handleReceiveMessage);
    socket.on("message-delivered", handleMessageDelivered);
socket.on("message-read", handleMessageRead);
socket.on("message-edited", handleMessageEdited);
socket.on(
  "message-reaction-updated",
  handleMessageReactionUpdated
);
    socket.on("user-typing", handleTyping);
    socket.on("user-stop-typing", handleStopTyping);
    socket.on("message-deleted-for-me", handleDeleteForMe);
    socket.on("message-deleted-for-everyone", handleDeleteForEveryone);

   if (!socket.connected) {
  socket.connect();
}

    return () => {
      socket.off("connect", handleConnect);
      socket.off("online-users", handleOnlineUsers);
      socket.off("receive-message", handleReceiveMessage);
      socket.off("message-delivered", handleMessageDelivered);
socket.off("message-read", handleMessageRead);
socket.off("message-edited", handleMessageEdited);
socket.off(
  "message-reaction-updated",
  handleMessageReactionUpdated
);
      socket.off("user-typing", handleTyping);
      socket.off("user-stop-typing", handleStopTyping);
      socket.off("message-deleted-for-me", handleDeleteForMe);
      socket.off("message-deleted-for-everyone", handleDeleteForEveryone);
    };
  }, [currentUserId, selectedChat]);

  // -----------------------------
  // Socket: group messages
  // -----------------------------
    useEffect(() => {
    const handleReceiveGroupMessage = (newMessage: GroupMessage) => {
  // Update group last message preview
  setGroups((previous) =>
    previous.map((group) =>
      group.id === newMessage.groupId
        ? {
            ...group,
            messages: [
              {
                id: newMessage.id,
                content: newMessage.content,
                senderId: newMessage.senderId,
                createdAt: newMessage.createdAt,
              },
            ],
          }
        : group
    )
  );

  // Incoming message in another group
  if (selectedGroup?.id !== newMessage.groupId) {
    if (newMessage.senderId !== currentUserId) {
      setUnreadGroups((previous) => ({
        ...previous,
        [newMessage.groupId]:
          (previous[newMessage.groupId] ?? 0) + 1,
      }));
    }

    return;
  }

  // Message belongs to currently open group
  setGroupMessages((previous) => {
    if (previous.some((item) => item.id === newMessage.id)) {
      return previous;
    }

    return [...previous, newMessage];
  });

  void markGroupMessageRead(newMessage.groupId, newMessage);
};

        const handleGroupMessageEdited = (data: {
      groupId: string;
      message: GroupMessage;
    }) => {
      if (data.groupId !== selectedGroup?.id) return;

      setGroupMessages((previous) =>
        previous.map((item) =>
          item.id === data.message.id
            ? { ...item, ...data.message }
            : item
        )
      );
    };

    const handleGroupMessageReactionUpdated = (data: {
      groupId: string;
      messageId: string;
      reactions: GroupMessage["reactions"];
    }) => {
      if (data.groupId !== selectedGroup?.id) return;

      setGroupMessages((previous) =>
        previous.map((item) =>
          item.id === data.messageId
            ? { ...item, reactions: data.reactions }
            : item
        )
      );
    };


        const handleGroupMessageReceiptUpdated = (data: {
      groupId: string;
      messageId: string;
      receipt: NonNullable<GroupMessage["receipts"]>[number];
    }) => {
      if (data.groupId !== selectedGroup?.id) return;

      updateGroupReceiptInState(
        data.messageId,
        data.receipt
      );
    };

    const handleGroupMessageDeletedForMe = (data: {
      groupId: string;
      messageId: string;
    }) => {
      if (data.groupId !== selectedGroup?.id) return;

      setGroupMessages((previous) =>
        previous.filter((item) => item.id !== data.messageId)
      );
    };

    const handleGroupMessageDeletedForEveryone = (data: {
      groupId: string;
      messageId: string;
    }) => {
      if (data.groupId !== selectedGroup?.id) return;

      setGroupMessages((previous) =>
        previous.map((item) =>
          item.id === data.messageId
            ? {
                ...item,
                content: "This message was deleted",
                deletedForEveryone: true,
              }
            : item
        )
      );
    };

    socket.on("receive-group-message", handleReceiveGroupMessage);
    socket.on("group-message-edited", handleGroupMessageEdited);
socket.on(
  "group-message-reaction-updated",
  handleGroupMessageReactionUpdated
);

    socket.on(
      "group-message-receipt-updated",
      handleGroupMessageReceiptUpdated
    );
    socket.on(
      "group-message-deleted-for-me",
      handleGroupMessageDeletedForMe
    );
    socket.on(
      "group-message-deleted-for-everyone",
      handleGroupMessageDeletedForEveryone
    );

    return () => {
      socket.off("receive-group-message", handleReceiveGroupMessage);
      socket.off("group-message-edited", handleGroupMessageEdited);
socket.off(
  "group-message-reaction-updated",
  handleGroupMessageReactionUpdated
);

      socket.off(
        "group-message-receipt-updated",
        handleGroupMessageReceiptUpdated
      );
      socket.off(
        "group-message-deleted-for-me",
        handleGroupMessageDeletedForMe
      );
      socket.off(
        "group-message-deleted-for-everyone",
        handleGroupMessageDeletedForEveryone
      );
    };
  }, [selectedGroup?.id]);

  // -----------------------------
  // Socket: group updates
  // -----------------------------

  useEffect(() => {
    const handleGroupAvatarUpdated = (data: {
      groupId: string;
      avatarUrl: string;
    }) => {
      setGroups((previous) =>
        previous.map((group) =>
          group.id === data.groupId
            ? { ...group, avatarUrl: data.avatarUrl }
            : group
        )
      );

      setSelectedGroup((previous) =>
        previous?.id === data.groupId
          ? { ...previous, avatarUrl: data.avatarUrl }
          : previous
      );
    };

    const handleGroupMemberAdded = (data: {
      groupId: string;
      member: Group["members"][number];
    }) => {
      setGroups((previous) =>
        previous.map((group) =>
          group.id === data.groupId &&
          !group.members.some(
            (member) => member.userId === data.member.userId
          )
            ? {
                ...group,
                members: [...group.members, data.member],
              }
            : group
        )
      );

      setSelectedGroup((previous) => {
        if (
          previous?.id !== data.groupId ||
          previous.members.some(
            (member) => member.userId === data.member.userId
          )
        ) {
          return previous;
        }

        return {
          ...previous,
          members: [...previous.members, data.member],
        };
      });
    };

    const handleGroupMemberRemoved = (data: {
      groupId: string;
      userId: string;
    }) => {
      setGroups((previous) =>
        previous
          .map((group) =>
            group.id === data.groupId
              ? {
                  ...group,
                  members: group.members.filter(
                    (member) => member.userId !== data.userId
                  ),
                }
              : group
          )
          .filter(
            (group) =>
              !(
                data.userId === currentUserId &&
                group.id === data.groupId
              )
          )
      );

      if (data.userId === currentUserId) {
        setSelectedGroup((previous) =>
          previous?.id === data.groupId ? null : previous
        );

        setGroupMessages([]);
        setShowAddMember(false);
        setShowManageMembers(false);
      } else {
        setSelectedGroup((previous) =>
          previous?.id === data.groupId
            ? {
                ...previous,
                members: previous.members.filter(
                  (member) => member.userId !== data.userId
                ),
              }
            : previous
        );
      }
    };

    const handleGroupMemberRoleUpdated = (data: {
      groupId: string;
      member: Group["members"][number];
    }) => {
      setGroups((previous) =>
        previous.map((group) =>
          group.id === data.groupId
            ? {
                ...group,
                members: group.members.map((member) =>
                  member.userId === data.member.userId
                    ? data.member
                    : member
                ),
              }
            : group
        )
      );

      setSelectedGroup((previous) =>
        previous?.id === data.groupId
          ? {
              ...previous,
              members: previous.members.map((member) =>
                member.userId === data.member.userId
                  ? data.member
                  : member
              ),
            }
          : previous
      );
    };

    socket.on("group-avatar-updated", handleGroupAvatarUpdated);
    socket.on("group-member-added", handleGroupMemberAdded);
    socket.on("group-member-removed", handleGroupMemberRemoved);
    socket.on("group-member-role-updated", handleGroupMemberRoleUpdated);

    return () => {
      socket.off("group-avatar-updated", handleGroupAvatarUpdated);
      socket.off("group-member-added", handleGroupMemberAdded);
      socket.off("group-member-removed", handleGroupMemberRemoved);
      socket.off(
        "group-member-role-updated",
        handleGroupMemberRoleUpdated
      );
    };
  }, [currentUserId]);

  // -----------------------------
  // Join and leave group rooms
  // -----------------------------

   useEffect(() => {
  if (!currentUserId) return;

  const joinGroupRooms = () => {
    groups.forEach((group) => {
      socket.emit("join-group", group.id);
    });
  };

  if (socket.connected) {
    joinGroupRooms();
  }

  socket.on("connect", joinGroupRooms);

  return () => {
    socket.off("connect", joinGroupRooms);

    groups.forEach((group) => {
      socket.emit("leave-group", group.id);
    });
  };
}, [
  currentUserId,
  groups.map((group) => group.id).join(","),
]);
  // -----------------------------
  // Select personal chat
  // -----------------------------

  const selectChat = async (chat: Chat) => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (selectedChat && currentUserId) {
      socket.emit("stop-typing", {
        senderId: currentUserId,
        receiverId: selectedChat.id,
      });
    }

    setSelectedChat(chat);
    setUnreadChats((previous) => ({
  ...previous,
  [chat.id]: 0,
}));
    setSelectedGroup(null);
    setMessages([]);
    setMessage("");
    setTypingUserId(null);
    setMessagesLoading(true);
    setOpenDeleteMenu(null);

    try {
      const data = await apiRequest(`/messages/${chat.id}`);
      setMessages(data as Message[]);
    } catch (err) {
      console.error("Fetch personal messages failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load messages"
      );
    } finally {
      setMessagesLoading(false);
    }
  };

  // -----------------------------
  // Select group chat
  // -----------------------------

  const selectGroup = async (group: Group) => {
    setSelectedGroup(group);
    setUnreadGroups((previous) => ({
  ...previous,
  [group.id]: 0,
}));
    setSelectedChat(null);
    setGroupMessages([]);
    setGroupMessage("");
    setMessages([]);
    setMessagesLoading(true);
    setOpenDeleteMenu(null);

    try {
     const data = await apiRequest(`/groups/${group.id}/messages`);

const loadedMessages = data as GroupMessage[];

setGroupMessages(loadedMessages);

void Promise.all(
  loadedMessages.map((item) =>
    markGroupMessageRead(group.id, item)
  )
);
    } catch (err) {
      console.error("Fetch group messages failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load group messages"
      );
    } finally {
      setMessagesLoading(false);
    }
  };

  const backToPeople = useCallback(() => {
  setSelectedChat(null);
  setSelectedGroup(null);
  setMessages([]);
  setGroupMessages([]);
  setMessage("");
  setGroupMessage("");
  setTypingUserId(null);
  setOpenDeleteMenu(null);
}, []);

useEffect(() => {
  if (!currentUserId) return;

  window.history.pushState(
    { chatsphere: true },
    "",
    window.location.href
  );

  const handleBrowserBack = () => {
    backToPeople();

    window.history.pushState(
      { chatsphere: true },
      "",
      window.location.href
    );
  };

  window.addEventListener("popstate", handleBrowserBack);

  return () => {
    window.removeEventListener("popstate", handleBrowserBack);
  };
}, [currentUserId, backToPeople]);
  // -----------------------------
  // Personal chat typing
  // -----------------------------

  const handleMessageChange = (value: string) => {
    setMessage(value);

    if (!selectedChat || !currentUserId) return;

    socket.emit("typing", {
      senderId: currentUserId,
      receiverId: selectedChat.id,
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop-typing", {
        senderId: currentUserId,
        receiverId: selectedChat.id,
      });
    }, 1200);
  };

  // -----------------------------
  // Send personal message
  // -----------------------------

 const sendMessage = async (replyToId?: string) => {
  console.log("SEND MESSAGE CLICKED", {
    message,
    selectedChat,
    sending,
  });

  if (!message.trim() || !selectedChat || sending) return;

  const content = message.trim();

  setSending(true);

  try {
    const response = await apiRequest("/messages", {
      method: "POST",
      body: JSON.stringify({
        receiverId: selectedChat.id,
        content,
        ...(replyToId ? { replyToId } : {}),
      }),
    });

    const newMessage = (response.data ?? response.message) as Message;

    setMessages((previous) =>
      previous.some((item) => item.id === newMessage.id)
        ? previous
        : [...previous, newMessage]
    );

    setMessage("");

    setChats((previous) =>
      previous.map((chat) =>
        chat.id === selectedChat.id
          ? {
              ...chat,
              lastMessage: newMessage.content,
              time: newMessage.createdAt,
            }
          : chat
      )
    );

    socket.emit("stop-typing", {
      senderId: currentUserId,
      receiverId: selectedChat.id,
    });
  } catch (err) {
    console.error("Send message failed:", err);
    setError(
      err instanceof Error ? err.message : "Unable to send message"
    );
  } finally {
    setSending(false);
  }
};

const handleEditMessage = async (
  messageId: string,
  content: string
) => {
  try {
    const response = await apiRequest(
      `/messages/${messageId}/edit`,
      {
        method: "PATCH",
        body: JSON.stringify({ content }),
      }
    );

    const updatedMessage = (
      response.message ?? response.data?.message ?? response.data
    ) as Message;

    setMessages((previous) =>
      previous.map((item) =>
        item.id === messageId
          ? { ...item, ...updatedMessage }
          : item
      )
    );
  } catch (err) {
    console.error("Edit personal message failed:", err);
    setError(
      err instanceof Error ? err.message : "Unable to edit message"
    );
  }
};

const handleMessageReaction = async (
  messageId: string,
  emoji: string
) => {
  try {
    const response = await apiRequest(
      `/messages/${messageId}/reactions`,
      {
        method: "POST",
        body: JSON.stringify({ emoji }),
      }
    );

    const reactions = response.reactions ?? response.data?.reactions;

    if (reactions) {
      setMessages((previous) =>
        previous.map((item) =>
          item.id === messageId
            ? { ...item, reactions }
            : item
        )
      );
    }
  } catch (err) {
    console.error("Personal message reaction failed:", err);
    setError(
      err instanceof Error ? err.message : "Unable to add reaction"
    );
  }
};



const handleEditGroupMessage = async (
  messageId: string,
  content: string
) => {
  if (!selectedGroup) return;

  try {
    const response = await apiRequest(
      `/groups/${selectedGroup.id}/messages/${messageId}/edit`,
      {
        method: "PATCH",
        body: JSON.stringify({ content }),
      }
    );

    const updatedMessage = (
      response.message ?? response.data?.message ?? response.data
    ) as GroupMessage;

    setGroupMessages((previous) =>
      previous.map((item) =>
        item.id === messageId
          ? { ...item, ...updatedMessage }
          : item
      )
    );
  } catch (err) {
    console.error("Edit group message failed:", err);
    setError(
      err instanceof Error
        ? err.message
        : "Unable to edit group message"
    );
  }
};

const handleGroupMessageReaction = async (
  messageId: string,
  emoji: string
) => {
  if (!selectedGroup) return;

  try {
    const response = await apiRequest(
      `/groups/${selectedGroup.id}/messages/${messageId}/reactions`,
      {
        method: "POST",
        body: JSON.stringify({ emoji }),
      }
    );

    const reactions = response.reactions ?? response.data?.reactions;

    if (reactions) {
      setGroupMessages((previous) =>
        previous.map((item) =>
          item.id === messageId
            ? { ...item, reactions }
            : item
        )
      );
    }
  } catch (err) {
    console.error("Group message reaction failed:", err);
    setError(
      err instanceof Error
        ? err.message
        : "Unable to add group reaction"
    );
  }
};

  // -----------------------------
  // Delete personal message
  // -----------------------------

  const deletePersonalMessage = async (
    messageId: string,
    type: "me" | "everyone"
  ) => {
    try {
      await apiRequest(`/messages/${messageId}/${type}`, {
        method: "DELETE",
      });

      if (type === "me") {
        setMessages((previous) =>
          previous.filter((item) => item.id !== messageId)
        );
      } else {
        setMessages((previous) =>
          previous.map((item) =>
            item.id === messageId
              ? {
                  ...item,
                  content: "This message was deleted",
                  deletedForEveryone: true,
                }
              : item
          )
        );
      }

      setOpenDeleteMenu(null);
    } catch (err) {
      console.error("Delete personal message failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to delete message"
      );
    }
  };

  // -----------------------------
  // Send group message
  // -----------------------------

  const sendGroupMessage = async (replyToId?: string) => {
  if (!groupMessage.trim() || !selectedGroup || sending) return;

  const content = groupMessage.trim();

  setSending(true);

  try {
    const response = await apiRequest(
      `/groups/${selectedGroup.id}/messages`,
      {
        method: "POST",
        body: JSON.stringify({
          content,
          ...(replyToId ? { replyToId } : {}),
        }),
      }
    );

    const newMessage = (
      response.data ?? response.message
    ) as GroupMessage;

    setGroupMessages((previous) =>
      previous.some((item) => item.id === newMessage.id)
        ? previous
        : [...previous, newMessage]
    );

    setGroupMessage("");
  } catch (err) {
    console.error("Send group message failed:", err);
    setError(
      err instanceof Error
        ? err.message
        : "Unable to send group message"
    );
  } finally {
    setSending(false);
  }
};

  // -----------------------------
  // Delete group message
  // -----------------------------

  const deleteGroupMessage = async (
    messageId: string,
    type: "me" | "everyone"
  ) => {
    if (!selectedGroup) return;

    try {
      await apiRequest(
        `/groups/${selectedGroup.id}/messages/${messageId}/${type}`,
        {
          method: "DELETE",
        }
      );

      if (type === "me") {
        setGroupMessages((previous) =>
          previous.filter((item) => item.id !== messageId)
        );
      } else {
        setGroupMessages((previous) =>
          previous.map((item) =>
            item.id === messageId
              ? {
                  ...item,
                  content: "This message was deleted",
                  deletedForEveryone: true,
                }
              : item
          )
        );
      }

      setOpenDeleteMenu(null);
    } catch (err) {
      console.error("Delete group message failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to delete group message"
      );
    }
  };

  // -----------------------------
  // Create group
  // -----------------------------

  const createGroup = async () => {
    if (!groupName.trim() || creatingGroup) return;

    setCreatingGroup(true);

    try {
      const response = await apiRequest("/groups", {
        method: "POST",
        body: JSON.stringify({
          name: groupName.trim(),
          description: groupDescription.trim(),
          memberIds: selectedMembers,
        }),
      });

      const newGroup = response.group as Group;

      setGroups((previous) => [newGroup, ...previous]);

      setGroupName("");
      setGroupDescription("");
      setSelectedMembers([]);
      setShowCreateGroup(false);

      await selectGroup(newGroup);
    } catch (err) {
      console.error("Create group failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to create group"
      );
    } finally {
      setCreatingGroup(false);
    }
  };

  // -----------------------------
  // Add group member
  // -----------------------------

  const addGroupMember = async (memberId: string) => {
    if (!selectedGroup || addingMember) return;

    setAddingMember(memberId);

    try {
      const response = await apiRequest(
        `/groups/${selectedGroup.id}/members`,
        {
          method: "POST",
          body: JSON.stringify({ memberId }),
        }
      );

      const newMember = response.member as Group["members"][number];

      setSelectedGroup((previous) =>
        previous
          ? {
              ...previous,
              members: previous.members.some(
                (member) => member.userId === newMember.userId
              )
                ? previous.members
                : [...previous.members, newMember],
            }
          : previous
      );

      setGroups((previous) =>
        previous.map((group) =>
          group.id === selectedGroup.id
            ? {
                ...group,
                members: group.members.some(
                  (member) => member.userId === newMember.userId
                )
                  ? group.members
                  : [...group.members, newMember],
              }
            : group
        )
      );

      setAddMemberSearch("");
      setShowAddMember(false);
    } catch (err) {
      console.error("Add group member failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to add member"
      );
    } finally {
      setAddingMember(null);
    }
  };

  // -----------------------------
  // Update group member role
  // -----------------------------

  const updateGroupMemberRole = async (
    memberUserId: string,
    role: "ADMIN" | "MEMBER"
  ) => {
    if (!selectedGroup || processingMemberId) return;

    setProcessingMemberId(memberUserId);

    try {
      const response = await apiRequest(
        `/groups/${selectedGroup.id}/members/${memberUserId}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({ role }),
        }
      );

      const updatedMember = response.member as Group["members"][number];

      setSelectedGroup((previous) =>
        previous
          ? {
              ...previous,
              members: previous.members.map((member) =>
                member.userId === memberUserId ? updatedMember : member
              ),
            }
          : previous
      );

      setGroups((previous) =>
        previous.map((group) =>
          group.id === selectedGroup.id
            ? {
                ...group,
                members: group.members.map((member) =>
                  member.userId === memberUserId ? updatedMember : member
                ),
              }
            : group
        )
      );
    } catch (err) {
      console.error("Update member role failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to update member role"
      );
    } finally {
      setProcessingMemberId(null);
    }
  };

  // -----------------------------
  // Remove group member
  // -----------------------------

  const removeGroupMember = async (memberUserId: string) => {
    if (!selectedGroup || processingMemberId) return;

    setProcessingMemberId(memberUserId);

    try {
      await apiRequest(
        `/groups/${selectedGroup.id}/members/${memberUserId}`,
        {
          method: "DELETE",
        }
      );

      setSelectedGroup((previous) =>
        previous
          ? {
              ...previous,
              members: previous.members.filter(
                (member) => member.userId !== memberUserId
              ),
            }
          : previous
      );

      setGroups((previous) =>
        previous.map((group) =>
          group.id === selectedGroup.id
            ? {
                ...group,
                members: group.members.filter(
                  (member) => member.userId !== memberUserId
                ),
              }
            : group
        )
      );
    } catch (err) {
      console.error("Remove group member failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to remove member"
      );
    } finally {
      setProcessingMemberId(null);
    }
  };

  // -----------------------------
  // Upload profile photo
  // -----------------------------

  const handleAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const formData = new FormData();
    formData.append("avatar", file);

    setAvatarUploading(true);

    try {
      const response = await apiUpload("/users/avatar", formData);

      const updatedUser = {
        ...currentUser,
        avatarUrl:
          response.user?.avatarUrl ??
          response.avatarUrl ??
          currentUser?.avatarUrl ??
          null,
      } as User;

      setCurrentUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      window.dispatchEvent(new Event("user-updated"));
    } catch (err) {
      console.error("Profile photo upload failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to upload profile photo"
      );
    } finally {
      setAvatarUploading(false);
      event.target.value = "";
    }
  };

  // -----------------------------
  // Upload group photo
  // -----------------------------

  const handleGroupAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file || !selectedGroup) return;

    const formData = new FormData();
    formData.append("avatar", file);

    setGroupAvatarUploading(true);

    try {
      const response = await apiUpload(
        `/groups/${selectedGroup.id}/avatar`,
        formData
      );

      const avatarUrl =
        response.group?.avatarUrl ?? response.avatarUrl;

      if (avatarUrl) {
        const updatedGroup = {
          ...selectedGroup,
          avatarUrl,
        };

        updateGroupInState(updatedGroup);
      }
    } catch (err) {
      console.error("Group photo upload failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to upload group photo"
      );
    } finally {
      setGroupAvatarUploading(false);
      event.target.value = "";
    }
  };

  // -----------------------------
  // Logout
  // -----------------------------

  const logout = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    socket.disconnect();

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    router.push("/login");
  };

  // -----------------------------
  // Cleanup typing timer
  // -----------------------------

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // -----------------------------
  // UI
  // -----------------------------

  return (
    <main className="fixed inset-0 flex h-[100dvh] min-h-0 w-full overflow-hidden overscroll-none bg-[#0b141a] text-white">
      <ChatSidebar
        userName={currentUser?.name ?? "User"}
        currentAvatarUrl={currentAvatarUrl}
        avatarUploading={avatarUploading}
        avatarInputRef={avatarInputRef}
        handleAvatarUpload={handleAvatarUpload}
        logout={logout}
        search={search}
        setSearch={setSearch}
        filteredChats={filteredChats}
        loading={loading}
        error={error}
        selectedChat={selectedChat}
        selectChat={selectChat}
        onlineUserIds={onlineUserIds}
        groups={groups}
        selectedGroup={selectedGroup}
        selectGroup={selectGroup}
        unreadChats={unreadChats}
        unreadGroups={unreadGroups}
        onCreateGroup={() => setShowCreateGroup(true)}
      />

    <section
  className={`${
  selectedChat || selectedGroup ? "flex" : "hidden md:flex"
} h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden overscroll-none`}
>
        {selectedGroup ? (
          <GroupChat
  group={selectedGroup}
  onBack={backToPeople}
  messages={groupMessages}
  currentUserId={currentUserId}
  messagesLoading={messagesLoading}
  message={groupMessage}
  setMessage={setGroupMessage}
  sending={sending}
  onSend={sendGroupMessage}
  openDeleteMenu={openDeleteMenu}
  setOpenDeleteMenu={setOpenDeleteMenu}
  onDeleteForMe={(messageId) =>
    deleteGroupMessage(messageId, "me")
  }
  onDeleteForEveryone={(messageId) =>
    deleteGroupMessage(messageId, "everyone")
  }
  onEdit={handleEditGroupMessage}
  onReact={handleGroupMessageReaction}
  groupAvatarUploading={groupAvatarUploading}
  groupAvatarInputRef={groupAvatarInputRef}
  handleGroupAvatarUpload={handleGroupAvatarUpload}
  onAddMember={() => setShowAddMember(true)}
  onManageMembers={() => setShowManageMembers(true)}
  getSenderName={getSenderName}
/>
        ) : selectedChat ? (
          <PersonalChat
          onEdit={handleEditMessage}
  onReact={handleMessageReaction}
            chat={selectedChat}
            messages={messages}
            currentUserId={currentUserId}
            messagesLoading={messagesLoading}
            message={message}
            setMessage={handleMessageChange}
            sending={sending}
            onSend={sendMessage}
            openDeleteMenu={openDeleteMenu}
            onBack={backToPeople}
            
            setOpenDeleteMenu={setOpenDeleteMenu}
            onDeleteForMe={(messageId) =>
              deletePersonalMessage(messageId, "me")
            }
            onDeleteForEveryone={(messageId) =>
              deletePersonalMessage(messageId, "everyone")
            }
            onlineUserIds={onlineUserIds}
            typing={typingUserId === selectedChat.id}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-5 text-center">
            <h1 className="text-3xl font-semibold">
              Welcome to ChatSphere
            </h1>
            <p className="mt-3 text-gray-400">
              Select a person or group to start chatting.
            </p>
          </div>
        )}
          </section>

      {/* Audio Calling */}
      {currentUserId && (
        <AudioCall
          currentUserId={currentUserId}
          otherUserId={selectedChat?.id ?? ""}
          otherUserName={selectedChat?.name ?? "User"}
        />
      )}

            {/* Video Calling */}
      {currentUserId && (
        <VideoCall
          currentUserId={currentUserId}
          otherUserId={selectedChat?.id ?? ""}
          otherUserName={selectedChat?.name ?? "User"}
        />
      )}

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={showCreateGroup}
        groupName={groupName}
        setGroupName={setGroupName}
        groupDescription={groupDescription}
        setGroupDescription={setGroupDescription}
        creating={creatingGroup}
        onClose={() => setShowCreateGroup(false)}
        onCreate={createGroup}
        chats={chats}
        selectedMembers={selectedMembers}
        setSelectedMembers={setSelectedMembers}
      />

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={showAddMember}
        search={addMemberSearch}
        setSearch={setAddMemberSearch}
        availableUsers={availableGroupUsers}
        addingMember={addingMember}
        onAddMember={addGroupMember}
        onClose={() => setShowAddMember(false)}
      />

      {/* Manage Members Modal */}
      {selectedGroup && (
        <ManageMembersModal
          isOpen={showManageMembers}
          group={selectedGroup}
          currentUserId={currentUserId}
          processingMemberId={processingMemberId}
          onUpdateRole={updateGroupMemberRole}
          onRemoveMember={removeGroupMember}
          onClose={() => setShowManageMembers(false)}
        />
      )}
    </main>
  );
}