
"use client";

import type { ChangeEvent, RefObject } from "react";
import type { Group } from "../types";

import {
  Phone,
  Video,
  Camera,
  UserPlus,
  Users,
  LoaderCircle,
  ArrowLeft,
} from "lucide-react";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type GroupHeaderProps = {
  group: Group;
  currentUserId: string;
  groupAvatarUploading: boolean;
  groupAvatarInputRef: RefObject<HTMLInputElement | null>;
  handleGroupAvatarUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onAddMember: () => void;
  onManageMembers: () => void;
  onBack: () => void;
};

export default function GroupHeader({
  group,
  currentUserId,
  groupAvatarUploading,
  groupAvatarInputRef,
  handleGroupAvatarUpload,
  onAddMember,
  onManageMembers,
  onBack,
}: GroupHeaderProps) {
  const currentMember = group.members?.find(
    (member) => member.userId === currentUserId
  );

  const isAdmin =
    currentMember?.role === "ADMIN" ||
    group.createdById === currentUserId;

  const startGroupAudioCall = () => {
    window.dispatchEvent(
      new Event("chatsphere:start-group-audio-call")
    );
  };

  const startGroupVideoCall = () => {
    window.dispatchEvent(
      new Event("chatsphere:start-group-video-call")
    );
  };

  const iconButton =
    "group relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-800/80 text-slate-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400/50 hover:bg-slate-700 hover:text-white hover:shadow-lg hover:shadow-blue-500/10 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:w-10";

  const tooltip =
    "pointer-events-none absolute left-1/2 top-full z-50 mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-xl transition-all duration-200 group-hover:opacity-100 sm:block";

  return (
    <header className="relative z-20 flex min-h-[68px] shrink-0 items-center justify-between gap-2 border-b border-slate-700/60 bg-slate-950/95 px-3 py-3 shadow-lg shadow-black/10 backdrop-blur-xl sm:min-h-[76px] sm:gap-3 sm:px-5 lg:px-6">

      {/* Group Information */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">

        {/* Back Button */}
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to People"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-slate-800 hover:text-white md:hidden"
        >
          <ArrowLeft size={22} />
        </button>

        <div className="relative shrink-0 rounded-2xl bg-gradient-to-br from-violet-500 via-blue-500 to-cyan-400 p-[2px] shadow-lg shadow-blue-500/10">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[14px] bg-slate-800 text-lg font-bold text-white sm:h-12 sm:w-12">
            {group.avatarUrl ? (
              <img
                src={`${API_BASE_URL}${group.avatarUrl}`}
                alt={group.name}
                className="h-full w-full object-cover"
              />
            ) : (
              group.name.charAt(0).toUpperCase()
            )}
          </div>
        </div>

        <div className="min-w-0">
          <h2 className="max-w-[110px] truncate text-sm font-bold tracking-wide text-white sm:max-w-[260px] sm:text-base">
            {group.name}
          </h2>

          <div className="mt-1 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_7px_rgba(52,211,153,0.7)]" />
            <p className="text-[10px] font-medium text-slate-400 sm:text-xs">
              {group.members?.length ?? 0} members
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">

        {/* Group Audio Call */}
        <button
          type="button"
          onClick={startGroupAudioCall}
          title="Group Audio Call"
          aria-label="Start group audio call"
          className={`${iconButton} hover:!border-emerald-500/40 hover:!bg-emerald-500/10 hover:!text-emerald-400`}
        >
          <Phone size={17} />
          <span className={tooltip}>Audio Call</span>
        </button>

        {/* Group Video Call */}
        <button
          type="button"
          onClick={startGroupVideoCall}
          title="Group Video Call"
          aria-label="Start group video call"
          className={`${iconButton} hover:!border-blue-500/40 hover:!bg-blue-500/10 hover:!text-blue-400`}
        >
          <Video size={18} />
          <span className={tooltip}>Video Call</span>
        </button>

        {isAdmin && (
          <>
            <div className="mx-0.5 hidden h-7 w-px bg-slate-700 sm:block" />

            {/* Change Group Photo */}
            <button
              type="button"
              onClick={() => groupAvatarInputRef.current?.click()}
              disabled={groupAvatarUploading}
              title="Change Group Photo"
              aria-label="Change group photo"
              className={iconButton}
            >
              {groupAvatarUploading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Camera size={17} />
              )}
              <span className={tooltip}>
                {groupAvatarUploading ? "Uploading..." : "Change Photo"}
              </span>
            </button>

            <input
              ref={groupAvatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleGroupAvatarUpload}
            />

            {/* Add Member */}
            <button
              type="button"
              onClick={onAddMember}
              title="Add Member"
              aria-label="Add member"
              className={iconButton}
            >
              <UserPlus size={17} />
              <span className={tooltip}>Add Member</span>
            </button>

            {/* Manage Members */}
            <button
              type="button"
              onClick={onManageMembers}
              title="Manage Members"
              aria-label="Manage members"
              className={iconButton}
            >
              <Users size={17} />
              <span className={tooltip}>Manage Members</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
