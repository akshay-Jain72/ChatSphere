
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import socket from "@/lib/socket";

import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Phone,
  Users,
  X,
  Volume2,
} from "lucide-react";

type GroupCallProps = {
  groupId: string;
  groupName: string;
  currentUserId: string;
};

type Participant = {
  userId: string;
  mode?: "audio" | "video";
};

type CallMode = "audio" | "video";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export default function GroupCall({
  groupId,
  groupName,
  currentUserId,
}: GroupCallProps) {
  const [mode, setMode] = useState<CallMode>("audio");
  const [active, setActive] = useState(false);
  const [incoming, setIncoming] = useState<CallMode | null>(null);
  const [participants, setParticipants] = useState<string[]>([]);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [error, setError] = useState("");

  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const remoteStreamsRef = useRef<Map<string, MediaStream>>(new Map());
  const pendingCandidatesRef = useRef<Map<string, RTCIceCandidateInit[]>>(
    new Map()
  );
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());
  const activeRef = useRef(false);
  const modeRef = useRef<CallMode>("audio");

  const stopCall = useCallback(() => {
    activeRef.current = false;

    socket.emit("group-call:leave", { groupId });

    peersRef.current.forEach((peer) => peer.close());
    peersRef.current.clear();
    remoteStreamsRef.current.clear();
    pendingCandidatesRef.current.clear();

    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;

    setParticipants([]);
    setActive(false);
    setIncoming(null);
    setMuted(false);
    setCameraOff(false);
  }, [groupId]);

  const startMedia = useCallback(async (callMode: CallMode) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callMode === "video",
    });

    localStreamRef.current = stream;
    modeRef.current = callMode;
    setMode(callMode);

    return stream;
  }, []);

  const createPeer = useCallback(
    (targetUserId: string) => {
      const existing = peersRef.current.get(targetUserId);

      if (existing) return existing;

      const peer = new RTCPeerConnection(ICE_SERVERS);
      const stream = localStreamRef.current;

      stream?.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      peer.ontrack = (event) => {
        const remoteStream = event.streams[0];

        if (!remoteStream) return;

        remoteStreamsRef.current.set(targetUserId, remoteStream);

        setParticipants((previous) =>
          previous.includes(targetUserId)
            ? previous
            : [...previous, targetUserId]
        );

        const video = videoRefs.current.get(targetUserId);
        const audio = audioRefs.current.get(targetUserId);

        if (video) video.srcObject = remoteStream;
        if (audio) audio.srcObject = remoteStream;
      };

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("group-call:ice-candidate", {
            groupId,
            targetUserId,
            candidate: event.candidate,
          });
        }
      };

      peer.onconnectionstatechange = () => {
        if (
          peer.connectionState === "failed" ||
          peer.connectionState === "closed"
        ) {
          peer.close();
          peersRef.current.delete(targetUserId);
          remoteStreamsRef.current.delete(targetUserId);

          setParticipants((previous) =>
            previous.filter((id) => id !== targetUserId)
          );
        }
      };

      peersRef.current.set(targetUserId, peer);

      return peer;
    },
    [groupId]
  );

  const makeOffer = useCallback(
    async (targetUserId: string) => {
      try {
        if (!activeRef.current || targetUserId === currentUserId) return;

        const peer = createPeer(targetUserId);

        if (peer.signalingState !== "stable") return;

        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);

        socket.emit("group-call:offer", {
          groupId,
          targetUserId,
          offer,
        });
      } catch (err) {
        console.error("Group call offer failed:", err);
      }
    },
    [createPeer, currentUserId, groupId]
  );

const joinCall = useCallback(
  async (callMode: CallMode) => {
    try {
      setError("");

      await startMedia(callMode);

      const response = await new Promise<{
        success: boolean;
        message?: string;
      }>((resolve) => {
        socket.emit(
          "group-call:join",
          {
            groupId,
            mode: callMode,
          },
          resolve
        );
      });

      if (!response?.success) {
        stopCall();

        setError(
          response?.message || "Unable to join group call."
        );

        return false;
      }

      activeRef.current = true;
      setMode(callMode);
      setActive(true);
      setIncoming(null);

      return true;
    } catch (err) {
      console.error("Group call join error:", err);

      stopCall();

      setError(
        "Unable to access microphone or camera, or join the call."
      );

      return false;
    }
  },
  [groupId, startMedia, stopCall]
);



const startCall = useCallback(
  async (callMode: CallMode) => {
    setError("");

    socket.emit(
      "group-call:invite",
      {
        groupId,
        mode: callMode,
      },
      (response: {
        success: boolean;
        message?: string;
      }) => {
        if (!response?.success) {
          setError(response?.message || "Unable to start group call.");
          return;
        }

        void joinCall(callMode);
      }
    );
  },
  [groupId, joinCall]
);

  const toggleMute = () => {
    const next = !muted;

    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });

    setMuted(next);
  };

  const toggleCamera = () => {
    const next = !cameraOff;

    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = !next;
    });

    setCameraOff(next);
  };

  useEffect(() => {
    const startAudio = () => startCall("audio");
    const startVideo = () => startCall("video");

    window.addEventListener("chatsphere:start-group-audio-call", startAudio);
    window.addEventListener("chatsphere:start-group-video-call", startVideo);

    const onIncoming = (data: {
      groupId: string;
      callerId: string;
      mode: CallMode;
    }) => {
      if (
        data.groupId !== groupId ||
        data.callerId === currentUserId ||
        activeRef.current
      ) {
        return;
      }

      setIncoming(data.mode);
    };

    const onParticipants = (data: {
      groupId: string;
      participants: Participant[];
    }) => {
      if (data.groupId !== groupId || !activeRef.current) return;

      setParticipants((previous) => {
        const ids = data.participants
          .map((item) => item.userId)
          .filter((id) => id !== currentUserId);

        return Array.from(new Set([...previous, ...ids]));
      });
    };

    const onParticipantJoined = (data: {
      groupId: string;
      userId: string;
    }) => {
      if (
        data.groupId !== groupId ||
        !activeRef.current ||
        data.userId === currentUserId
      ) {
        return;
      }

      // Existing participants create the offer to the new participant.
      void makeOffer(data.userId);
    };

    const onOffer = async (data: {
      groupId: string;
      fromUserId: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      if (
        data.groupId !== groupId ||
        !activeRef.current ||
        data.fromUserId === currentUserId
      ) {
        return;
      }

      try {
        const peer = createPeer(data.fromUserId);

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );

        const pending =
          pendingCandidatesRef.current.get(data.fromUserId) ?? [];

        for (const candidate of pending) {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        }

        pendingCandidatesRef.current.delete(data.fromUserId);

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        socket.emit("group-call:answer", {
          groupId,
          targetUserId: data.fromUserId,
          answer,
        });
      } catch (err) {
        console.error("Group call offer handling failed:", err);
      }
    };

    const onAnswer = async (data: {
      groupId: string;
      fromUserId: string;
      answer: RTCSessionDescriptionInit;
    }) => {
      if (data.groupId !== groupId) return;

      try {
        const peer = peersRef.current.get(data.fromUserId);

        if (!peer || peer.signalingState !== "have-local-offer") return;

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );

        const pending =
          pendingCandidatesRef.current.get(data.fromUserId) ?? [];

        for (const candidate of pending) {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        }

        pendingCandidatesRef.current.delete(data.fromUserId);
      } catch (err) {
        console.error("Group call answer handling failed:", err);
      }
    };

    const onCandidate = async (data: {
      groupId: string;
      fromUserId: string;
      candidate: RTCIceCandidateInit;
    }) => {
      if (data.groupId !== groupId) return;

      try {
        const peer = peersRef.current.get(data.fromUserId);

        if (!peer || !peer.remoteDescription) {
          const pending =
            pendingCandidatesRef.current.get(data.fromUserId) ?? [];

          pending.push(data.candidate);
          pendingCandidatesRef.current.set(data.fromUserId, pending);
          return;
        }

        await peer.addIceCandidate(new RTCIceCandidate(data.candidate));
      } catch (err) {
        console.error("Group call ICE candidate failed:", err);
      }
    };

    const onParticipantLeft = (data: {
      groupId: string;
      userId: string;
    }) => {
      if (data.groupId !== groupId) return;

      peersRef.current.get(data.userId)?.close();
      peersRef.current.delete(data.userId);
      remoteStreamsRef.current.delete(data.userId);
      pendingCandidatesRef.current.delete(data.userId);

      setParticipants((previous) =>
        previous.filter((id) => id !== data.userId)
      );
    };

   const onError = (data: { message?: string }) => {
  stopCall();
  setError(data.message || "Group call failed.");
};

    const onEnded = () => stopCall();

    socket.on("group-call:incoming", onIncoming);
    socket.on("group-call:participants", onParticipants);
    socket.on("group-call:participant-joined", onParticipantJoined);
    socket.on("group-call:offer", onOffer);
    socket.on("group-call:answer", onAnswer);
    socket.on("group-call:ice-candidate", onCandidate);
    socket.on("group-call:participant-left", onParticipantLeft);
    socket.on("group-call:error", onError);
    socket.on("group-call:ended", onEnded);

    return () => {
      window.removeEventListener(
        "chatsphere:start-group-audio-call",
        startAudio
      );
      window.removeEventListener(
        "chatsphere:start-group-video-call",
        startVideo
      );

      socket.off("group-call:incoming", onIncoming);
      socket.off("group-call:participants", onParticipants);
      socket.off("group-call:participant-joined", onParticipantJoined);
      socket.off("group-call:offer", onOffer);
      socket.off("group-call:answer", onAnswer);
      socket.off("group-call:ice-candidate", onCandidate);
      socket.off("group-call:participant-left", onParticipantLeft);
      socket.off("group-call:error", onError);
      socket.off("group-call:ended", onEnded);

      if (activeRef.current) stopCall();
    };
  }, [
    groupId,
    currentUserId,
    startCall,
    makeOffer,
    createPeer,
    stopCall,
  ]);

  useEffect(() => {
    remoteStreamsRef.current.forEach((stream, userId) => {
      const video = videoRefs.current.get(userId);
      const audio = audioRefs.current.get(userId);

      if (video && video.srcObject !== stream) {
        video.srcObject = stream;
      }

      if (audio && audio.srcObject !== stream) {
        audio.srcObject = stream;
      }
    });
  }, [participants, mode]);

  if (!active && !incoming && !error) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050816] text-white">
      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-br from-slate-950 via-[#10172d] to-[#080b16]">

        {/* Background decoration */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-blue-600/10 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-purple-600/10 blur-[100px]" />

        {/* Header */}
        <header className="relative z-10 flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/15 text-blue-300">
              <Users size={21} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-base font-bold sm:text-lg">
                {groupName}
              </h2>
              <p className="text-xs text-slate-400">
                {incoming
                  ? `Incoming group ${incoming} call`
                  : active
                    ? `${mode === "video" ? "Video" : "Audio"} call · ${participants.length + 1} participants`
                    : "Group calling"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCall();
              setError("");
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close call"
          >
            <X size={20} />
          </button>
        </header>

        {/* Incoming Call */}
        {incoming && !active && (
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 text-center">
            <div className="relative mb-8">
              <div className="absolute inset-0 animate-ping rounded-full bg-blue-500/20" />
              <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-blue-400/30 bg-gradient-to-br from-blue-500/30 to-purple-600/30 shadow-2xl shadow-blue-500/20">
                {incoming === "video" ? (
                  <Video size={48} className="text-blue-200" />
                ) : (
                  <Phone size={48} className="text-blue-200" />
                )}
              </div>
            </div>

            <p className="mb-2 text-sm font-medium uppercase tracking-[0.25em] text-blue-300">
              Incoming Group Call
            </p>

            <h2 className="mb-3 text-3xl font-bold sm:text-4xl">
              {groupName}
            </h2>

            <p className="mb-12 text-sm text-slate-400">
              Someone started a group {incoming} call
            </p>

            <div className="flex w-full max-w-sm items-center justify-center gap-8">
              <button
                type="button"
                onClick={() => setIncoming(null)}
                className="flex flex-col items-center gap-3"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 shadow-lg shadow-red-500/20 transition hover:scale-110 hover:bg-red-600">
                  <PhoneOff size={25} />
                </span>
                <span className="text-sm font-medium text-slate-300">
                  Decline
                </span>
              </button>

              <button
                type="button"
                onClick={() => joinCall(incoming)}
                className="flex flex-col items-center gap-3"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/20 transition hover:scale-110 hover:bg-emerald-600">
                  <Phone size={25} />
                </span>
                <span className="text-sm font-medium text-slate-300">
                  Join Call
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="relative z-10 flex flex-1 items-center justify-center p-5">
            <div className="w-full max-w-md rounded-3xl border border-red-500/20 bg-red-500/10 p-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                <PhoneOff size={26} />
              </div>

              <h3 className="mb-2 text-lg font-bold">
                Unable to connect
              </h3>

              <p className="text-sm text-red-300">{error}</p>

              <button
                type="button"
                onClick={() => setError("")}
                className="mt-6 rounded-xl bg-white/10 px-6 py-2.5 text-sm font-semibold transition hover:bg-white/20"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Active Call */}
        {active && (
          <>
            <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto p-3 sm:p-6">

              <div className="mb-5 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <span className="text-xs font-medium text-slate-300">
                  Connected
                </span>
                <span className="text-xs text-slate-500">•</span>
                <span className="text-xs text-slate-300">
                  {participants.length + 1} participants
                </span>
              </div>

              <div className={`grid w-full max-w-6xl gap-3 sm:gap-4 ${
                mode === "video"
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                  : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
              }`}>

                {/* Local Participant */}
                <div className={`relative overflow-hidden rounded-2xl border border-blue-400/20 bg-gradient-to-br from-blue-900/50 to-slate-900 shadow-xl ${
                  mode === "video" ? "aspect-video" : "aspect-square"
                }`}>
                  {mode === "video" ? (
                    <>
                      <video
                        autoPlay
                        muted
                        playsInline
                        ref={(element) => {
                          if (element && localStreamRef.current) {
                            element.srcObject = localStreamRef.current;
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                      {cameraOff && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-500/20 text-3xl font-bold text-blue-200">
                            You
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3">
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border border-blue-300/20 bg-blue-500/20 text-3xl font-bold text-blue-200 sm:h-24 sm:w-24">
                        You
                      </div>
                      <Volume2 size={18} className="text-blue-300" />
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-black/60 px-3 py-1.5 backdrop-blur-md">
                    <span className="text-xs font-semibold">You</span>
                    {muted && <MicOff size={13} className="text-red-400" />}
                  </div>
                </div>

                {/* Remote Participants */}
                {participants.map((userId) => (
                  <div
                    key={userId}
                    className={`relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800 to-slate-950 shadow-xl ${
                      mode === "video" ? "aspect-video" : "aspect-square"
                    }`}
                  >
                    {mode === "video" ? (
                      <video
                        autoPlay
                        playsInline
                        ref={(element) => {
                          if (element) {
                            videoRefs.current.set(userId, element);
                            const stream = remoteStreamsRef.current.get(userId);
                            if (stream) element.srcObject = stream;
                          } else {
                            videoRefs.current.delete(userId);
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-3">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border border-purple-300/20 bg-purple-500/20 text-3xl font-bold text-purple-200 sm:h-24 sm:w-24">
                          {userId.slice(0, 1).toUpperCase()}
                        </div>
                        <Volume2 size={18} className="text-purple-300" />
                      </div>
                    )}

                   {mode === "audio" && (
  <audio
    autoPlay
    ref={(element) => {
      if (element) {
        audioRefs.current.set(userId, element);
        const stream = remoteStreamsRef.current.get(userId);
        if (stream) element.srcObject = stream;
      } else {
        audioRefs.current.delete(userId);
      }
    }}
  />
)}

                    <div className="absolute bottom-3 left-3 rounded-lg bg-black/60 px-3 py-1.5 backdrop-blur-md">
                      <span className="text-xs font-semibold">
                        Participant {userId.slice(0, 6)}
                      </span>
                    </div>
                  </div>
                ))}

                {participants.length === 0 && mode === "audio" && (
                  <div className="flex aspect-square flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-4 text-center">
                    <Users size={28} className="mb-3 text-slate-500" />
                    <p className="text-sm font-medium text-slate-300">
                      Waiting for others
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Invite group members to join
                    </p>
                  </div>
                )}
              </div>
            </main>

            {/* Call Controls */}
            <footer className="relative z-10 flex shrink-0 items-center justify-center border-t border-white/10 bg-slate-950/70 px-3 py-5 backdrop-blur-xl sm:py-6">
              <div className="flex items-center gap-3 sm:gap-5">

                <button
                  type="button"
                  onClick={toggleMute}
                  title={muted ? "Unmute microphone" : "Mute microphone"}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border transition sm:h-14 sm:w-14 ${
                    muted
                      ? "border-red-400/30 bg-red-500/20 text-red-300"
                      : "border-white/10 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  {muted ? <MicOff size={21} /> : <Mic size={21} />}
                </button>

                {mode === "video" && (
                  <button
                    type="button"
                    onClick={toggleCamera}
                    title={cameraOff ? "Turn camera on" : "Turn camera off"}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border transition sm:h-14 sm:w-14 ${
                      cameraOff
                        ? "border-red-400/30 bg-red-500/20 text-red-300"
                        : "border-white/10 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {cameraOff ? <VideoOff size={21} /> : <Video size={21} />}
                  </button>
                )}

                <button
                  type="button"
                  onClick={stopCall}
                  title="Leave call"
                  className="flex h-14 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/25 transition hover:scale-105 hover:bg-red-600 sm:h-16 sm:w-20"
                >
                  <PhoneOff size={25} />
                </button>
              </div>
            </footer>
          </>
        )}
      </div>
    </div>
  );

}
