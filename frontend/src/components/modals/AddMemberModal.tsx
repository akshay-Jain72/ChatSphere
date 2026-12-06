
"use client";

import type { Chat } from "../types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type AddMemberModalProps = {
  isOpen: boolean;
  search: string;
  setSearch: (value: string) => void;
  availableUsers: Chat[];
  addingMember: string | null;
  onAddMember: (userId: string) => void;
  onClose: () => void;
};

export default function AddMemberModal({
  isOpen,
  search,
  setSearch,
  availableUsers,
  addingMember,
  onAddMember,
  onClose,
}: AddMemberModalProps) {
  if (!isOpen) return null;

  const query = search.toLowerCase().trim();

  const filteredUsers = availableUsers.filter((user) => {
    return (
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-0 sm:p-4">
      <div className="flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden rounded-none border border-slate-700 bg-slate-950 text-white shadow-2xl sm:h-auto sm:max-h-[85vh] sm:max-w-md sm:rounded-2xl">

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold">Add Group Members</h2>
            <p className="mt-1 text-xs text-slate-400">
              Find and add people to your group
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

        {/* Search */}
        <div className="shrink-0 border-b border-slate-800 p-4 sm:px-5">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Users List */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {filteredUsers.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">
              No available users found.
            </p>
          )}

          {filteredUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 transition hover:border-slate-700"
            >
              {/* Avatar */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-600 font-semibold">
                {user.avatarUrl ? (
                  <img
                    src={`${API_BASE_URL}${user.avatarUrl}`}
                    alt={user.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user.name.charAt(0).toUpperCase()
                )}
              </div>

              {/* User Details */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {user.name}
                </p>

                <p className="truncate text-xs text-slate-400">
                  {user.email}
                </p>
              </div>

              {/* Add Button */}
              <button
                type="button"
                onClick={() => onAddMember(user.id)}
                disabled={addingMember !== null}
                className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addingMember === user.id ? "Adding..." : "Add"}
              </button>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-slate-800 bg-slate-950 p-4 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-800 py-3 text-sm font-medium transition hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
