
"use client";

import { useState } from "react";
import type { ChangeEvent, RefObject } from "react";
import type { Group, GroupMessage } from "../types";
import { apiUpload } from "@/lib/api";

import GroupHeader from "../group/GroupHeader";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import GroupCall from "@/components/call/GroupCall";

type GroupChatProps = {
  group: Group;
  messages: GroupMessage[];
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

  groupAvatarUploading: boolean;
  groupAvatarInputRef: RefObject<HTMLInputElement | null>;
  handleGroupAvatarUpload: (event: ChangeEvent<HTMLInputElement>) => void;

  onAddMember: () => void;
  onManageMembers: () => void;
  getSenderName: (senderId: string) => string;
  onBack: () => void;
};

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

export default function GroupChat({
  group,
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
  groupAvatarUploading,
  groupAvatarInputRef,
  handleGroupAvatarUpload,
  onAddMember,
  onManageMembers,
  getSenderName,
  onBack,
}: GroupChatProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [replyState, setReplyState] = useState<{
    groupId: string;
    message: GroupMessage | null;
  }>({
    groupId: group.id,
    message: null,
  });

  const replyTo =
    replyState.groupId === group.id ? replyState.message : null;

  const setReplyTo = (msg: GroupMessage | null) => {
    setReplyState({
      groupId: group.id,
      message: msg,
    });
  };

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
      setUploadError("File size cannot exceed 50 MB.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();

    formData.append("file", file);

    if (replyTo?.id) {
      formData.append("replyToId", replyTo.id);
    }

    try {
      setUploading(true);

      await apiUpload(
        `/groups/${group.id}/messages/media`,
        formData
      );

      setReplyTo(null);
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
    const extension = audio.type.includes("mp4") ? "m4a" : "webm";

    formData.append("file", audio, `voice-message.${extension}`);

    if (replyTo?.id) {
      formData.append("replyToId", replyTo.id);
    }

    try {
      setUploading(true);

      await apiUpload(
        `/groups/${group.id}/messages/media`,
        formData
      );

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
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-900 text-white">
      <GroupHeader
        group={group}
        currentUserId={currentUserId}
        groupAvatarUploading={groupAvatarUploading}
        groupAvatarInputRef={groupAvatarInputRef}
        handleGroupAvatarUpload={handleGroupAvatarUpload}
        onAddMember={onAddMember}
        onManageMembers={onManageMembers}
        onBack={onBack}
      />

      <GroupCall
        groupId={group.id}
        groupName={group.name}
        currentUserId={currentUserId}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <MessageList
          messages={messages}
          currentUserId={currentUserId}
          messagesLoading={messagesLoading}
          openDeleteMenu={openDeleteMenu}
          setOpenDeleteMenu={setOpenDeleteMenu}
          onDeleteForMe={onDeleteForMe}
          onDeleteForEveryone={onDeleteForEveryone}
          getSenderName={getSenderName}
          onEdit={onEdit}
          onReply={(msg) => setReplyTo(msg as GroupMessage)}
          onReact={onReact}
          canDeleteForEveryone={(msg) =>
            msg.senderId === currentUserId ||
            group.createdById === currentUserId ||
            group.members.some(
              (member) =>
                member.userId === currentUserId &&
                member.role === "ADMIN"
            )
          }
        />
      </div>

      {/* Upload error */}
      {uploadError && (
        <div className="mx-3 mb-2 flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          <span>{uploadError}</span>

          <button
            type="button"
            onClick={() => setUploadError("")}
            className="ml-3 text-lg"
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* Uploading indicator */}
      {uploading && (
        <div className="px-4 pb-2 text-xs text-blue-300">
          Uploading media...
        </div>
      )}

      {/* Reply Preview */}
      {replyTo && (
        <div className="mx-3 flex items-center justify-between rounded-t-xl border border-slate-700 bg-slate-800 px-4 py-2">
          <div className="min-w-0 border-l-4 border-blue-400 pl-3">
            <p className="text-xs font-semibold text-blue-300">
              Replying to {getSenderName(replyTo.senderId)}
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
            className="ml-3 rounded-lg px-2 py-1 text-lg text-slate-400 hover:bg-slate-700 hover:text-white"
            aria-label="Cancel reply"
          >
            ×
          </button>
        </div>
      )}

      <MessageInput
        message={message}
        setMessage={setMessage}
        onSend={handleSend}
        onVoiceSend={handleVoiceSend}
        sending={sending || uploading}
        onFileSelect={handleMediaUpload}
        uploading={uploading}
        placeholder={
          replyTo
            ? "Write your reply..."
            : `Message in ${group.name}...`
        }
      />
    </div>
  );
}
