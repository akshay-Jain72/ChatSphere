
"use client";

import type { ChangeEvent, RefObject } from "react";
const BACKEND_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type ProfileSectionProps = {
  userName: string;
  currentAvatarUrl: string | null;
  avatarUploading: boolean;
  avatarInputRef: RefObject<HTMLInputElement | null>;
  handleAvatarUpload: (event: ChangeEvent<HTMLInputElement>) => void;
};

export default function ProfileSection({
  userName,
  currentAvatarUrl,
  avatarUploading,
  avatarInputRef,
  handleAvatarUpload,
}: ProfileSectionProps) {
  return (
    <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
      {/* Avatar */}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--primary)] text-lg font-semibold text-white">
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

      {/* Account Details */}
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-semibold text-[var(--foreground)]">
          {userName}
        </h2>

        <p className="mt-0.5 text-xs text-[var(--muted)]">
          My Account
        </p>
      </div>

      {/* Small Change Photo Icon */}
      <button
        type="button"
        onClick={() => avatarInputRef.current?.click()}
        disabled={avatarUploading}
        title="Change profile photo"
        aria-label="Change profile photo"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--primary)] disabled:opacity-50"
      >
        {avatarUploading ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--muted)] border-t-[var(--primary)]" />
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z" />
            <circle cx="12" cy="13" r="3" />
          </svg>
        )}
      </button>

      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarUpload}
      />
    </div>
  );
}
