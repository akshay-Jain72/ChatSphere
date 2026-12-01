
"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
  KeyboardEvent,
  ChangeEvent,
} from "react";

type MessageInputProps = {
  message: string;
  setMessage: (value: string) => void;
  onSend: () => void;
  sending: boolean;
  disabled?: boolean;
  placeholder?: string;

  onFileSelect?: (event: ChangeEvent<HTMLInputElement>) => void;
  uploading?: boolean;

  onVoiceSend?: (audio: Blob) => void | Promise<void>;
};

export default function MessageInput({
  message,
  setMessage,
  onSend,
  sending,
  disabled = false,
  placeholder = "Type a message...",
  onFileSelect,
  uploading = false,
  onVoiceSend,
}: MessageInputProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [voiceSending, setVoiceSending] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const cleanupStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearRecordedAudio = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    setAudioUrl("");
    setRecordedAudio(null);
    setRecordingTime(0);
    chunksRef.current = [];
  };

  const startRecording = async () => {
    try {
      setVoiceError("");

      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        setVoiceError("Your browser does not support audio recording.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;

      let mimeType = "";

      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        mimeType = "audio/webm;codecs=opus";
      } else if (MediaRecorder.isTypeSupported("audio/webm")) {
        mimeType = "audio/webm";
      } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
        mimeType = "audio/mp4";
      }

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        cleanupStream();

        if (blob.size > 0) {
          setRecordedAudio(blob);
          setAudioUrl(URL.createObjectURL(blob));
        }
      };

      recorder.start();

      setRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((previous) => previous + 1);
      }, 1000);
    } catch (error) {
      cleanupStream();

      setVoiceError(
        error instanceof Error
          ? error.message
          : "Microphone permission denied."
      );
    }
  };
  const stopRecording = () => {
  const recorder = mediaRecorderRef.current;

  if (recorder && recorder.state !== "inactive") {
    recorder.stop();
  }

  setRecording(false);
};

  const cancelRecording = () => {
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.stop();
    }

    cleanupStream();
    mediaRecorderRef.current = null;
    clearRecordedAudio();
    setRecording(false);
    setVoiceError("");
  };

  const sendVoiceMessage = async () => {
    if (!recordedAudio || !onVoiceSend || voiceSending) return;

    try {
      setVoiceSending(true);
      setVoiceError("");

      await onVoiceSend(recordedAudio);

      clearRecordedAudio();
    } catch (error) {
      setVoiceError(
        error instanceof Error
          ? error.message
          : "Failed to send voice message."
      );
    } finally {
      setVoiceSending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!message.trim() || sending || disabled || uploading) return;

    onSend();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      if (!message.trim() || sending || disabled || uploading) return;

      onSend();
    }
  };

  useEffect(() => {
  return () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.stop();
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
  };
}, [audioUrl]);

  return (
    <div className="w-full shrink-0 border-t border-slate-800 bg-slate-950 p-3 pb-[env(safe-area-inset-bottom)] sm:p-4">
      {voiceError && (
        <div className="mb-2 flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          <span>{voiceError}</span>

          <button
            type="button"
            onClick={() => setVoiceError("")}
            className="ml-3 text-lg"
          >
            ×
          </button>
        </div>
      )}

      {recording && (
        <div className="mb-3 flex items-center justify-between rounded-xl bg-red-500/10 px-3 py-2">
          <div className="flex items-center gap-2 text-sm text-red-400">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
            Recording {formatTime(recordingTime)}
          </div>

          <button
            type="button"
            onClick={stopRecording}
            className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            Stop
          </button>
        </div>
      )}

      {recordedAudio && audioUrl && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 p-3">
          <audio
            src={audioUrl}
            controls
            className="h-10 min-w-0 flex-1"
          />

          <button
            type="button"
            onClick={cancelRecording}
            disabled={voiceSending}
            className="rounded-lg bg-slate-700 px-3 py-2 text-xs text-white hover:bg-slate-600 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={sendVoiceMessage}
            disabled={voiceSending || !onVoiceSend}
            className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
          >
            {voiceSending ? "Sending..." : "Send Voice"}
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 sm:gap-3"
      >
        {onFileSelect && (
          <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-xl transition hover:bg-slate-800">
            📎
           <input
  type="file"
  accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime,audio/webm,audio/ogg,audio/mp4,audio/mpeg,audio/wav,audio/aac,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
  onChange={onFileSelect}
  disabled={disabled || sending || uploading || recording}
  className="hidden"
/>
          </label>
        )}

        {onVoiceSend && (
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            disabled={disabled || sending || uploading || voiceSending || !!recordedAudio}
            title="Record voice message"
            aria-label="Record voice message"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl transition disabled:cursor-not-allowed disabled:opacity-40 ${
              recording
                ? "bg-red-600 text-white"
                : "border border-slate-700 bg-slate-900 hover:bg-slate-800"
            }`}
          >
            🎙️
          </button>
        )}

        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={recording ? "Recording voice message..." : placeholder}
          disabled={disabled || sending || uploading || recording || !!recordedAudio}
          rows={1}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500 disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!message.trim() || sending || disabled || uploading || recording || !!recordedAudio}
          className="flex h-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {uploading ? "Uploading..." : sending ? "Sending..." : "Send"}
        </button>
      </form>
    </div>
  );
}
