
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import socket from "@/lib/socket";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Phone,
  PhoneOff,
  X,
} from "lucide-react";

type VideoCallProps = {
  currentUserId: string;
  otherUserId: string;
  otherUserName: string;
};

type CallStatus =
  | "idle"
  | "outgoing"
  | "incoming"
  | "connecting"
  | "active";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export default function VideoCall({
  currentUserId,
  otherUserId,
  otherUserName,
}: VideoCallProps) {
  const [status, setStatus] = useState<CallStatus>("idle");
  const [callerId, setCallerId] = useState("");
  const [micOff, setMicOff] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState("");

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteIdRef = useRef("");
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const statusRef = useRef<CallStatus>("idle");
  const otherUserIdRef = useRef(otherUserId);

useEffect(() => {
  otherUserIdRef.current = otherUserId;
}, [otherUserId]);
  const changeStatus = (next: CallStatus) => {
    statusRef.current = next;
    setStatus(next);
  };

  const stopMedia = useCallback(() => {
    peerRef.current?.close();
    peerRef.current = null;

    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;

    setLocalStream(null);
    setRemoteStream(null);

    pendingCandidatesRef.current = [];
    setMicOff(false);
    setCameraOff(false);
  }, []);

  const getLocalMedia = useCallback(async () => {
    if (localStreamRef.current) {
      return localStreamRef.current;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Video calling ke liye browser mein camera/microphone access available nahi hai. HTTPS ya localhost use karo."
      );
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: "user",
      },
    });

    localStreamRef.current = stream;
    setLocalStream(stream);

    return stream;
  }, []);

  const createPeer = useCallback(
    (receiverId: string) => {
      if (peerRef.current) {
        return peerRef.current;
      }

      const peer = new RTCPeerConnection(ICE_SERVERS);
      peerRef.current = peer;

      const stream = localStreamRef.current;

      if (stream) {
        stream.getTracks().forEach((track) => {
          peer.addTrack(track, stream);
        });
      }

      peer.ontrack = (event) => {
        const incomingStream = event.streams[0];

        if (incomingStream) {
          setRemoteStream(incomingStream);
        }
      };

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("video-call:ice-candidate", {
            receiverId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      peer.onconnectionstatechange = () => {
        if (peer.connectionState === "connected") {
          changeStatus("active");
        }

        if (
          peer.connectionState === "failed" ||
          peer.connectionState === "closed"
        ) {
          if (peer.connectionState === "failed") {
            setError("Connection failed. Dobara call try karo.");
            stopMedia();
            remoteIdRef.current = "";
            changeStatus("idle");
          }
        }
      };

      return peer;
    },
    [stopMedia]
  );

  const finishCall = useCallback(
    (notify = true) => {
      const receiverId = remoteIdRef.current;

      if (notify && receiverId) {
        socket.emit("video-call:end", { receiverId });
      }

      stopMedia();
      remoteIdRef.current = "";
      setCallerId("");
      setError("");
      changeStatus("idle");
    },
    [stopMedia]
  );

  const startCall = useCallback(() => {
  const receiverId = otherUserIdRef.current;

  if (!receiverId || receiverId === currentUserId) {
    setError("Pehle kisi user ki personal chat open karo.");
    return;
  }

  if (statusRef.current !== "idle") return;

  remoteIdRef.current = receiverId;
  setCallerId("");
  setError("");
  changeStatus("outgoing");

  socket.emit("video-call:request", {
    receiverId,
  });
}, [currentUserId]);

  const acceptCall = useCallback(async () => {
    if (!callerId) return;

    try {
      setError("");
      remoteIdRef.current = callerId;

      await getLocalMedia();

      createPeer(callerId);

      socket.emit("video-call:accept", {
        callerId,
      });

      changeStatus("connecting");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Camera/microphone permission nahi mili."
      );

      socket.emit("video-call:reject", { callerId });
      stopMedia();
      remoteIdRef.current = "";
      setCallerId("");
      changeStatus("idle");
    }
  }, [callerId, getLocalMedia, createPeer, stopMedia]);

  const rejectCall = useCallback(() => {
    if (callerId) {
      socket.emit("video-call:reject", { callerId });
    }

    remoteIdRef.current = "";
    setCallerId("");
    changeStatus("idle");
  }, [callerId]);

  // Local and remote video elements
  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Socket signaling
  useEffect(() => {
    const onIncoming = (data: { callerId: string }) => {
      if (!data?.callerId || statusRef.current !== "idle") {
        if (data?.callerId) {
          socket.emit("video-call:reject", {
            callerId: data.callerId,
          });
        }
        return;
      }

      setCallerId(data.callerId);
      remoteIdRef.current = data.callerId;
      setError("");
      changeStatus("incoming");
    };

    const onAccepted = async (data: { receiverId: string }) => {
      if (
        !data?.receiverId ||
        data.receiverId !== remoteIdRef.current ||
        statusRef.current !== "outgoing"
      ) {
        return;
      }

      try {
        setError("");
        await getLocalMedia();

        const peer = createPeer(data.receiverId);
        changeStatus("connecting");

        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);

        socket.emit("video-call:offer", {
          receiverId: data.receiverId,
          offer,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Video call start nahi ho payi."
        );
        finishCall();
      }
    };

    const onRejected = (data: { receiverId: string }) => {
      if (data?.receiverId !== remoteIdRef.current) return;

      setError("Dusre user ne video call reject kar di.");
      stopMedia();
      remoteIdRef.current = "";
      changeStatus("idle");
    };

    const onOffer = async (data: {
      callerId: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      if (
        !data?.callerId ||
        data.callerId !== remoteIdRef.current ||
        !data.offer
      ) {
        return;
      }

      try {
        await getLocalMedia();

        const peer = createPeer(data.callerId);

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );

        for (const candidate of pendingCandidatesRef.current) {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        }

        pendingCandidatesRef.current = [];

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        socket.emit("video-call:answer", {
          receiverId: data.callerId,
          answer,
        });

        changeStatus("connecting");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Video connection establish nahi ho paya."
        );
        finishCall();
      }
    };

    const onAnswer = async (data: {
      receiverId: string;
      answer: RTCSessionDescriptionInit;
    }) => {
      if (
        !data?.receiverId ||
        data.receiverId !== remoteIdRef.current ||
        !data.answer ||
        !peerRef.current
      ) {
        return;
      }

      try {
        await peerRef.current.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );

        for (const candidate of pendingCandidatesRef.current) {
          await peerRef.current.addIceCandidate(
            new RTCIceCandidate(candidate)
          );
        }

        pendingCandidatesRef.current = [];
      } catch (err) {
        console.error("Video answer error:", err);
      }
    };

    const onCandidate = async (data: {
      senderId: string;
      candidate: RTCIceCandidateInit;
    }) => {
      if (
        !data?.senderId ||
        data.senderId !== remoteIdRef.current ||
        !data.candidate
      ) {
        return;
      }

      const peer = peerRef.current;

      if (!peer || !peer.remoteDescription) {
        pendingCandidatesRef.current.push(data.candidate);
        return;
      }

      try {
        await peer.addIceCandidate(new RTCIceCandidate(data.candidate));
      } catch (err) {
        console.error("Video ICE candidate error:", err);
      }
    };

    const onEnded = (data: { userId: string }) => {
      if (data?.userId !== remoteIdRef.current) return;

      stopMedia();
      remoteIdRef.current = "";
      setCallerId("");
      setError("Dusre user ne call end kar di.");
      changeStatus("idle");
    };

    const onStartVideoCall = () => {
      startCall();
    };

    socket.on("video-call:incoming", onIncoming);
    socket.on("video-call:accepted", onAccepted);
    socket.on("video-call:rejected", onRejected);
    socket.on("video-call:offer", onOffer);
    socket.on("video-call:answer", onAnswer);
    socket.on("video-call:ice-candidate", onCandidate);
    socket.on("video-call:ended", onEnded);

    window.addEventListener("chatsphere:start-video-call", onStartVideoCall);

    return () => {
      socket.off("video-call:incoming", onIncoming);
      socket.off("video-call:accepted", onAccepted);
      socket.off("video-call:rejected", onRejected);
      socket.off("video-call:offer", onOffer);
      socket.off("video-call:answer", onAnswer);
      socket.off("video-call:ice-candidate", onCandidate);
      socket.off("video-call:ended", onEnded);

      window.removeEventListener(
        "chatsphere:start-video-call",
        onStartVideoCall
      );

      stopMedia();
    };
  }, [
    startCall,
    getLocalMedia,
    createPeer,
    finishCall,
    stopMedia,
  ]);

  const toggleMic = () => {
    const next = !micOff;

    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });

    setMicOff(next);
  };

  const toggleCamera = () => {
    const next = !cameraOff;

    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = !next;
    });

    setCameraOff(next);
  };

  if (status === "idle" && !error) {
    return null;
  }

  const isIncoming = status === "incoming";
  const isActive = status === "active";

  const displayName = isIncoming
    ? "Incoming caller"
    : otherUserName || "User";

  const statusText =
    status === "incoming"
      ? "Incoming video call"
      : status === "outgoing"
        ? "Calling..."
        : isActive
          ? "Connected"
          : "Establishing connection...";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Video call"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030712]/95 p-2 backdrop-blur-xl sm:p-5"
    >
      <div className="relative flex h-full max-h-[950px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0b1220] shadow-[0_25px_100px_rgba(0,0,0,0.7)] sm:rounded-[28px]">
        <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-blue-600/10 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-purple-600/10 blur-[100px]" />

        {/* Header */}
        <div className="relative z-20 flex items-center justify-between border-b border-white/10 bg-[#101827]/90 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg shadow-blue-500/20">
              <Video size={19} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-white sm:text-base">
                {isIncoming ? "Incoming Video Call" : displayName}
              </h2>

              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isActive
                      ? "bg-green-400"
                      : isIncoming
                        ? "animate-pulse bg-blue-400"
                        : "animate-pulse bg-yellow-400"
                  }`}
                />
                <p className="text-xs text-gray-400">{statusText}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (isIncoming ? rejectCall() : finishCall())}
            aria-label="Close video call"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-gray-300 transition hover:bg-red-500/20 hover:text-red-400"
          >
            <X size={20} />
          </button>
        </div>

        {/* Incoming call screen */}
        {isIncoming ? (
          <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-5 py-10 text-white">
            <div className="pointer-events-none absolute h-72 w-72 animate-pulse rounded-full bg-blue-500/10 blur-3xl" />

            <div className="relative mb-8 flex items-center justify-center">
              <div className="absolute h-40 w-40 animate-ping rounded-full border border-blue-400/20" />
              <div className="absolute h-48 w-48 rounded-full border border-blue-400/10" />

              <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-600 text-5xl font-bold shadow-[0_0_70px_rgba(79,70,229,0.3)]">
                {displayName.charAt(0).toUpperCase()}
              </div>
            </div>

            <div className="relative text-center">
              <h3 className="text-2xl font-bold sm:text-3xl">
                Incoming Video Call
              </h3>
              <p className="mt-3 text-sm text-gray-400">
                Someone is calling you
              </p>
              <p className="mt-2 break-all text-xs text-gray-500">
                {callerId}
              </p>
            </div>

            <div className="relative mt-12 flex items-center justify-center gap-12">
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={rejectCall}
                  aria-label="Reject call"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30 transition hover:scale-110 hover:bg-red-600 active:scale-95"
                >
                  <PhoneOff size={27} />
                </button>
                <span className="text-xs font-medium text-gray-400">
                  Decline
                </span>
              </div>

              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={acceptCall}
                  aria-label="Accept call"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500 text-white shadow-lg shadow-green-500/30 transition hover:scale-110 hover:bg-green-600 active:scale-95"
                >
                  <Phone size={27} />
                </button>
                <span className="text-xs font-medium text-gray-400">
                  Accept
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Video area */}
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black">
              {remoteStream ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center justify-center px-5 text-center text-white">
                  <div className="mb-5 flex h-28 w-28 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-blue-500/30 to-purple-600/30 text-4xl font-bold shadow-[0_0_50px_rgba(79,70,229,0.15)]">
                    {displayName.charAt(0).toUpperCase()}
                  </div>

                  <h3 className="text-xl font-semibold">{displayName}</h3>
                  <p className="mt-2 text-sm text-gray-400">
                    {status === "outgoing"
                      ? "Waiting for them to answer..."
                      : "Connecting video..."}
                  </p>

                  <div className="mt-6 flex items-center gap-1.5">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <span
                        key={index}
                        className="h-2 w-2 animate-pulse rounded-full bg-blue-400"
                        style={{
                          animationDelay: `${index * 150}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Local video */}
              <div className="absolute bottom-4 right-3 h-28 w-24 overflow-hidden rounded-2xl border border-white/20 bg-[#172033] shadow-2xl sm:bottom-6 sm:right-6 sm:h-40 sm:w-56">
                {localStream && !cameraOff ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
                    <VideoOff size={23} />
                    <span className="text-[10px] font-medium sm:text-xs">
                      Camera off
                    </span>
                  </div>
                )}

                <div className="absolute bottom-2 left-2 rounded-full bg-black/50 px-2 py-1 text-[10px] text-white backdrop-blur-sm">
                  You
                </div>
              </div>

              {isActive && (
                <div className="absolute left-3 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-2 text-xs text-white backdrop-blur-md sm:left-6 sm:top-6">
                  <span className="h-2 w-2 rounded-full bg-green-400" />
                  Connected
                </div>
              )}
            </div>

            {/* Call controls */}
            <div className="relative z-20 border-t border-white/10 bg-[#101827]/95 px-3 py-5 sm:px-6 sm:py-6">
              <div className="flex items-center justify-center gap-5 sm:gap-10">
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMic}
                    disabled={!localStream}
                    aria-label={micOff ? "Unmute microphone" : "Mute microphone"}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-14 sm:w-14 ${
                      micOff
                        ? "border-red-400/30 bg-red-500 text-white shadow-lg shadow-red-500/20"
                        : "border-white/10 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {micOff ? <MicOff size={22} /> : <Mic size={22} />}
                  </button>
                  <span className="text-[10px] font-medium text-gray-400 sm:text-xs">
                    {micOff ? "Unmute" : "Mute"}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => finishCall()}
                    aria-label="End call"
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-xl shadow-red-500/30 transition hover:scale-110 hover:bg-red-600 active:scale-95 sm:h-[72px] sm:w-[72px]"
                  >
                    <PhoneOff size={28} />
                  </button>
                  <span className="text-[10px] font-medium text-gray-400 sm:text-xs">
                    End Call
                  </span>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleCamera}
                    disabled={!localStream}
                    aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-14 sm:w-14 ${
                      cameraOff
                        ? "border-red-400/30 bg-red-500 text-white shadow-lg shadow-red-500/20"
                        : "border-white/10 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {cameraOff ? <VideoOff size={22} /> : <Video size={22} />}
                  </button>
                  <span className="text-[10px] font-medium text-gray-400 sm:text-xs">
                    {cameraOff ? "Camera On" : "Camera Off"}
                  </span>
                </div>
              </div>

              <p className="mt-5 text-center text-[10px] tracking-wide text-gray-500">
                ChatSphere · Private Video Calling
              </p>
            </div>
          </>
        )}

        {/* Error message */}
        {error && (
          <div className="relative z-30 flex items-center justify-center gap-2 border-t border-red-500/20 bg-red-950/70 px-4 py-3 text-center text-xs text-red-300 sm:text-sm">
            <span className="min-w-0 break-words">{error}</span>

            {status === "idle" && (
              <button
                type="button"
                onClick={() => setError("")}
                className="shrink-0 rounded-lg px-2 py-1 font-semibold text-red-200 underline underline-offset-2 hover:text-white"
              >
                Dismiss
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
