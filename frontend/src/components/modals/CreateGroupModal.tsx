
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 p-5 text-white shadow-2xl sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">Create New Group</h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ×
          </button>
        </div>

        <label className="mb-2 block text-sm text-slate-300">
          Group Name
        </label>

        <input
          type="text"
          value={groupName}
          onChange={(event) => setGroupName(event.target.value)}
          placeholder="Enter group name"
          maxLength={60}
          required
          className="mb-4 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm outline-none focus:border-blue-500"
        />

        <label className="mb-2 block text-sm text-slate-300">
          Description (optional)
        </label>

        <textarea
          value={groupDescription}
          onChange={(event) => setGroupDescription(event.target.value)}
          placeholder="Enter group description"
          rows={3}
          maxLength={300}
          className="mb-5 w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm outline-none focus:border-blue-500"
        />

        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm text-slate-300">
              Select Members
            </label>
            <span className="text-xs text-blue-400">
              {selectedMembers.length} selected
            </span>
          </div>

          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-700 p-2">
            {chats.map((chat) => (
              <label
                key={chat.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-slate-800"
              >
                <input
                  type="checkbox"
                  checked={selectedMembers.includes(chat.id)}
                  onChange={(event) =>
                    toggleMember(chat.id, event.target.checked)
                  }
                  className="h-4 w-4 accent-blue-500"
                />

                <span className="text-sm">{chat.name}</span>
              </label>
            ))}

            {chats.length === 0 && (
              <p className="p-3 text-center text-sm text-slate-500">
                No users available
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm hover:bg-slate-700"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!groupName.trim() || creating}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create Group"}
          </button>
        </div>
      </form>
    </div>
  );
}
