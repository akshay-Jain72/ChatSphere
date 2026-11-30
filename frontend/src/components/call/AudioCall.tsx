
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import socket from "@/lib/socket";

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

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay className="hidden" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Audio call controls"
        className="fixed inset-x-3 bottom-3 z-50 mx-auto w-auto max-w-sm rounded-2xl border border-gray-700 bg-[#17232b] p-4 text-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[360px] sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold sm:text-lg">
              {status === "incoming"
                ? "Incoming audio call"
                : status === "calling"
                  ? "Calling..."
                  : status === "connected"
                    ? "Call connected"
                    : "Connecting call..."}
            </h3>

            <p className="mt-2 break-all text-sm text-gray-300">
              {status === "incoming"
                ? `Caller ID: ${callerId}`
                : otherUserName}
            </p>
          </div>

          <span
            className={`mt-1 h-3 w-3 shrink-0 rounded-full ${
              status === "connected"
                ? "bg-green-500"
                : status === "incoming"
                  ? "bg-yellow-400"
                  : "animate-pulse bg-blue-400"
            }`}
          />
        </div>

        {error && (
          <p className="mt-3 break-words rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          {status === "incoming" ? (
            <>
              <button
                type="button"
                onClick={acceptCall}
                className="min-h-11 rounded-xl bg-green-600 px-3 py-2 text-sm font-semibold transition hover:bg-green-700 active:scale-95"
              >
                Accept
              </button>

              <button
                type="button"
                onClick={rejectCall}
                className="min-h-11 rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold transition hover:bg-red-700 active:scale-95"
              >
                Reject
              </button>
            </>
          ) : (
            <>
              {status === "connected" ? (
                <button
                  type="button"
                  onClick={toggleMute}
                  className="min-h-11 rounded-xl bg-gray-600 px-3 py-2 text-sm font-semibold transition hover:bg-gray-500 active:scale-95"
                >
                  {muted ? "Unmute" : "Mute"}
                </button>
              ) : (
                <div className="flex min-h-11 items-center justify-center text-xs text-gray-400">
                  Please wait...
                </div>
              )}

              <button
                type="button"
                onClick={endCall}
                className="min-h-11 rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold transition hover:bg-red-700 active:scale-95"
              >
                End Call
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
