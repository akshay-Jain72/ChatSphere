
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type CallParticipant = {
  id: string;
  name: string;
  avatarUrl: string | null;
  status: string;
};

type CallHistoryItem = {
  id: string;
  scope: string;
  type: string;
  status: string;
  callStatus: string;
  callerId: string | null;
  receiverId: string | null;
  groupId: string | null;
  caller: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
  receiver: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
  group: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
  participants: CallParticipant[];
  startedAt: string;
  connectedAt: string | null;
  endedAt: string | null;
  durationSeconds: number | null;
};

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${BACKEND_URL}/api`;

const getMediaUrl = (url: string | null) => {
  if (!url) return "";
  return url.startsWith("http") ? url : `${BACKEND_URL}${url}`;
};

export default function CallHistoryPage() {
  const router = useRouter();

  const [calls, setCalls] = useState<CallHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Fetch call history
  const fetchCalls = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`${API_URL}/calls`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load call history"
        );
      }

      setCalls(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Load history when page opens
 
  useEffect(() => {
  const timer = setTimeout(() => {
    void fetchCalls();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchCalls]);

  // Delete individual call
  const deleteCall = async (callId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this call from your history?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(callId);

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`${API_URL}/calls/${callId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to delete call"
        );
      }

      setCalls((previous) =>
        previous.filter((call) => call.id !== callId)
      );
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Unable to delete call"
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Format call duration
  const formatDuration = (seconds: number | null) => {
    if (seconds === null || seconds === undefined) {
      return "Not connected";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes === 0) {
      return `${remainingSeconds}s`;
    }

    return `${minutes}m ${remainingSeconds}s`;
  };

  // Format call date
  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Unknown date";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Get displayed call name
  const getCallName = (call: CallHistoryItem) => {
    if (call.scope.toUpperCase() === "GROUP" && call.group) {
      return call.group.name;
    }

    if (call.caller && call.receiver) {
      return `${call.caller.name} ↔ ${call.receiver.name}`;
    }

    return "Unknown contact";
  };

  // Get call status
  const getCallStatus = (call: CallHistoryItem) => {
    const status = (
      call.callStatus || call.status || ""
    ).toUpperCase();

    if (status.includes("MISS")) {
      return {
        label: "Missed",
        color: "text-red-500",
        icon: "↙",
      };
    }

    if (status.includes("REJECT")) {
      return {
        label: "Rejected",
        color: "text-red-500",
        icon: "✕",
      };
    }

    if (status.includes("CANCEL")) {
      return {
        label: "Cancelled",
        color: "text-yellow-500",
        icon: "↗",
      };
    }

    if (
      status.includes("COMPLETE") ||
      status.includes("END")
    ) {
      return {
        label: "Completed",
        color: "text-green-500",
        icon: "✓",
      };
    }

    return {
      label: status || "Unknown",
      color: "text-[var(--muted)]",
      icon: "•",
    };
  };

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border)] bg-[var(--sidebar)] px-4 py-4 sm:px-8">

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] transition hover:bg-[var(--surface-hover)]"
            title="Go back"
          >
            ←
          </button>

          <div>
            <h1 className="text-xl font-bold sm:text-2xl">
              Call History
            </h1>

            <p className="text-xs text-[var(--muted)]">
              Your recent calls
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchCalls}
          disabled={loading}
          className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--surface-hover)] disabled:opacity-50"
        >
          ↻ Refresh
        </button>
      </header>

      {/* Main Content */}
      <section className="mx-auto max-w-4xl px-4 py-6 sm:px-8">

        {/* Summary */}
        <div className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--muted)]">
                Total calls
              </p>

              <h2 className="mt-1 text-3xl font-bold">
                {calls.length}
              </h2>
            </div>

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-2xl">
              📞
            </div>
          </div>
        </div>

        {/* Recent Activity Heading */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)]">
            Recent Activity
          </h2>

          <span className="text-xs text-[var(--muted)]">
            {calls.length} calls
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-10 text-center">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />

            <p className="text-sm text-[var(--muted)]">
              Loading call history...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-center">
            <p className="font-medium text-red-500">
              {error}
            </p>

            <button
              type="button"
              onClick={fetchCalls}
              className="mt-4 rounded-xl bg-[var(--primary)] px-5 py-2 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && calls.length === 0 && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] px-5 py-16 text-center">
            <div className="mb-4 text-5xl">
              📞
            </div>

            <h3 className="text-lg font-semibold">
              No calls yet
            </h3>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Your incoming and outgoing calls will appear here.
            </p>
          </div>
        )}

        {/* Call List */}
        {!loading && !error && calls.length > 0 && (
          <div className="space-y-3">
            {calls.map((call) => {
              const callStatus = getCallStatus(call);

              const isVideo =
                call.type.toUpperCase() === "VIDEO";

              const isGroup =
                call.scope.toUpperCase() === "GROUP";

              return (
                <div
                  key={call.id}
                  className="group flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-4 transition hover:border-[var(--primary)]/50 sm:gap-4 sm:p-5"
                >
                  {/* Avatar */}
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--primary)]/15 text-xl sm:h-14 sm:w-14">
                    {isGroup ? (
                      call.group?.avatarUrl ? (
                        <img
                          src={getMediaUrl(call.group.avatarUrl)}
                          alt={call.group.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "👥"
                      )
                    ) : call.caller?.avatarUrl ? (
                      <img
                        src={getMediaUrl(call.caller.avatarUrl)}
                        alt={call.caller.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      "👤"
                    )}
                  </div>

                  {/* Call Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold sm:text-base">
                        {getCallName(call)}
                      </h3>

                      {isGroup && (
                        <span className="rounded-md bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-500">
                          GROUP
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[var(--muted)]">
                        {isVideo ? "📹 Video call" : "📞 Audio call"}
                      </span>

                      <span className="text-[var(--muted)]">
                        ·
                      </span>

                      <span className={`font-medium ${callStatus.color}`}>
                        {callStatus.icon} {callStatus.label}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                      <span>
                        {formatDate(call.startedAt)}
                      </span>

                      <span>·</span>

                      <span>
                        {formatDuration(call.durationSeconds)}
                      </span>
                    </div>

                    {isGroup && call.participants?.length > 0 && (
                      <p className="mt-2 truncate text-xs text-[var(--muted)]">
                        {call.participants
                          .map((participant) => participant.name)
                          .join(", ")}
                      </p>
                    )}
                  </div>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => deleteCall(call.id)}
                    disabled={deletingId === call.id}
                    title="Remove from call history"
                    aria-label="Delete call history item"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] opacity-100 transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    {deletingId === call.id ? "..." : "🗑"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
