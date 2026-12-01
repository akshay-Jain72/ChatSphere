
"use client";

import type { FormEvent, Dispatch, SetStateAction } from "react";
import type { Chat } from "../types";

type CreateGroupModalProps = {
  isOpen: boolean;
  groupName: string;
  setGroupName: (value: string) => void;
  groupDescription: string;
  setGroupDescription: (value: string) => void;
  creating: boolean;
  chats: Chat[];
  selectedMembers: string[];
  setSelectedMembers: Dispatch<SetStateAction<string[]>>;
  onClose: () => void;
  onCreate: () => void;
};

export default function CreateGroupModal({
  isOpen,
  groupName,
  setGroupName,
  groupDescription,
  setGroupDescription,
  creating,
  chats,
  selectedMembers,
  setSelectedMembers,
  onClose,
  onCreate,
}: CreateGroupModalProps) {
  if (!isOpen) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!groupName.trim() || creating) return;

    onCreate();
  };

  function toggleMember(memberId: string, checked: boolean) {
    setSelectedMembers((previous) =>
      checked
        ? [...previous, memberId]
        : previous.filter((id) => id !== memberId)
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden rounded-none border border-slate-700 bg-slate-950 text-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold">Create New Group</h2>
            <p className="mt-1 text-xs text-slate-400">
              Create a group and invite people
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-2xl text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            ×
          </button>
        </div>

        {/* Form Content */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {/* Group Name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Group Name
            </label>

            <input
              type="text"
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              placeholder="Enter group name"
              maxLength={60}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Description
              <span className="ml-1 text-xs text-slate-500">
                (Optional)
              </span>
            </label>

            <textarea
              value={groupDescription}
              onChange={(event) => setGroupDescription(event.target.value)}
              placeholder="Enter group description"
              rows={3}
              maxLength={300}
              className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Select Members */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-300">
                Select Members
              </label>

              <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-400">
                {selectedMembers.length} selected
              </span>
            </div>

            <div className="max-h-64 space-y-1 overflow-y-auto overscroll-contain rounded-xl border border-slate-700 bg-slate-900/50 p-2">
              {chats.map((chat) => (
                <label
                  key={chat.id}
                  className="flex cursor-pointer items-center gap-3 rounded-lg p-3 transition hover:bg-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(chat.id)}
                    onChange={(event) =>
                      toggleMember(chat.id, event.target.checked)
                    }
                    className="h-4 w-4 shrink-0 accent-blue-500"
                  />

                  <span className="min-w-0 flex-1 truncate text-sm text-slate-200">
                    {chat.name}
                  </span>
                </label>
              ))}

              {chats.length === 0 && (
                <p className="p-5 text-center text-sm text-slate-500">
                  No users available
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 gap-3 border-t border-slate-800 bg-slate-950 p-4 sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-slate-800 px-4 py-3 text-sm font-medium transition hover:bg-slate-700 sm:flex-none"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!groupName.trim() || creating}
            className="flex-1 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            {creating ? "Creating..." : "Create Group"}
          </button>
        </div>
      </form>
    </div>
  );
}
