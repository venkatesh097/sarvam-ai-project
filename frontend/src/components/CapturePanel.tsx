import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Loader2,
  Mic,
  ReceiptText,
  Square,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { blobTo16kMonoWav } from "../utils/audio";

const MAX_RECORD_SECONDS = 29;

interface CapturePanelProps {
  onSubmitReceipt: (file: File) => Promise<void>;
  onSubmitVoice: (file: File) => Promise<void>;
  submitting: boolean;
  onError: (message: string) => void;
}

export function CapturePanel({
  onSubmitReceipt,
  onSubmitVoice,
  submitting,
  onError,
}: CapturePanelProps) {
  const [tab, setTab] = useState<"receipt" | "voice">("receipt");

  // Receipt state
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [convertingWav, setConvertingWav] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const voiceInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    };
  }, [receiptPreviewUrl]);

  useEffect(() => {
    return () => {
      if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    };
  }, [voicePreviewUrl]);

  useEffect(() => {
    return () => {
      stopMediaTracks();
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const stopMediaTracks = () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  };

  const selectReceipt = (file: File | null) => {
    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    setReceiptFile(file);
    if (file && file.type.startsWith("image/")) {
      setReceiptPreviewUrl(URL.createObjectURL(file));
    } else {
      setReceiptPreviewUrl(null);
    }
  };

  const selectVoiceFile = (file: File | null) => {
    if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    setVoiceFile(file);
    setVoicePreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const handleReceiptDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) selectReceipt(dropped);
  };

  const handleSendReceipt = async () => {
    if (!receiptFile || submitting) return;
    await onSubmitReceipt(receiptFile);
  };

  const stopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onError("Microphone recording is not supported in this browser. Upload an audio file instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
      const supportedType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        stopMediaTracks();
        const blobType = recorder.mimeType || "audio/webm";
        const recordedBlob = new Blob(chunksRef.current, { type: blobType });
        if (recordedBlob.size === 0) {
          onError("No audio captured. Please try speaking closer to the microphone.");
          return;
        }
        setConvertingWav(true);
        try {
          const wavFile = await blobTo16kMonoWav(recordedBlob, `voice-${Date.now()}.wav`);
          selectVoiceFile(wavFile);
        } catch {
          onError("Failed to convert recording to 16 kHz WAV. Try uploading an audio file instead.");
        } finally {
          setConvertingWav(false);
        }
      };

      selectVoiceFile(null);
      setRecordSeconds(0);
      recorder.start();
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORD_SECONDS) {
            stopRecording();
          }
          return next;
        });
      }, 1000);
    } catch {
      stopMediaTracks();
      onError("Microphone permission denied. Enable mic access or upload an audio clip.");
    }
  };

  const handleSendVoice = async () => {
    if (!voiceFile || submitting) return;
    await onSubmitVoice(voiceFile);
  };

  const formatTimer = (secs: number) => {
    const mm = String(Math.floor(secs / 60)).padStart(2, "0");
    const ss = String(secs % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  };

  return (
    <section className="glass-card rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
          Live Capture
        </h2>
        <div className="inline-flex rounded-xl bg-slate-900/90 p-1 ring-1 ring-slate-700/80">
          <button
            type="button"
            onClick={() => setTab("receipt")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === "receipt"
                ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/35"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5" />
            Receipt
          </button>
          <button
            type="button"
            onClick={() => setTab("voice")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === "voice"
                ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/35"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            Voice
          </button>
        </div>
      </div>

      {tab === "receipt" ? (
        <div className="mt-4 space-y-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleReceiptDrop}
            onClick={() => receiptInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition ${
              isDragging
                ? "border-emerald-400 bg-emerald-500/10"
                : "border-slate-700 bg-slate-900/50 hover:border-emerald-500/50 hover:bg-slate-900/80"
            }`}
          >
            <input
              ref={receiptInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => selectReceipt(e.target.files?.[0] ?? null)}
            />

            {receiptFile ? (
              <div className="flex flex-col items-center gap-3">
                {receiptPreviewUrl ? (
                  <img
                    src={receiptPreviewUrl}
                    alt="Receipt preview"
                    className="max-h-44 rounded-xl object-contain ring-1 ring-slate-700"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30">
                    <FileText className="h-8 w-8" />
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="max-w-[220px] truncate font-medium text-white">
                    {receiptFile.name}
                  </span>
                  <span className="text-slate-500">
                    ({(receiptFile.size / 1024).toFixed(0)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectReceipt(null);
                      if (receiptInputRef.current) receiptInputRef.current.value = "";
                    }}
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-rose-300"
                    title="Remove file"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800/90 text-emerald-400 ring-1 ring-slate-700">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium text-slate-200">
                  Drop a receipt photo or PDF, or click to browse
                </p>
                <p className="text-xs text-slate-500">
                  JPEG, PNG, TIFF, or PDF (max 10 MB) • SHA-256 dedupe guarded
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSendReceipt}
            disabled={!receiptFile || submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning Receipt &amp; Scoring...
              </>
            ) : (
              <>
                <ReceiptText className="h-4 w-4" />
                Analyze &amp; Enforce Receipt
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {/* Mic Recorder Box */}
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/55 px-4 py-5 text-center">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={submitting || convertingWav}
              className={`flex h-16 w-16 items-center justify-center rounded-full transition disabled:opacity-50 ${
                isRecording
                  ? "recording-pulse bg-rose-500 text-white hover:bg-rose-400"
                  : "bg-sky-500/20 text-sky-300 ring-2 ring-sky-500/45 hover:bg-sky-500/30"
              }`}
              aria-label={isRecording ? "Stop recording" : "Start recording"}
            >
              {convertingWav ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : isRecording ? (
                <Square className="h-6 w-6 fill-current" />
              ) : (
                <Mic className="h-7 w-7" />
              )}
            </button>

            <div>
              {isRecording ? (
                <p className="font-mono text-sm font-bold text-rose-300">
                  Recording {formatTimer(recordSeconds)} / 00:{MAX_RECORD_SECONDS}
                </p>
              ) : convertingWav ? (
                <p className="text-sm font-medium text-sky-300">
                  Converting to 16 kHz mono WAV for Saaras v4…
                </p>
              ) : (
                <p className="text-sm font-medium text-slate-200">
                  Tap mic &amp; speak code-mixed Hinglish/Indic expense
                </p>
              )}
              <p className="mt-0.5 text-xs text-slate-500">
                Try: &ldquo;Paid 1200 for dinner split among 4 friends&rdquo; or &ldquo;Auto 80 aur chai 20&rdquo;
              </p>
            </div>

            {voiceFile && voicePreviewUrl && (
              <div className="w-full space-y-2 rounded-xl bg-slate-950/75 p-3 ring-1 ring-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-sky-200">
                    {voiceFile.name} ({(voiceFile.size / 1024).toFixed(0)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      selectVoiceFile(null);
                      if (voiceInputRef.current) voiceInputRef.current.value = "";
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                    title="Clear audio"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <audio controls src={voicePreviewUrl} className="h-9 w-full" />
              </div>
            )}
          </div>

          {/* Audio Upload Fallback */}
          <div className="flex items-center justify-between gap-2">
            <input
              ref={voiceInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => selectVoiceFile(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => voiceInputRef.current?.click()}
              disabled={submitting || isRecording}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-sky-500/45 hover:text-white disabled:opacity-50"
            >
              <UploadCloud className="h-3.5 w-3.5 text-sky-400" />
              Upload audio file fallback
            </button>

            <button
              type="button"
              onClick={handleSendVoice}
              disabled={!voiceFile || submitting || isRecording || convertingWav}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Transcribing &amp; Roasting...
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  Log Voice Expense
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
