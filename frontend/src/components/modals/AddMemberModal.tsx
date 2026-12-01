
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-slate-700 bg-slate-950 p-5 text-white shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Add Group Members</h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ×
          </button>
        </div>

        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or email..."
          className="mb-4 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm outline-none focus:border-blue-500"
        />

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
          {filteredUsers.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">
              No available users found.
            </p>
          )}

          {filteredUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-3 rounded-xl bg-slate-900 p-3"
            >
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

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {user.name}
                </p>

                <p className="truncate text-xs text-slate-400">
                  {user.email}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onAddMember(user.id)}
                disabled={addingMember !== null}
                className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold hover:bg-blue-500 disabled:opacity-50"
              >
                {addingMember === user.id ? "Adding..." : "Add"}
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl bg-slate-800 py-3 text-sm font-medium hover:bg-slate-700"
        >
          Close
        </button>
      </div>
    </div>
  );
}
