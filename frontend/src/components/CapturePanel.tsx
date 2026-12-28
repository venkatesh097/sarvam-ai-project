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
import { tFormat, type TranslationKeys } from "../i18n/translations";
import { blobTo16kMonoWav } from "../utils/audio";

const MAX_RECORD_SECONDS = 29;

interface CapturePanelProps {
  t: TranslationKeys;
  onSubmitReceipt: (file: File) => Promise<void>;
  onSubmitVoice: (file: File) => Promise<void>;
  submitting: boolean;
  onError: (message: string) => void;
}

export function CapturePanel({
  t,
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
      onError(t.micNotSupported);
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
          onError(t.noAudioCaptured);
          return;
        }
        setConvertingWav(true);
        try {
          const wavFile = await blobTo16kMonoWav(recordedBlob, `voice-${Date.now()}.wav`);
          selectVoiceFile(wavFile);
        } catch {
          onError(t.wavConvertFailed);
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
      onError(t.micDenied);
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
    <section className="glass-card flex h-full flex-col rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="indic-text text-xs font-bold uppercase tracking-wider text-slate-300">
          {t.liveCapture}
        </h2>

        {/* Segmented control pill */}
        <div
          role="tablist"
          aria-label={t.liveCapture}
          className="inline-flex rounded-xl bg-black/45 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "receipt"}
            onClick={() => setTab("receipt")}
            className={`indic-text inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
              tab === "receipt"
                ? "bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-400/40 shadow-[0_0_16px_-6px_rgba(16,185,129,0.75)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5 shrink-0" />
            {t.receiptTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "voice"}
            onClick={() => setTab("voice")}
            className={`indic-text inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
              tab === "voice"
                ? "bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/40 shadow-[0_0_16px_-6px_rgba(6,182,212,0.75)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Mic className="h-3.5 w-3.5 shrink-0" />
            {t.voiceTab}
          </button>
        </div>
      </div>

      {tab === "receipt" ? (
        <div className="mt-4 flex flex-1 flex-col justify-between gap-3.5">
          <div className="flex flex-1 flex-col gap-2.5">
            <div
              role="button"
              tabIndex={0}
              aria-label={t.receiptDropzoneAria}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleReceiptDrop}
              onClick={() => receiptInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  receiptInputRef.current?.click();
                }
              }}
              className={`group flex flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/80 ${
                isDragging
                  ? "scale-[1.01] border-emerald-400 bg-emerald-500/[0.1] shadow-[0_0_32px_-12px_rgba(16,185,129,0.7)]"
                  : "border-white/[0.14] bg-black/30 hover:border-emerald-400/50 hover:bg-emerald-500/[0.04]"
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
                <div className="animate-enter flex flex-col items-center gap-3">
                  {receiptPreviewUrl ? (
                    <img
                      src={receiptPreviewUrl}
                      alt={t.receiptPreviewAlt}
                      className="max-h-44 rounded-xl object-contain ring-1 ring-white/15 shadow-lg"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/35">
                      <FileText className="h-8 w-8" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2.5 py-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] text-emerald-400 shadow-[0_0_24px_-10px_rgba(16,185,129,0.5)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:bg-emerald-500/10">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="indic-text text-sm font-semibold text-slate-100">
                    {t.dropReceiptPrompt}
                  </p>
                  <p className="indic-text text-xs text-slate-400">{t.receiptFormatsHint}</p>
                </div>
              )}
            </div>

            {receiptFile && (
              <div className="animate-enter flex items-center justify-between gap-2 rounded-xl bg-black/35 px-3 py-1.5 text-xs text-slate-300">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-medium text-white">
                    {receiptFile.name}
                  </span>
                  <span className="tabular-nums shrink-0 text-slate-400">
                    ({(receiptFile.size / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectReceipt(null);
                    if (receiptInputRef.current) receiptInputRef.current.value = "";
                  }}
                  className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-rose-300"
                  title={t.removeFileTitle}
                  aria-label={t.removeFileTitle}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSendReceipt}
            disabled={!receiptFile || submitting}
            className="indic-text inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2.5 text-center text-sm font-bold text-slate-950 shadow-[0_12px_28px_-12px_rgba(16,185,129,0.75)] transition-all duration-200 hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                {t.scanningReceipt}
              </>
            ) : (
              <>
                <ReceiptText className="h-4 w-4 shrink-0" />
                {t.analyzeReceipt}
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="mt-4 flex flex-1 flex-col justify-between gap-3.5">
          {/* Mic Recorder Box */}
          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 rounded-2xl border border-white/[0.08] bg-black/30 px-4 py-6 text-center">
            <div className="relative flex items-center justify-center">
              {isRecording && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute h-24 w-24 rounded-full border border-rose-400/35 bg-rose-500/10"
                />
              )}
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                disabled={submitting || convertingWav}
                className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-full transition-all duration-200 active:scale-95 disabled:opacity-50 ${
                  isRecording
                    ? "recording-pulse bg-gradient-to-br from-rose-500 to-rose-600 text-white hover:brightness-110"
                    : "mic-halo bg-cyan-500/20 text-cyan-200 ring-2 ring-cyan-400/45 hover:bg-cyan-500/30"
                }`}
                aria-label={isRecording ? t.stopRecordingAria : t.startRecordingAria}
              >
                {convertingWav ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : isRecording ? (
                  <Square className="h-6 w-6 fill-current" />
                ) : (
                  <Mic className="h-7 w-7" />
                )}
              </button>
            </div>

            <div>
              {isRecording ? (
                <div className="space-y-1.5">
                  <p className="indic-text tabular-nums font-mono text-sm font-bold text-rose-300">
                    {tFormat(t.recordingTimer, {
                      time: formatTimer(recordSeconds),
                      max: MAX_RECORD_SECONDS,
                    })}
                  </p>
                  <div className="mx-auto flex h-4 w-24 items-center justify-center gap-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                      <span
                        key={i}
                        className="waveform-bar waveform-bar-active w-1 rounded-full bg-rose-400"
                        style={{
                          height: `${45 + ((i * 23) % 55)}%`,
                          animationDelay: `${i * 80}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : convertingWav ? (
                <p className="indic-text text-sm font-medium text-cyan-300">
                  {t.convertingWav}
                </p>
              ) : (
                <p className="indic-text text-sm font-semibold text-slate-100">
                  {t.tapMicPrompt}
                </p>
              )}
              <p className="indic-text mt-1 text-xs text-slate-400">
                {t.voiceExampleHint}
              </p>
            </div>

            {voiceFile && voicePreviewUrl && (
              <div className="animate-enter w-full space-y-2 rounded-xl bg-black/45 p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="tabular-nums truncate font-medium text-cyan-200">
                    {voiceFile.name} ({(voiceFile.size / 1024).toFixed(0)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      selectVoiceFile(null);
                      if (voiceInputRef.current) voiceInputRef.current.value = "";
                    }}
                    className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-rose-300"
                    title={t.clearAudioTitle}
                    aria-label={t.clearAudioTitle}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <audio controls src={voicePreviewUrl} className="h-9 w-full" />
              </div>
            )}
          </div>

          {/* Audio Upload Fallback */}
          <div className="flex flex-wrap items-center gap-2">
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
              className="indic-text inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-medium text-slate-300 transition-all duration-200 hover:border-cyan-400/45 hover:bg-cyan-500/[0.08] hover:text-white disabled:opacity-45"
            >
              <UploadCloud className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
              {t.uploadAudioFallback}
            </button>

            <button
              type="button"
              onClick={handleSendVoice}
              disabled={!voiceFile || submitting || isRecording || convertingWav}
              className="indic-text inline-flex min-w-[160px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-4 py-2.5 text-center text-sm font-bold text-slate-950 shadow-[0_12px_28px_-12px_rgba(6,182,212,0.7)] transition-all duration-200 hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  {t.transcribingVoice}
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 shrink-0" />
                  {t.logVoiceExpense}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
