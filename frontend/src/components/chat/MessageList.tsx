
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Message, GroupMessage } from "../types";

type ChatMessage = Message | GroupMessage;

type MessageListProps = {
  messages: ChatMessage[];
  currentUserId: string;
  messagesLoading: boolean;
  openDeleteMenu: string | null;
  setOpenDeleteMenu: (id: string | null) => void;
  onDeleteForMe: (messageId: string) => void;
  onDeleteForEveryone: (messageId: string) => void;
  getSenderName?: (senderId: string) => string;
  canDeleteForEveryone?: (message: ChatMessage) => boolean;
  onEdit?: (messageId: string, content: string) => void;
  onReply?: (message: ChatMessage) => void;
  onReact?: (messageId: string, emoji: string) => void;
};

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

const WALLPAPER_STYLES: Record<string, string> = {
  default: "rgba(15, 23, 42, 0.5)",
  midnight: "#080e19",
  blue: "linear-gradient(135deg, #0f172a, #172554)",
  purple: "linear-gradient(135deg, #1e1b4b, #312e81)",
  light: "#e8edf5",
};

const subscribeWallpaper = (callback: () => void) => {
  window.addEventListener("storage", callback);
  window.addEventListener("chatsphere:wallpaper-change", callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("chatsphere:wallpaper-change", callback);
  };
};

const getWallpaperSnapshot = () =>
  localStorage.getItem("chatsphere-wallpaper") || "default";

const getServerWallpaper = () => "default";


const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function getMediaUrl(url: string) {
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function formatFileSize(size?: number | null) {
  if (!size) return "";

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MessageList({
  messages,
  currentUserId,
  messagesLoading,
  openDeleteMenu,
  setOpenDeleteMenu,
  onDeleteForMe,
  onDeleteForEveryone,
  getSenderName,
  canDeleteForEveryone,
  onEdit,
  onReply,
  onReact,
}: MessageListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [readByMessageId, setReadByMessageId] = useState<string | null>(null);
const messagesContainerRef = useRef<HTMLDivElement>(null);
const messagesEndRef = useRef<HTMLDivElement>(null);
const unreadMessageRef = useRef<HTMLDivElement>(null);
const lastScrolledUnreadIdRef = useRef<string | null>(null);
const shouldAutoScrollRef = useRef(true);
const wallpaper = useSyncExternalStore(
  subscribeWallpaper,
  getWallpaperSnapshot,
  getServerWallpaper
);

// Find the first message that is still unread by the current user
const firstUnreadMessage = messages.find((msg) => {
  if (msg.senderId === currentUserId || msg.deletedForEveryone) {
    return false;
  }

  // Personal chat
  if ("receiverId" in msg) {
    return (
      msg.receiverId === currentUserId &&
      !msg.readAt
    );
  }

  // Group chat
  const receipts = (msg as GroupMessage).receipts ?? [];
  const myReceipt = receipts.find(
    (receipt) => receipt.userId === currentUserId
  );

  return Boolean(myReceipt && !myReceipt.readAt);
});

// Scroll to the first unread message when opening a chat
useEffect(() => {
  if (messagesLoading) return;

  if (firstUnreadMessage) {
    if (lastScrolledUnreadIdRef.current !== firstUnreadMessage.id) {
      lastScrolledUnreadIdRef.current = firstUnreadMessage.id;
      shouldAutoScrollRef.current = false;

      unreadMessageRef.current?.scrollIntoView({
        behavior: "auto",
        block: "start",
      });
    }

    return;
  }

  lastScrolledUnreadIdRef.current = null;

  if (shouldAutoScrollRef.current) {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }
}, [messages, messagesLoading, firstUnreadMessage?.id]);



  if (messagesLoading) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-slate-400">
        Loading messages...
      </div>
    );
  }

  const startEditing = (msg: ChatMessage) => {
    setEditingId(msg.id);
    setEditContent(msg.content);
    setOpenDeleteMenu(null);
  };

  const saveEdit = (messageId: string) => {
    const content = editContent.trim();

    if (!content || !onEdit) return;

    onEdit(messageId, content);
    setEditingId(null);
    setEditContent("");
  };

  return (
    <div
  ref={messagesContainerRef}
  onScroll={(event) => {
    const element = event.currentTarget;

    const distanceFromBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight;

    shouldAutoScrollRef.current = distanceFromBottom < 100;
  }}
  className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 sm:p-5 transition-colors duration-300"
style={{
  background:
    WALLPAPER_STYLES[wallpaper] || WALLPAPER_STYLES.default,
}}
>
      {messages.length === 0 && (
        <div className="flex h-full items-center justify-center text-sm text-slate-500">
          No messages yet. Start a conversation!
        </div>
      )}

      {messages.map((msg) => {
        const isMe = msg.senderId === currentUserId;
        const isDeleted = msg.deletedForEveryone;

        const canDelete =
          canDeleteForEveryone?.(msg) ?? isMe;

        const isPersonalMessage = "receiverId" in msg;
        const statusMessage = msg as Message;

        const isRead =
          isPersonalMessage && Boolean(statusMessage.readAt);

        const isDelivered =
          isPersonalMessage && Boolean(statusMessage.deliveredAt);

          const isGroupMessage = !isPersonalMessage;

const groupReceipts = isGroupMessage
  ? (msg as GroupMessage).receipts ?? []
  : [];

const allGroupDelivered =
  groupReceipts.length > 0 &&
  groupReceipts.every((receipt) => Boolean(receipt.deliveredAt));

const allGroupRead =
  groupReceipts.length > 0 &&
  groupReceipts.every((receipt) => Boolean(receipt.readAt));

const groupReadReceipts = groupReceipts.filter(
  (receipt) => Boolean(receipt.readAt)
);

        const reactions = msg.reactions ?? [];
        const isEditing = editingId === msg.id;

        const mediaUrl = msg.mediaUrl
          ? getMediaUrl(msg.mediaUrl)
          : null;

        const showCaption =
          !msg.mediaUrl || msg.content !== msg.fileName;

       const isFirstUnread = msg.id === firstUnreadMessage?.id;

return (
  <div key={msg.id}>
    {isFirstUnread && (
      <div
        ref={unreadMessageRef}
        className="my-5 flex items-center gap-3"
      >
        <div className="h-px flex-1 bg-green-500/70" />

        <span className="rounded-full bg-green-500/15 px-3 py-1 text-xs font-semibold text-green-400">
          Unread Messages
        </span>

        <div className="h-px flex-1 bg-green-500/70" />
      </div>
    )}

    <div
      className={`flex ${isMe ? "justify-end" : "justify-start"}`}
    >

            <div
              className={`relative max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${
                isMe
                  ? "rounded-br-sm bg-blue-600 text-white"
                  : "rounded-bl-sm border border-slate-700 bg-slate-800 text-white"
              }`}
            >
              {!isMe && getSenderName && (
                <p className="mb-1 text-xs font-semibold text-blue-300">
                  {getSenderName(msg.senderId)}
                </p>
              )}

              {/* Reply preview */}
              {msg.replyTo && (
                <div className="mb-2 rounded-lg border-l-4 border-sky-300 bg-black/20 px-3 py-2">
                  <p className="text-[11px] font-semibold text-sky-200">
                    {getSenderName
                      ? getSenderName(msg.replyTo.senderId)
                      : msg.replyTo.senderId === currentUserId
                        ? "You"
                        : "Reply"}
                  </p>

                  <p className="line-clamp-2 break-words text-xs text-slate-200">
                    {msg.replyTo.deletedForEveryone
                      ? "This message was deleted"
                      : msg.replyTo.content}
                  </p>
                </div>
              )}

              {/* Message content / edit box */}
              {isEditing ? (
                <div className="min-w-[220px] space-y-2">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={3}
                    autoFocus
                    className="w-full resize-none rounded-lg border border-slate-600 bg-slate-950 p-2 text-sm text-white outline-none focus:border-blue-400"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditContent("");
                      }}
                      className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs hover:bg-slate-600"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={() => saveEdit(msg.id)}
                      disabled={!editContent.trim()}
                      className="rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-semibold hover:bg-blue-400 disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Image preview */}
                  {!isDeleted &&
                    mediaUrl &&
                    msg.mediaType === "image" && (
                      <a
                        href={mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mb-2 block"
                      >
                        <img
                          src={mediaUrl}
                          alt={msg.fileName || "Shared image"}
                          loading="lazy"
                          className="max-h-80 max-w-full rounded-xl object-contain"
                        />

                        <span className="mt-1 block text-[11px] text-slate-200">
                          View full image
                        </span>
                      </a>
                    )}

                  {/* Video player */}
                  {!isDeleted &&
                    mediaUrl &&
                    msg.mediaType === "video" && (
                      <div className="mb-2">
                        <video
                          src={mediaUrl}
                          controls
                          preload="metadata"
                          className="max-h-80 w-full rounded-xl"
                        />

                        <p className="mt-1 text-xs text-slate-200">
                          {msg.fileName || "Video"}
                        </p>
                      </div>
                    )}



                  {/* Voice Message Player */}
                  {!isDeleted &&
                    mediaUrl &&
                    msg.mediaType === "audio" && (
                      <div className="mb-2 min-w-[220px] max-w-full rounded-xl border border-white/20 bg-black/15 p-3">
                        <div className="mb-2 flex items-center gap-2">
                          <span className="text-xl">🎤</span>
                          <span className="text-sm font-semibold">
                            Voice Message
                          </span>
                        </div>

                        <audio
                          src={mediaUrl}
                          controls
                          preload="metadata"
                          className="w-full"
                        />

                        {msg.fileSize ? (
                          <p className="mt-1 text-[10px] opacity-60">
                            {formatFileSize(msg.fileSize)}
                          </p>
                        ) : null}
                      </div>
                    )}


                    

                  {/* Document download */}
                  {!isDeleted &&
                    mediaUrl &&
                    msg.mediaType === "document" && (
                      <a
                        href={mediaUrl}
                        download={msg.fileName || true}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mb-2 flex min-w-[210px] items-center gap-3 rounded-xl border border-white/20 bg-black/15 p-3 transition hover:bg-black/25"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/10 text-2xl">
                          📄
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">
                            {msg.fileName || "Document"}
                          </span>

                          <span className="text-xs opacity-70">
                            {formatFileSize(msg.fileSize)}
                          </span>
                        </span>

                        <span className="text-xl">↓</span>
                      </a>
                    )}

                  {/* Text message / caption */}
                  <div className="flex items-start gap-2">
                    {showCaption && (
                      <p className="min-w-0 whitespace-pre-wrap break-words text-sm">
                        {isDeleted ? (
                          <span className="italic text-slate-300">
                            This message was deleted
                          </span>
                        ) : (
                          msg.content
                        )}
                      </p>
                    )}

                    {!isDeleted && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenDeleteMenu(
                            openDeleteMenu === msg.id ? null : msg.id
                          )
                        }
                        className="shrink-0 text-lg leading-4 opacity-60 hover:opacity-100"
                        aria-label="Message options"
                      >
                        ⋮
                      </button>
                    )}
                  </div>

                  {isDeleted && !showCaption && (
                    <p className="text-sm italic text-slate-300">
                      This message was deleted
                    </p>
                  )}
                </>
              )}

              {/* Edited label and time */}
<div className="mt-1 flex items-center justify-end gap-2">
  {msg.editedAt && !isDeleted && (
    <span className="text-[10px] italic opacity-60">
      Edited
    </span>
  )}

  <span className="text-[10px] opacity-60">
    {new Date(msg.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}
  </span>

  {/* Personal chat delivery/read ticks */}
  {isMe && isPersonalMessage && !isDeleted && (
    <span
      title={
        isRead
          ? "Read"
          : isDelivered
            ? "Delivered"
            : "Sent"
      }
      className={`text-xs font-bold ${
        isRead ? "text-sky-300" : "text-slate-300"
      }`}
    >
      {isDelivered || isRead ? "✓✓" : "✓"}
    </span>
  )}

  {/* Group chat delivery/read ticks */}
  {isMe && isGroupMessage && !isDeleted && (
    <span
      title={
        allGroupRead
          ? "Read by everyone"
          : allGroupDelivered
            ? "Delivered to everyone"
            : "Sent"
      }
      className={`text-xs font-bold ${
        allGroupRead ? "text-sky-300" : "text-slate-300"
      }`}
    >
      {allGroupDelivered || allGroupRead ? "✓✓" : "✓"}
    </span>
  )}
</div>

{/* Group Read By */}
{isMe &&
  isGroupMessage &&
  !isDeleted &&
  groupReadReceipts.length > 0 && (
    <div className="mt-1 text-right">
      <button
        type="button"
        onClick={() =>
          setReadByMessageId(
            readByMessageId === msg.id ? null : msg.id
          )
        }
        className="text-[11px] text-sky-300 hover:underline"
      >
        Read by {groupReadReceipts.length}
      </button>

      {readByMessageId === msg.id && (
        <div className="mt-2 rounded-lg border border-slate-600 bg-slate-950 p-2 text-left">
          <p className="mb-2 text-xs font-semibold text-slate-300">
            Read by
          </p>

          {groupReadReceipts.map((receipt) => (
            <div
              key={receipt.userId}
              className="py-1 text-xs text-white"
            >
              {receipt.user?.name ?? "Member"}
            </div>
          ))}
        </div>
      )}
    </div>
  )}
              {/* Emoji reactions */}
              {!isDeleted && reactions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {EMOJIS.map((emoji) => {
                    const matching = reactions.filter(
                      (reaction) => reaction.emoji === emoji
                    );

                    if (matching.length === 0) return null;

                    const reactedByMe = matching.some(
                      (reaction) => reaction.userId === currentUserId
                    );

                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onReact?.(msg.id, emoji)}
                        className={`rounded-full border px-2 py-1 text-xs ${
                          reactedByMe
                            ? "border-sky-300 bg-sky-500/20"
                            : "border-slate-500 bg-slate-950/40"
                        }`}
                      >
                        {emoji} {matching.length}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Message options */}
              {openDeleteMenu === msg.id && !isDeleted && (
                <div
                  className={`absolute top-full z-30 mt-1 w-52 rounded-xl border border-slate-700 bg-slate-950 p-2 shadow-xl ${
                    isMe ? "right-0" : "left-0"
                  }`}
                >
                  {/* Quick reactions */}
                  <div className="mb-2 flex justify-between gap-1 border-b border-slate-800 pb-2">
                    {EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          onReact?.(msg.id, emoji);
                          setOpenDeleteMenu(null);
                        }}
                        className="rounded-md p-1 text-lg hover:bg-slate-800"
                        title={`React ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>

                  {onReply && (
                    <button
                      type="button"
                      onClick={() => {
                        onReply(msg);
                        setOpenDeleteMenu(null);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-slate-800"
                    >
                      Reply
                    </button>
                  )}

                  {isMe && onEdit && (
                    <button
                      type="button"
                      onClick={() => startEditing(msg)}
                      className="w-full rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-slate-800"
                    >
                      Edit message
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onDeleteForMe(msg.id);
                      setOpenDeleteMenu(null);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-slate-800"
                  >
                    Delete for me
                  </button>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteForEveryone(msg.id);
                        setOpenDeleteMenu(null);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-xs text-red-400 hover:bg-slate-800"
                    >
                      Delete for everyone
                    </button>
                  )}
                </div>
              )}
                       </div>
          </div>
        </div>
      );
      })}

      <div ref={messagesEndRef} />

    </div>
  );
}