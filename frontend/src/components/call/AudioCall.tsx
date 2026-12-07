
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import socket from "@/lib/socket";
import { Mic, MicOff, Phone, PhoneOff } from "lucide-react";

type AudioCallProps = {
  currentUserId: string;
  otherUserId: string;
  otherUserName: string;
};

type CallStatus =
  | "idle"
  | "calling"
  | "incoming"
  | "connecting"
  | "connected";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export default function AudioCall({
  currentUserId,
  otherUserId,
  otherUserName,
}: AudioCallProps) {
  const [status, setStatus] = useState<CallStatus>("idle");
  const [callerId, setCallerId] = useState("");
  const [activePeerId, setActivePeerId] = useState("");
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");

  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const statusRef = useRef<CallStatus>("idle");
  const activePeerIdRef = useRef("");

  const cleanupCall = useCallback(() => {
    peerRef.current?.close();
    peerRef.current = null;

    localStreamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });
    localStreamRef.current = null;

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }

    pendingCandidatesRef.current = [];
    statusRef.current = "idle";
    activePeerIdRef.current = "";

    setStatus("idle");
    setCallerId("");
    setActivePeerId("");
    setMuted(false);
  }, []);

  const createPeer = useCallback(
    async (peerId: string) => {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      localStreamRef.current = stream;

      const peer = new RTCPeerConnection(ICE_SERVERS);
      peerRef.current = peer;

      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      peer.ontrack = (event) => {
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = event.streams[0];

          void remoteAudioRef.current.play().catch(() => {
            setError("Audio sunne ke liye screen par tap karo.");
          });
        }
      };

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("call:ice-candidate", {
            receiverId: peerId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      peer.onconnectionstatechange = () => {
        if (peer.connectionState === "connected") {
          statusRef.current = "connected";
          setStatus("connected");
          setError("");
        }

        if (
          peer.connectionState === "failed" ||
          peer.connectionState === "disconnected" ||
          peer.connectionState === "closed"
        ) {
          cleanupCall();
        }
      };

      return peer;
    },
    [cleanupCall]
  );
const startCall = () => {
    if (statusRef.current !== "idle") return;

    if (!otherUserId || !socket.connected) {
      setError("Server se connection nahi hai. Dobara try karo.");
      return;
    }

    try {
      setError("");
      activePeerIdRef.current = otherUserId;
      setActivePeerId(otherUserId);

      statusRef.current = "calling";
      setStatus("calling");

      socket.emit("call:request", {
        receiverId: otherUserId,
      });
    } catch {
      cleanupCall();
      setError("Call start nahi ho payi.");
    }
  };

  useEffect(() => {
  const handleStartAudioCall = () => {
    startCall();
  };

  window.addEventListener(
    "chatsphere:start-audio-call",
    handleStartAudioCall
  );

  return () => {
    window.removeEventListener(
      "chatsphere:start-audio-call",
      handleStartAudioCall
    );
  };
}, [otherUserId]);

  const acceptCall = () => {
    if (!callerId) return;

    try {
      setError("");
      statusRef.current = "connecting";
      setStatus("connecting");

      socket.emit("call:accept", {
        callerId,
      });
    } catch {
      cleanupCall();
      setError("Call accept nahi ho payi.");
    }
  };

  const rejectCall = () => {
    if (callerId) {
      socket.emit("call:reject", { callerId });
    }

    cleanupCall();
  };

  const endCall = () => {
    const peerId = activePeerIdRef.current;

    if (peerId) {
      socket.emit("call:end", {
        receiverId: peerId,
      });
    }

    cleanupCall();
  };

  const toggleMute = () => {
    const nextMuted = !muted;

    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });

    setMuted(nextMuted);
  };

  useEffect(() => {
    const handleIncoming = (data: { callerId: string }) => {
     if (
  !data?.callerId ||
  data.callerId === currentUserId ||
  statusRef.current !== "idle"
) {
  return;
}

      setCallerId(data.callerId);
      activePeerIdRef.current = data.callerId;
      setActivePeerId(data.callerId);

      statusRef.current = "incoming";
      setStatus("incoming");
    };

    const handleAccepted = async (data: { receiverId: string }) => {
      if (statusRef.current !== "calling" || !data?.receiverId) return;

      try {
        activePeerIdRef.current = data.receiverId;
        setActivePeerId(data.receiverId);

        statusRef.current = "connecting";
        setStatus("connecting");

        const peer = await createPeer(data.receiverId);
        const offer = await peer.createOffer();

        await peer.setLocalDescription(offer);

        socket.emit("call:offer", {
          receiverId: data.receiverId,
          offer,
        });
      } catch (err) {
        console.error("Create audio offer failed:", err);
        setError("Microphone access nahi mila ya call start nahi hui.");
        endCall();
      }
    };

    const handleOffer = async (data: {
      callerId: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      if (!data?.callerId || !data.offer) return;

      try {
        activePeerIdRef.current = data.callerId;
        setActivePeerId(data.callerId);

        statusRef.current = "connecting";
        setStatus("connecting");

        const peer = await createPeer(data.callerId);

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );

        for (const candidate of pendingCandidatesRef.current) {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        }

        pendingCandidatesRef.current = [];

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        socket.emit("call:answer", {
          receiverId: data.callerId,
          answer,
        });
      } catch (err) {
        console.error("Handle audio offer failed:", err);
        setError("Incoming call connect nahi ho payi.");
        endCall();
      }
    };

    const handleAnswer = async (data: {
      answer: RTCSessionDescriptionInit;
    }) => {
      if (!data?.answer || !peerRef.current) return;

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
        console.error("Handle audio answer failed:", err);
        setError("Call connection mein problem aayi.");
        endCall();
      }
    };

    const handleCandidate = async (data: {
      candidate: RTCIceCandidateInit;
    }) => {
      if (!data?.candidate) return;

      if (!peerRef.current || !peerRef.current.remoteDescription) {
        pendingCandidatesRef.current.push(data.candidate);
        return;
      }

      try {
        await peerRef.current.addIceCandidate(
          new RTCIceCandidate(data.candidate)
        );
      } catch (err) {
        console.error("ICE candidate failed:", err);
      }
    };

    const handleRejected = () => {
      cleanupCall();
      setError("Dusre user ne call reject kar di.");
    };

    const handleEnded = () => {
      cleanupCall();
    };

    socket.on("call:incoming", handleIncoming);
    socket.on("call:accepted", handleAccepted);
    socket.on("call:offer", handleOffer);
    socket.on("call:answer", handleAnswer);
    socket.on("call:ice-candidate", handleCandidate);
    socket.on("call:rejected", handleRejected);
    socket.on("call:ended", handleEnded);

    return () => {
      socket.off("call:incoming", handleIncoming);
      socket.off("call:accepted", handleAccepted);
      socket.off("call:offer", handleOffer);
      socket.off("call:answer", handleAnswer);
      socket.off("call:ice-candidate", handleCandidate);
      socket.off("call:rejected", handleRejected);
      socket.off("call:ended", handleEnded);

      cleanupCall();
    };
  }, [currentUserId, createPeer, cleanupCall]);

  if (status === "idle" && !error) {
    return <audio ref={remoteAudioRef} autoPlay className="hidden" />;
  }

  const isIncoming = status === "incoming";
  const isConnected = status === "connected";

  const callTitle = isIncoming
    ? "Incoming Audio Call"
    : status === "calling"
      ? "Calling..."
      : isConnected
        ? "Audio Call"
        : "Connecting...";

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay className="hidden" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Audio call controls"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#050b12]/90 p-4 backdrop-blur-xl"
      >
        <div className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-b from-[#172638] via-[#101d2c] to-[#0a1420] px-6 py-10 text-white shadow-[0_25px_100px_rgba(0,0,0,0.65)] sm:px-10">

          {/* Background decoration */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />

          {/* Header */}
          <div className="relative text-center">
            <div className="mb-2 flex items-center justify-center gap-2">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              <span className="text-xs font-semibold uppercase tracking-[3px] text-gray-400">
                ChatSphere Call
              </span>
            </div>

            <h2 className="text-xl font-semibold tracking-wide sm:text-2xl">
              {callTitle}
            </h2>
          </div>

          {/* Avatar */}
          <div className="relative my-12 flex justify-center">
            {(status === "calling" ||
              status === "incoming" ||
              status === "connecting") && (
              <>
                <div className="absolute h-36 w-36 animate-ping rounded-full border border-blue-400/20" />
                <div className="absolute h-44 w-44 rounded-full border border-blue-400/10" />
              </>
            )}

            <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-600 text-5xl font-bold shadow-[0_0_60px_rgba(79,70,229,0.35)] sm:h-36 sm:w-36">
              {isIncoming
                ? callerId.charAt(0).toUpperCase()
                : otherUserName.charAt(0).toUpperCase()}
            </div>

            {isConnected && (
              <span className="absolute bottom-1 right-[calc(50%-55px)] h-5 w-5 rounded-full border-4 border-[#142235] bg-green-400" />
            )}
          </div>

          {/* User details */}
          <div className="relative text-center">
            <h3 className="break-words text-2xl font-bold sm:text-3xl">
              {isIncoming ? "Incoming caller" : otherUserName}
            </h3>

            <p className="mt-3 text-sm font-medium text-gray-400">
              {isIncoming
                ? "Someone is calling you"
                : status === "calling"
                  ? "Waiting for them to answer..."
                  : isConnected
                    ? "You are connected"
                    : "Establishing secure connection..."}
            </p>

            {isIncoming && (
              <p className="mt-2 break-all text-xs text-gray-500">
                {callerId}
              </p>
            )}
          </div>

          {/* Audio visualizer */}
          <div className="my-9 flex h-10 items-center justify-center gap-1.5">
            {Array.from({ length: 19 }).map((_, index) => (
              <span
                key={index}
                className={`w-1 rounded-full bg-gradient-to-t from-blue-500 to-purple-400 ${
                  isConnected ? "animate-pulse" : ""
                }`}
                style={{
                  height: `${10 + ((index * 17) % 25)}px`,
                  animationDelay: `${index * 70}ms`,
                }}
              />
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="relative mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-3 text-center text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Call controls */}
          <div className="relative flex items-center justify-center gap-8">

            {isIncoming ? (
              <>
                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={rejectCall}
                    aria-label="Reject call"
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 shadow-lg shadow-red-500/25 transition hover:scale-110 hover:bg-red-600 active:scale-95"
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
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500 shadow-lg shadow-green-500/25 transition hover:scale-110 hover:bg-green-600 active:scale-95"
                  >
                    <Phone size={27} />
                  </button>
                  <span className="text-xs font-medium text-gray-400">
                    Accept
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={toggleMute}
                    disabled={!isConnected}
                    aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                    className={`flex h-16 w-16 items-center justify-center rounded-full border transition active:scale-95 ${
                      muted
                        ? "border-blue-400 bg-blue-500 text-white shadow-lg shadow-blue-500/20"
                        : "border-white/10 bg-white/10 text-white hover:bg-white/20"
                    } disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    {muted ? <MicOff size={25} /> : <Mic size={25} />}
                  </button>
                  <span className="text-xs font-medium text-gray-400">
                  {muted ? "Muted" : "Microphone"}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={endCall}
                    aria-label="End call"
                    className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-red-500 shadow-xl shadow-red-500/30 transition hover:scale-110 hover:bg-red-600 active:scale-95"
                  >
                    <PhoneOff size={29} />
                  </button>
                  <span className="text-xs font-medium text-gray-400">
                    End Call
                  </span>
                </div>
              </>
            )}
          </div>

          <p className="relative mt-10 text-center text-[11px] tracking-wide text-gray-500">
            ChatSphere · Private Audio Calling
          </p>
        </div>
      </div>
    </>
  );

}
