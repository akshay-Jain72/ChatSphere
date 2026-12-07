
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ChangeEvent, RefObject } from "react";
import type { Chat, Group } from "../types";
const BACKEND_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type Section = "people" | "groups" | "calls";

type ChatSidebarProps = {
  userName: string;
  currentAvatarUrl: string | null;
  avatarUploading: boolean;
  avatarInputRef: RefObject<HTMLInputElement | null>;
  unreadChats: Record<string, number>;
  unreadGroups: Record<string, number>;
  handleAvatarUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  logout: () => void;
  search: string;
  setSearch: (value: string) => void;
  filteredChats: Chat[];
  loading: boolean;
  error: string;
  selectedChat: Chat | null;
  selectChat: (chat: Chat) => void;
  onlineUserIds: string[];
  groups: Group[];
  selectedGroup: Group | null;
  selectGroup: (group: Group) => void;
  onCreateGroup: () => void;
};

export default function ChatSidebar({
  userName,
  currentAvatarUrl,
  avatarUploading,
  avatarInputRef,
  handleAvatarUpload,
  logout,
  search,
  setSearch,
  filteredChats,
  loading,
  error,
  selectedChat,
  selectChat,
  onlineUserIds,
  groups,
  selectedGroup,
  selectGroup,
  onCreateGroup,
  unreadChats,
  unreadGroups,
}: ChatSidebarProps) {
  const router = useRouter();

  const [activeSection, setActiveSection] =
    useState<Section>("people");

  const [profileOpen, setProfileOpen] = useState(false);

  const openSettings = () => {
    setProfileOpen(false);
    router.push("/settings");
  };

  return (
    <aside
      className={`${
        selectedChat || selectedGroup ? "hidden md:flex" : "flex"
      } h-full w-full shrink-0 flex-col border-r border-[var(--border)] bg-[var(--sidebar)] text-[var(--foreground)] md:w-80`}
    >
      {/* Header */}
      <div className="flex items-center border-b border-[var(--border)] px-4 py-4">
        <h1 className="text-xl font-bold tracking-wide text-[var(--primary)]">
          ChatSphere
        </h1>
      </div>

      {/* Compact Navigation */}
     <div className="relative flex min-w-0 items-center gap-3 border-b border-[var(--border)] px-4 py-3">
        <button
          type="button"
          onClick={() => setActiveSection("people")}
          className={`relative pb-2 text-sm font-medium transition ${
            activeSection === "people"
              ? "text-[var(--primary)]"
              : "text-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          People
          {activeSection === "people" && (
            <span className="absolute -bottom-3 left-0 h-0.5 w-full rounded-full bg-[var(--primary)]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection("groups")}
          className={`relative pb-2 text-sm font-medium transition ${
            activeSection === "groups"
              ? "text-[var(--primary)]"
              : "text-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          Groups
          {activeSection === "groups" && (
            <span className="absolute -bottom-3 left-0 h-0.5 w-full rounded-full bg-[var(--primary)]" />
          )}
        </button>


        <button
  type="button"
  onClick={() => {
  setActiveSection("calls");
  router.push("/call-history");
}}
  className={`relative pb-2 text-sm font-medium transition ${
    activeSection === "calls"
      ? "text-[var(--primary)]"
      : "text-[var(--muted)] hover:text-[var(--foreground)]"
  }`}
>
  Calls
  {activeSection === "calls" && (
    <span className="absolute -bottom-3 left-0 h-0.5 w-full rounded-full bg-[var(--primary)]" />
  )}
</button>

        <button
          type="button"
          onClick={openSettings}
          className="pb-2 text-sm font-medium text-[var(--muted)] transition hover:text-[var(--primary)]"
        >
          Settings
        </button>

        {/* Profile Avatar */}
        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setProfileOpen((previous) => !previous)}
            title="My Account"
            aria-label="Open profile menu"
            aria-expanded={profileOpen}
            className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[var(--primary)] text-sm font-semibold text-white ring-2 ring-transparent transition hover:ring-[var(--primary)]"
          >
            {currentAvatarUrl ? (
              <img
               src={
  currentAvatarUrl?.startsWith("http")
    ? currentAvatarUrl
    : `${BACKEND_URL}${currentAvatarUrl}`
}
                alt="My profile"
                className="h-full w-full object-cover"
              />
            ) : (
              userName.charAt(0).toUpperCase()
            )}
          </button>

          {/* Profile Dropdown */}
          {profileOpen && (
            <div className="absolute right-0 top-11 z-50 w-60 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--sidebar)] shadow-xl">
              <div className="flex items-center gap-3 border-b border-[var(--border)] p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--primary)] font-semibold text-white">
                  {currentAvatarUrl ? (
                   <img
  src={
    currentAvatarUrl.startsWith("http")
      ? currentAvatarUrl
      : `${BACKEND_URL}${currentAvatarUrl}`
  }
  alt="My profile"
  className="h-full w-full object-cover"
/>
                  ) : (
                    userName.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {userName}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    My Account
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={avatarUploading}
                onClick={() => {
                  avatarInputRef.current?.click();
                  setProfileOpen(false);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-[var(--surface-hover)] disabled:opacity-50"
              >
                <span>📷</span>
                {avatarUploading ? "Uploading..." : "Change Photo"}
              </button>

              <button
                type="button"
                onClick={openSettings}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-[var(--surface-hover)]"
              >
                <span>⚙️</span>
                Account Settings
              </button>

              <div className="border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-red-500 transition hover:bg-red-500/10"
                >
                  <span>↪</span>
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Hidden Avatar Upload Input */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarUpload}
        />
      </div>

      {/* Search */}
      <div className="p-4">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={
            activeSection === "people"
              ? "Search people..."
              : "Search groups..."
          }
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
        />
      </div>

      {/* People */}
      {activeSection === "people" && (
        <>
          <div className="flex items-center justify-between px-4 pb-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Your People
            </h2>
            <span className="text-xs text-[var(--muted)]">
              {filteredChats.length}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-2">
            {loading && (
              <p className="px-3 py-4 text-sm text-[var(--muted)]">
                Loading people...
              </p>
            )}

            {!loading && error && (
              <p className="px-3 py-4 text-sm text-red-500">{error}</p>
            )}

            {!loading && !error && filteredChats.length === 0 && (
              <p className="px-3 py-4 text-sm text-[var(--muted)]">
                No people found.
              </p>
            )}

            {filteredChats.map((chat) => {
              const isOnline = onlineUserIds.includes(chat.id);
              const isSelected = selectedChat?.id === chat.id;
              const unreadCount = unreadChats[chat.id] ?? 0;

              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => selectChat(chat)}
                  className={`mb-1 flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                    isSelected
                      ? "bg-[var(--primary)]/15 ring-1 ring-[var(--primary)]/40"
                      : "hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  <div className="relative h-11 w-11 shrink-0">
                    <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[var(--surface-hover)] font-semibold">
                      {chat.avatarUrl ? (
                        <img
                          src={
  chat.avatarUrl?.startsWith("http")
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

                    <span
                      className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[var(--sidebar)] ${
                        isOnline ? "bg-green-500" : "bg-gray-500"
                      }`}
                    />

                    {unreadCount > 0 && (
                      <span className="absolute -right-2 -top-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[var(--sidebar)] bg-[var(--primary)] px-1 text-[10px] font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium">
                        {chat.name}
                      </p>
                      <span className={`shrink-0 text-[10px] ${
                        isOnline ? "text-green-500" : "text-[var(--muted)]"
                      }`}>
                        {isOnline ? "Online" : "Offline"}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[var(--muted)]">
                      {chat.lastMessage || chat.email}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Groups */}
      {activeSection === "groups" && (
        <>
          <div className="flex items-center justify-between px-4 pb-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Your Groups
            </h2>
            <button
              type="button"
              onClick={onCreateGroup}
              className="rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
            >
              + Create
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-2">
            {groups.filter((group) =>
              group.name.toLowerCase().includes(search.toLowerCase())
            ).length === 0 && (
              <p className="px-3 py-4 text-sm text-[var(--muted)]">
                No groups found.
              </p>
            )}

            {groups
              .filter((group) =>
                group.name.toLowerCase().includes(search.toLowerCase())
              )
              .map((group) => {
                const isSelected = selectedGroup?.id === group.id;
                const unreadCount = unreadGroups[group.id] ?? 0;

                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => selectGroup(group)}
                    className={`mb-1 flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                      isSelected
                        ? "bg-[var(--primary)]/15 ring-1 ring-[var(--primary)]/40"
                        : "hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <div className="relative h-11 w-11 shrink-0">
                      <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-purple-600 font-semibold text-white">
                        {group.avatarUrl ? (
                          <img
                            src={
  group.avatarUrl?.startsWith("http")
    ? group.avatarUrl
    : `${BACKEND_URL}${group.avatarUrl}`
}
                            alt={group.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          group.name.charAt(0).toUpperCase()
                        )}
                      </div>

                      {unreadCount > 0 && (
                        <span className="absolute -right-2 -top-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[var(--sidebar)] bg-[var(--primary)] px-1 text-[10px] font-bold text-white">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {group.name}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {group.members?.length ?? 0} members
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>
        </>
      )}

      {/* Footer */}
      <div className="border-t border-[var(--border)] px-4 py-3">
        <p className="text-center text-xs text-[var(--muted)]">
          ChatSphere · Stay Connected
        </p>
      </div>
    </aside>
  );
}
