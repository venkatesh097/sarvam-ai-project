import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
  const tabGroupRef = useRef<HTMLDivElement | null>(null);
  const tabBtnRefs = useRef<Partial<Record<"receipt" | "voice", HTMLButtonElement | null>>>({});
  const [thumbStyle, setThumbStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureActiveTab = useCallback(() => {
    const activeBtn = tabBtnRefs.current[tab];
    if (!activeBtn) return;
    setThumbStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [tab]);

  useLayoutEffect(() => {
    measureActiveTab();
  }, [measureActiveTab, t.receiptTab, t.voiceTab]);

  useEffect(() => {
    const group = tabGroupRef.current;
    if (!group || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measureActiveTab);
      return () => window.removeEventListener("resize", measureActiveTab);
    }
    const ro = new ResizeObserver(measureActiveTab);
    ro.observe(group);
    return () => ro.disconnect();
  }, [measureActiveTab]);

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);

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
    <section className="ledger-card flex h-full flex-col rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-3.5">
        <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
          {t.liveCapture}
        </h2>

        <div
          ref={tabGroupRef}
          role="tablist"
          aria-label={t.liveCapture}
          className="ledger-well relative inline-flex items-center gap-0.5 rounded-lg p-0.5"
        >
          <span
            aria-hidden="true"
            style={{
              width: `${thumbStyle.width}px`,
              transform: `translate3d(${thumbStyle.left}px, 0, 0)`,
              backgroundColor: tab === "receipt" ? "var(--green)" : "var(--teal)",
            }}
            className={`pointer-events-none absolute inset-y-0.5 left-0 rounded-md shadow-sm motion-reduce:transition-none ${
              thumbStyle.ready
                ? "opacity-100 transition-[transform,width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                : "opacity-0"
            }`}
          />
          <button
            ref={(el) => {
              tabBtnRefs.current.receipt = el;
            }}
            type="button"
            role="tab"
            aria-selected={tab === "receipt"}
            onClick={() => setTab("receipt")}
            className={`indic-text relative z-10 inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-200 ${
              tab === "receipt"
                ? `${thumbStyle.ready ? "bg-transparent" : "bg-[var(--green)]"} text-[var(--green-fg)]`
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5 shrink-0" />
            {t.receiptTab}
          </button>
          <button
            ref={(el) => {
              tabBtnRefs.current.voice = el;
            }}
            type="button"
            role="tab"
            aria-selected={tab === "voice"}
            onClick={() => setTab("voice")}
            className={`indic-text relative z-10 inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-200 ${
              tab === "voice"
                ? `${thumbStyle.ready ? "bg-transparent" : "bg-[var(--teal)]"} text-white`
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            <Mic className="h-3.5 w-3.5 shrink-0" />
            {t.voiceTab}
          </button>
        </div>
      </div>

      {tab === "receipt" ? (
        <div
          key="receipt"
          role="tabpanel"
          className="tab-slide-from-left mt-4 flex flex-1 flex-col justify-between gap-3.5"
        >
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
              className={`group flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors duration-150 ${
                isDragging
                  ? "border-[var(--green-ink)] bg-[var(--green-wash)]"
                  : "border-[var(--border-strong)] bg-[var(--paper)] hover:border-[var(--green-border)] hover:bg-[var(--green-wash)]"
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
                      className="max-h-44 rounded-lg border border-[var(--border)] bg-[var(--card)] object-contain p-1"
                    />
                  ) : (
                    <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--green-border)] bg-[var(--green-wash)] text-[var(--green-ink)]">
                      <FileText className="h-7 w-7" />
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2.5 py-5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--green-border)] bg-[var(--card)] text-[var(--green-ink)] transition-transform duration-150 group-hover:-translate-y-0.5">
                    <UploadCloud className="h-5 w-5" />
                  </span>
                  <p className="indic-text text-sm font-semibold text-[var(--ink)]">
                    {t.dropReceiptPrompt}
                  </p>
                  <p className="indic-text text-xs text-[var(--ink-muted)]">{t.receiptFormatsHint}</p>
                </div>
              )}
            </div>

            {receiptFile && (
              <div className="animate-enter flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--well)] px-3 py-1.5 text-xs text-[var(--ink-secondary)]">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-semibold text-[var(--ink)]">
                    {receiptFile.name}
                  </span>
                  <span className="font-tabular-mono shrink-0 text-[var(--ink-muted)]">
                    ({(receiptFile.size / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectReceipt(null);
                    if (receiptInputRef.current) receiptInputRef.current.value = "";
                  }}
                  className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md p-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--vermilion-wash)] hover:text-[var(--vermilion-ink)]"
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
            className="indic-text inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--green)] px-4 py-2.5 text-center text-sm font-semibold text-[var(--green-fg)] transition-colors hover:bg-[var(--green-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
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
        <div
          key="voice"
          role="tabpanel"
          className="tab-slide-from-right mt-4 flex flex-1 flex-col justify-between gap-3.5"
        >
          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--paper)] px-4 py-6 text-center">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={submitting || convertingWav}
              className={`relative flex h-16 w-16 items-center justify-center rounded-full transition-colors duration-150 active:scale-95 disabled:opacity-50 ${
                isRecording
                  ? "recording-pulse bg-[var(--vermilion)] text-white"
                  : "bg-[var(--teal)] text-white hover:bg-[var(--teal-hover)]"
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

            <div>
              {isRecording ? (
                <div className="space-y-1.5">
                  <p className="indic-text font-tabular-mono text-sm font-bold text-[var(--vermilion-ink)]">
                    {tFormat(t.recordingTimer, {
                      time: formatTimer(recordSeconds),
                      max: MAX_RECORD_SECONDS,
                    })}
                  </p>
                  <div className="mx-auto flex h-4 w-24 items-center justify-center gap-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                      <span
                        key={i}
                        className="waveform-bar waveform-bar-active w-1 rounded-full bg-[var(--vermilion-ink)]"
                        style={{
                          height: `${45 + ((i * 23) % 55)}%`,
                          animationDelay: `${i * 80}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : convertingWav ? (
                <p className="indic-text text-sm font-medium text-[var(--teal-ink)]">
                  {t.convertingWav}
                </p>
              ) : (
                <p className="indic-text text-sm font-semibold text-[var(--ink)]">
                  {t.tapMicPrompt}
                </p>
              )}
              <p className="indic-text mt-1 text-xs text-[var(--ink-muted)]">
                {t.voiceExampleHint}
              </p>
            </div>

            {voiceFile && voicePreviewUrl && (
              <div className="animate-enter w-full space-y-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-tabular-mono truncate font-semibold text-[var(--teal-ink)]">
                    {voiceFile.name} ({(voiceFile.size / 1024).toFixed(0)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      selectVoiceFile(null);
                      if (voiceInputRef.current) voiceInputRef.current.value = "";
                    }}
                    className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md p-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--vermilion-wash)] hover:text-[var(--vermilion-ink)]"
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
              className="indic-text inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--well)] px-3 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--teal-border)] hover:bg-[var(--teal-wash)] hover:text-[var(--teal-ink)] disabled:opacity-45"
            >
              <UploadCloud className="h-3.5 w-3.5 shrink-0 text-[var(--teal-ink)]" />
              {t.uploadAudioFallback}
            </button>

            <button
              type="button"
              onClick={handleSendVoice}
              disabled={!voiceFile || submitting || isRecording || convertingWav}
              className="indic-text inline-flex min-h-[44px] min-w-[160px] flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--teal)] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[var(--teal-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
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
