
"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, RefObject } from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  UserRound,
} from "lucide-react";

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
  const [isOpen, setIsOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close profile when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const avatarUrl = currentAvatarUrl
    ? currentAvatarUrl.startsWith("http")
      ? currentAvatarUrl
      : `${BACKEND_URL}${currentAvatarUrl}`
    : null;

  return (
    <div
      ref={profileRef}
      className="border-b border-[var(--border)] px-3 py-3"
    >
      {/* Profile Toggle */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-[var(--surface-hover)]"
      >
        {/* Avatar */}
        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--primary)] text-lg font-semibold text-white ring-2 ring-[var(--border)]">
          {avatarUrl ? (
            <img
              src={avatarUrl}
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

        {/* Expand Icon */}
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--muted)]">
          {isOpen ? (
            <ChevronUp size={18} />
          ) : (
            <ChevronDown size={18} />
          )}
        </div>
      </button>

      {/* Expandable Profile Details */}
      {isOpen && (
        <div className="mt-2 animate-in fade-in slide-in-from-top-1 duration-200 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
              <UserRound size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs text-[var(--muted)]">
                Account name
              </p>

              <p className="truncate text-sm font-medium text-[var(--foreground)]">
                {userName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            disabled={avatarUploading}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)]/10 px-3 py-2.5 text-sm font-medium text-[var(--primary)] transition hover:bg-[var(--primary)]/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {avatarUploading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Camera size={16} />
            )}

            {avatarUploading ? "Uploading photo..." : "Change profile photo"}
          </button>
        </div>
      )}

      {/* Hidden File Input */}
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
