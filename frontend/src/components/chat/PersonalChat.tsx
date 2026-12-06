
"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import type { Chat, Message } from "../types";
import { apiRequest, apiUpload } from "@/lib/api";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import { ArrowLeft } from "lucide-react";

type PersonalChatProps = {
  chat: Chat;
  messages: Message[];
  currentUserId: string;
  messagesLoading: boolean;
  message: string;
  setMessage: (value: string) => void;
  sending: boolean;
  onSend: (replyToId?: string) => void;
  openDeleteMenu: string | null;
  setOpenDeleteMenu: (id: string | null) => void;
  onDeleteForMe: (messageId: string) => void;
  onDeleteForEveryone: (messageId: string) => void;
  onEdit: (messageId: string, content: string) => void;
  onReact: (messageId: string, emoji: string) => void;
  onlineUserIds: string[];
  typing?: boolean;
  onBack: () => void;
};

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const MAX_FILE_SIZE = 50 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
];

export default function PersonalChat({
  chat,
  messages,
  currentUserId,
  messagesLoading,
  message,
  setMessage,
  sending,
  onSend,
  openDeleteMenu,
  setOpenDeleteMenu,
  onDeleteForMe,
  onDeleteForEveryone,
  onEdit,
  onReact,
  onlineUserIds,
  typing = false,
  onBack,
}: PersonalChatProps) {
  const isOnline = onlineUserIds.includes(chat.id);

  const [replyState, setReplyState] = useState<{
    chatId: string;
    message: Message | null;
  }>({
    chatId: chat.id,
    message: null,
  });

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const replyTo =
    replyState.chatId === chat.id ? replyState.message : null;

  const setReplyTo = (msg: Message | null) => {
    setReplyState({
      chatId: chat.id,
      message: msg,
    });
  };

  useEffect(() => {
    if (!currentUserId || !chat.id || messagesLoading) return;

    const unreadMessages = messages.filter(
      (item) =>
        item.senderId === chat.id &&
        item.receiverId === currentUserId &&
        !item.deletedForEveryone &&
        !item.readAt
    );

    if (unreadMessages.length === 0) return;

    const markMessagesAsRead = async () => {
      await Promise.allSettled(
        unreadMessages.map((item) =>
          apiRequest(`/messages/${item.id}/read`, {
            method: "PATCH",
          })
        )
      );
    };

    markMessagesAsRead();
  }, [messages, currentUserId, chat.id, messagesLoading]);

  const handleSend = () => {
    if (!message.trim() || sending || uploading) return;

    onSend(replyTo?.id);
    setReplyTo(null);
  };

  const handleMediaUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setUploadError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadError("This file type is not supported.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setUploadError("File size must be 50 MB or less.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("receiverId", chat.id);

    if (replyTo?.id) {
      formData.append("replyToId", replyTo.id);
    }

    setUploading(true);

    try {
      await apiUpload("/messages/media", formData);

      setReplyTo(null);
      setUploadError("");
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "Failed to upload file."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleVoiceSend = async (audio: Blob) => {
    setUploadError("");

    const formData = new FormData();
    const extension = audio.type.includes("mp4")
      ? "m4a"
      : audio.type.includes("ogg")
        ? "ogg"
        : "webm";

    formData.append("file", audio, `voice-message.${extension}`);
    formData.append("receiverId", chat.id);

    if (replyTo?.id) {
      formData.append("replyToId", replyTo.id);
    }

    setUploading(true);

    try {
      await apiUpload("/messages/media", formData);
      setReplyTo(null);
      setUploadError("");
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "Failed to send voice message."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-slate-900 text-white">

      {/* Chat Header */}
      <header className="z-10 flex w-full shrink-0 items-center gap-3 border-b border-slate-800 bg-slate-950 px-3 py-3 sm:px-5 md:px-6">

        {/* Back Button */}
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to People"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-slate-800 hover:text-white md:hidden"
        >
          <ArrowLeft size={22} />
        </button>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-700 font-semibold sm:h-11 sm:w-11">
          {chat.avatarUrl ? (
            <img
              src={
                chat.avatarUrl.startsWith("http")
                  ? chat.avatarUrl
                  : `${BACKEND_URL}${chat.avatarUrl}`
              }
              alt={chat.name}
              className="h-full w-full object-cover"
            />
          ) : (
            chat.name.charAt(0).toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold sm:text-base">
            {chat.name}
          </h2>

          <p className="truncate text-xs">
            {typing ? (
              <span className="font-medium text-green-400">
                Typing...
              </span>
            ) : isOnline ? (
              <span className="font-medium text-green-400">
                Online
              </span>
            ) : chat.lastSeen ? (
              <span className="text-slate-400">
                Last seen{" "}
                {new Date(chat.lastSeen).toLocaleString([], {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            ) : (
              <span className="text-slate-400">Offline</span>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Audio Call */}
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(
                new Event("chatsphere:start-audio-call")
              );
            }}
            aria-label="Start audio call"
            title="Audio Call"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-600 text-white shadow transition hover:bg-green-700 active:scale-95 sm:h-11 sm:w-auto sm:gap-2 sm:px-4"
          >
            <span aria-hidden="true">📞</span>
            <span className="hidden text-sm font-semibold sm:inline">
              Audio
            </span>
          </button>

          {/* Video Call */}
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(
                new Event("chatsphere:start-video-call")
              );
            }}
            aria-label="Start video call"
            title="Video Call"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow transition hover:bg-blue-700 active:scale-95 sm:h-11 sm:w-auto sm:gap-2 sm:px-4"
          >
            <span aria-hidden="true">📹</span>
            <span className="hidden text-sm font-semibold sm:inline">
              Video
            </span>
          </button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
        <MessageList
          messages={messages}
          currentUserId={currentUserId}
          messagesLoading={messagesLoading}
          openDeleteMenu={openDeleteMenu}
          setOpenDeleteMenu={setOpenDeleteMenu}
          onDeleteForMe={onDeleteForMe}
          onDeleteForEveryone={onDeleteForEveryone}
          onEdit={onEdit}
          onReply={(msg) => setReplyTo(msg as Message)}
          onReact={onReact}
        />
      </div>

      {/* Reply Preview */}
      {replyTo && (
        <div className="mx-2 flex min-w-0 shrink-0 items-center justify-between gap-2 rounded-t-xl border border-slate-700 bg-slate-800 px-3 py-2 sm:mx-3 sm:px-4">
          <div className="min-w-0 flex-1 border-l-4 border-blue-400 pl-3">
            <p className="text-xs font-semibold text-blue-300">
              Replying to{" "}
              {replyTo.senderId === currentUserId
                ? "yourself"
                : chat.name}
            </p>

            <p className="truncate text-xs text-slate-300">
              {replyTo.deletedForEveryone
                ? "This message was deleted"
                : replyTo.content}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setReplyTo(null)}
            className="shrink-0 rounded-lg px-2 py-1 text-lg text-slate-400 hover:bg-slate-700 hover:text-white"
            aria-label="Cancel reply"
          >
            ×
          </button>
        </div>
      )}

      {/* Upload Error */}
      {uploadError && (
        <div
          role="alert"
          className="mx-2 mb-2 shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400 sm:mx-3"
        >
          {uploadError}
        </div>
      )}

      {/* Message Input */}
      <div className="z-10 w-full shrink-0 border-t border-slate-800 bg-slate-950 pb-[env(safe-area-inset-bottom)]">
        <MessageInput
          message={message}
          setMessage={setMessage}
          onSend={handleSend}
          onVoiceSend={handleVoiceSend}
          sending={sending}
          uploading={uploading}
          onFileSelect={handleMediaUpload}
          placeholder={
            replyTo
              ? "Write your reply..."
              : `Message ${chat.name}...`
          }
        />
      </div>
    </div>
  );
}
