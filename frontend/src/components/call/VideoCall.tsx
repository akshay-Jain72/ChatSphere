
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import socket from "@/lib/socket";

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
    if (!otherUserId || otherUserId === currentUserId) {
      setError("Pehle kisi user ki personal chat open karo.");
      return;
    }

    if (statusRef.current !== "idle") return;

    remoteIdRef.current = otherUserId;
    setCallerId("");
    setError("");
    changeStatus("outgoing");

    socket.emit("video-call:request", {
      receiverId: otherUserId,
    });
  }, [otherUserId, currentUserId]);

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

  const displayName =
    status === "incoming" ? "Incoming caller" : otherUserName || "User";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-gray-950 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <h2 className="font-semibold">Video Call</h2>
            <p className="text-xs text-gray-400">
              {status === "incoming"
                ? "Incoming video call"
                : status === "outgoing"
                  ? "Calling..."
                  : status === "active"
                    ? "Connected"
                    : "Connecting..."}
            </p>
          </div>

          <button
            onClick={() => finishCall()}
            className="rounded-full px-3 py-2 text-sm text-red-400 hover:bg-white/10"
          >
            Close
          </button>
        </div>

        {status === "incoming" ? (
          <div className="flex min-h-[280px] flex-1 flex-col items-center justify-center gap-5 p-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-3xl">
              {displayName.charAt(0).toUpperCase()}
            </div>

            <div className="text-center">
              <h3 className="text-xl font-semibold">Incoming Video Call</h3>
              <p className="mt-1 text-sm text-gray-400">
                User ID: {callerId}
              </p>
            </div>

            <div className="flex gap-5">
              <button
                onClick={rejectCall}
                className="rounded-full bg-red-600 px-6 py-3 font-medium hover:bg-red-700"
              >
                Reject
              </button>

              <button
                onClick={acceptCall}
                className="rounded-full bg-green-600 px-6 py-3 font-medium hover:bg-green-700"
              >
                Accept
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="relative flex min-h-[260px] flex-1 items-center justify-center bg-black p-2 sm:min-h-[420px]">
              {remoteStream ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="h-full max-h-[65vh] w-full rounded-xl object-contain"
                />
              ) : (
                <div className="text-center text-gray-400">
                  <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gray-800 text-2xl">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <p>{displayName}</p>
                  <p className="mt-1 text-sm">Waiting for video...</p>
                </div>
              )}

              <div className="absolute bottom-4 right-4 h-28 w-40 overflow-hidden rounded-xl border border-white/30 bg-gray-800 shadow-lg sm:h-36 sm:w-52">
                {localStream && !cameraOff ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-gray-300">
                    Camera off
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 p-4">
              <button
                onClick={toggleMic}
                disabled={!localStream}
                className={`rounded-full px-5 py-3 text-sm font-medium disabled:opacity-40 ${
                  micOff ? "bg-red-600" : "bg-gray-700 hover:bg-gray-600"
                }`}
              >
                {micOff ? "Unmute" : "Mute"}
              </button>

              <button
                onClick={toggleCamera}
                disabled={!localStream}
                className={`rounded-full px-5 py-3 text-sm font-medium disabled:opacity-40 ${
                  cameraOff
                    ? "bg-red-600"
                    : "bg-gray-700 hover:bg-gray-600"
                }`}
              >
                {cameraOff ? "Camera On" : "Camera Off"}
              </button>

              <button
                onClick={() => finishCall()}
                className="rounded-full bg-red-600 px-6 py-3 text-sm font-semibold hover:bg-red-700"
              >
                End Call
              </button>
            </div>
          </>
        )}

        {error && (
          <div className="border-t border-red-500/30 bg-red-950/60 px-4 py-3 text-center text-sm text-red-300">
            {error}
            {status === "idle" && (
              <button
                onClick={() => setError("")}
                className="ml-3 underline"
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
