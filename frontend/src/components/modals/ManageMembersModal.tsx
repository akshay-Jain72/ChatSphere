
"use client";

import type { Group } from "../types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type ManageMembersModalProps = {
  isOpen: boolean;
  group: Group;
  currentUserId: string;
  processingMemberId: string | null;
  onUpdateRole: (userId: string, role: "ADMIN" | "MEMBER") => void;
  onRemoveMember: (userId: string) => void;
  onClose: () => void;
};

export default function ManageMembersModal({
  isOpen,
  group,
  currentUserId,
  processingMemberId,
  onUpdateRole,
  onRemoveMember,
  onClose,
}: ManageMembersModalProps) {
  if (!isOpen) return null;

  const isCreator = group.createdById === currentUserId;

  const currentMember = group.members?.find(
    (member) => member.userId === currentUserId
  );

  const isAdmin = currentMember?.role === "ADMIN";
  const canManage = isCreator || isAdmin;

  if (!canManage) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-0 sm:p-4">
      <div className="flex h-[100dvh] max-h-[100dvh] w-full flex-col rounded-none border border-slate-700 bg-slate-950 p-4 text-white shadow-2xl sm:h-auto sm:max-h-[85vh] sm:max-w-lg sm:rounded-2xl sm:p-6">

        {/* Header */}
        <div className="mb-5 flex shrink-0 items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Manage Members</h2>
            <p className="mt-1 text-xs text-slate-400">
              {group.members?.length ?? 0} group members
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ×
          </button>
        </div>

        {/* Members List */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain">
          {group.members?.map((member) => {
            const isSelf = member.userId === currentUserId;
            const isMemberCreator = member.userId === group.createdById;
            const isMemberAdmin = member.role === "ADMIN";
            const isProcessing = processingMemberId === member.userId;

            const canChangeRole =
              isCreator && !isSelf && !isMemberCreator;

            const canRemove =
              !isSelf &&
              !isMemberCreator &&
              (isCreator || (!isMemberAdmin && isAdmin));

            return (
              <div
                key={member.id}
                className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-900 p-3"
              >
                {/* Avatar */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-600 font-semibold">
                  {member.user.avatarUrl ? (
                    <img
                      src={`${API_BASE_URL}${member.user.avatarUrl}`}
                      alt={member.user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    member.user.name.charAt(0).toUpperCase()
                  )}
                </div>

                {/* Member Details */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {member.user.name}
                    {isSelf && (
                      <span className="ml-1 text-xs text-slate-400">
                        (You)
                      </span>
                    )}
                  </p>

                  <p className="truncate text-xs text-slate-400">
                    {member.user.email}
                  </p>

                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      isMemberCreator
                        ? "bg-purple-500/20 text-purple-300"
                        : isMemberAdmin
                          ? "bg-blue-500/20 text-blue-300"
                          : "bg-slate-700 text-slate-300"
                    }`}
                  >
                    {isMemberCreator
                      ? "Group Creator"
                      : isMemberAdmin
                        ? "Admin"
                        : "Member"}
                  </span>
                </div>

                {/* Member Actions */}
                <div className="flex flex-wrap gap-2">
                  {canChangeRole && (
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() =>
                        onUpdateRole(
                          member.userId,
                          isMemberAdmin ? "MEMBER" : "ADMIN"
                        )
                      }
                      className="rounded-lg bg-blue-600 px-2.5 py-2 text-xs font-medium hover:bg-blue-500 disabled:opacity-50"
                    >
                      {isProcessing
                        ? "Please wait..."
                        : isMemberAdmin
                          ? "Make Member"
                          : "Make Admin"}
                    </button>
                  )}

                  {canRemove && (
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Remove ${member.user.name} from this group?`
                          )
                        ) {
                          onRemoveMember(member.userId);
                        }
                      }}
                      className="rounded-lg bg-red-500/10 px-2.5 py-2 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      {isProcessing ? "Please wait..." : "Remove"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full shrink-0 rounded-xl bg-slate-800 py-3 text-sm font-medium hover:bg-slate-700"
        >
          Close
        </button>
      </div>
    </div>
  );
}
