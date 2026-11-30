
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import socket from "@/lib/socket";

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

        activeRef.current = true;
        setMode(callMode);
        setActive(true);
        setIncoming(null);

        socket.emit("group-call:join", {
          groupId,
          mode: callMode,
        });
      } catch (err) {
        console.error("Group call media error:", err);

        setError(
          "Microphone or camera permission is required to join the call."
        );

        stopCall();
      }
    },
    [groupId, startMedia, stopCall]
  );

  const startCall = useCallback(
    async (callMode: CallMode) => {
      try {
        await joinCall(callMode);

        // Announce the call to members in the group chat room.
        socket.emit("group-call:invite", {
          groupId,
          mode: callMode,
        });
      } catch (err) {
        console.error("Unable to start group call:", err);
      }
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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 p-4">
          <div>
            <h2 className="font-semibold">{groupName}</h2>
            <p className="text-xs text-slate-400">
              {incoming
                ? `Incoming group ${incoming} call`
                : `${mode === "video" ? "Video" : "Audio"} group call`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCall();
              setError("");
            }}
            className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-800"
            aria-label="Close call"
          >
            ×
          </button>
        </div>

        {incoming && !active && (
          <div className="space-y-4 p-6 text-center">
            <p className="text-lg">
              Someone started a group {incoming} call.
            </p>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setIncoming(null);
                }}
                className="rounded-xl bg-red-600 px-5 py-3 font-medium hover:bg-red-700"
              >
                Decline
              </button>

              <button
                type="button"
                onClick={() => joinCall(incoming)}
                className="rounded-xl bg-green-600 px-5 py-3 font-medium hover:bg-green-700"
              >
                Join Call
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="p-5 text-center text-sm text-red-400">
            {error}
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-3 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {active && (
          <>
            <div className="grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2">
              {mode === "video" && (
                <div className="relative overflow-hidden rounded-xl bg-slate-800">
                  <video
                    autoPlay
                    muted
                    playsInline
                    ref={(element) => {
                      if (element && localStreamRef.current) {
                        element.srcObject = localStreamRef.current;
                      }
                    }}
                    className="aspect-video w-full object-cover"
                  />
                  <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs">
                    You
                  </span>
                </div>
              )}

              {participants.map((userId) => (
                <div
                  key={userId}
                  className="relative overflow-hidden rounded-xl bg-slate-800"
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
                      className="aspect-video w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-video items-center justify-center text-4xl">
                      👤
                    </div>
                  )}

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

                  <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs">
                    Participant {userId.slice(0, 6)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-slate-800 p-4">
              <button
                type="button"
                onClick={toggleMute}
                className="rounded-full bg-slate-700 px-4 py-3 hover:bg-slate-600"
              >
                {muted ? "Unmute" : "Mute"}
              </button>

              {mode === "video" && (
                <button
                  type="button"
                  onClick={toggleCamera}
                  className="rounded-full bg-slate-700 px-4 py-3 hover:bg-slate-600"
                >
                  {cameraOff ? "Camera On" : "Camera Off"}
                </button>
              )}

              <button
                type="button"
                onClick={stopCall}
                className="rounded-full bg-red-600 px-5 py-3 font-semibold hover:bg-red-700"
              >
                Leave Call
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
