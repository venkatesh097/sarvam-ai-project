import { useEffect, useRef, useState } from "react";
import {
  AgentState,
  BrowserAudioInterface,
  ConversationAgent,
  InteractionType,
  SDKError,
  type AudioLevel,
  type InteractionConfig,
  type ServerEventBase,
  type ServerTextChunkMsg,
  type ServerTextMsgType,
  type ServerTranscriptMsg,
} from "@sarvam/voice-agents-sdk/browser";
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  X,
} from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";

const AGENT_APP_ID = "Conversatio-1f12b9c3-a368";
const AGENT_ORG_ID = "01a18d97-686f-7d22-b0fc-c946c0a12a77";
const AGENT_WORKSPACE_ID = "01a18d97-6875-75a6-93e5-e470352ad0d2";
const AGENT_USER_ID = "demo-user";
const PROXY_BASE_URL = "/api/sarvam/";

const LANGUAGE_MAP: Record<string, NonNullable<InteractionConfig["initial_language_name"]>> = {
  "hi-IN": "Hindi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "mr-IN": "Marathi",
  "bn-IN": "Bengali",
  "gu-IN": "Gujarati",
  "pa-IN": "Punjabi",
  "od-IN": "Odia",
  "en-IN": "English",
} as Record<string, NonNullable<InteractionConfig["initial_language_name"]>>;

type CallStatus = "idle" | "connecting" | "listening" | "speaking" | "muted" | "ended" | "error";

interface TranscriptEntry {
  id: string;
  role: "user" | "bot";
  text: string;
  streaming?: boolean;
}

interface LiveCallWidgetProps {
  t: TranslationKeys;
  selectedLanguage: string;
}

function mapFriendlyCallError(err: unknown, t: TranslationKeys): string {
  const errObj = err as { name?: string; statusCode?: number; message?: string } | null;
  const name = errObj?.name ?? "";
  const message = (errObj?.message ?? "").toLowerCase();
  const statusCode = err instanceof SDKError ? err.statusCode : errObj?.statusCode;

  if (name === "NotAllowedError" || message.includes("permission denied")) {
    return t.liveCallErrMicDenied;
  }
  if (name === "NotFoundError" || message.includes("requested device not found")) {
    return t.liveCallErrNoMic;
  }
  if (statusCode === 503 || message.includes("voice_agent_unconfigured") || message.includes("503")) {
    return t.liveCallErrNotConfigured;
  }
  if (message.includes("no committed version") || statusCode === 404) {
    return t.liveCallErrAgentUnavailable;
  }
  return t.liveCallErrGeneric;
}

export function LiveCallWidget({ t, selectedLanguage }: LiveCallWidgetProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [muted, setMuted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const agentRef = useRef<ConversationAgent | null>(null);
  const activeCallRef = useRef<boolean>(false);
  const mutedRef = useRef<boolean>(false);
  const transcriptScrollRef = useRef<HTMLDivElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const entryCounterRef = useRef(0);
  const lastBotTranscriptRef = useRef<string>("");

  mutedRef.current = muted;

  useEffect(() => {
    const el = transcriptScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 80) {
      el.scrollTop = el.scrollHeight;
    }
  }, [transcript]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (activeCallRef.current) {
          void stopActiveCall("ended");
        }
        setDrawerOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  // Ensure cleanup on unmount (single-use WebSocket URLs cannot be reconnected).
  useEffect(() => {
    return () => {
      activeCallRef.current = false;
      const current = agentRef.current;
      agentRef.current = null;
      if (current) {
        void current.stop().catch(() => {});
      }
    };
  }, []);

  const appendTurn = (role: "user" | "bot", text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscript((curr) => {
      if (role === "bot") {
        lastBotTranscriptRef.current = clean;
        // Replace any in-progress streaming bot bubble with the finalized transcript turn.
        const filtered = curr.filter((item) => !(item.role === "bot" && item.streaming));
        entryCounterRef.current += 1;
        return [...filtered, { id: `turn-${entryCounterRef.current}`, role, text: clean }];
      }
      entryCounterRef.current += 1;
      return [...curr, { id: `turn-${entryCounterRef.current}`, role, text: clean }];
    });
  };

  const handleTextChunk = (msg: ServerTextChunkMsg | ServerTextMsgType) => {
    const chunk = msg.text ?? "";
    if (!chunk.trim()) return;
    setTranscript((curr) => {
      if (msg.type === "server.media.text") {
        const clean = chunk.trim();
        if (clean === lastBotTranscriptRef.current) return curr;
        entryCounterRef.current += 1;
        return [...curr.filter((item) => !(item.role === "bot" && item.streaming)), {
          id: `txt-${entryCounterRef.current}`,
          role: "bot",
          text: clean,
        }];
      }

      const last = curr[curr.length - 1];
      if (last && last.role === "bot" && last.streaming) {
        return [
          ...curr.slice(0, -1),
          { ...last, text: last.text + chunk },
        ];
      }
      entryCounterRef.current += 1;
      return [
        ...curr,
        { id: `stream-${entryCounterRef.current}`, role: "bot", text: chunk, streaming: true },
      ];
    });
  };

  const stopActiveCall = async (targetStatus: CallStatus = "ended") => {
    activeCallRef.current = false;
    setAudioLevel(0);
    setOutputLevel(0);
    setMuted(false);

    const current = agentRef.current;
    agentRef.current = null;
    if (current) {
      try {
        await current.stop();
      } catch {
        // Ignore teardown errors when closing an already-ended session.
      }
    }
    setCallStatus(targetStatus);
  };

  const startCall = async () => {
    if (agentRef.current) {
      await stopActiveCall("idle");
    }

    setDrawerOpen(true);
    setErrorMessage(null);
    setTranscript([]);
    setMuted(false);
    setAudioLevel(0);
    setOutputLevel(0);
    setCallStatus("connecting");
    lastBotTranscriptRef.current = "";
    activeCallRef.current = true;

    try {
      const audioInterface = new BrowserAudioInterface(16000, {
        outputLevelCallback: (level) => {
          setOutputLevel(Math.min(1, Math.max(0, level.rms * 4)));
        },
      });

      const agent = new ConversationAgent({
        apiKey: "",
        baseUrl: PROXY_BASE_URL,
        platform: "browser",
        audioInterface,
        config: {
          user_identifier_type: "custom",
          user_identifier: AGENT_USER_ID,
          org_id: AGENT_ORG_ID,
          workspace_id: AGENT_WORKSPACE_ID,
          app_id: AGENT_APP_ID,
          interaction_type: InteractionType.CALL,
          input_sample_rate: 16000,
          output_sample_rate: 16000,
          initial_language_name:
            LANGUAGE_MAP[selectedLanguage] ??
            ("Hindi" as NonNullable<InteractionConfig["initial_language_name"]>),
        },
        audioLevelCallback: (level: AudioLevel) => {
          const normalized = Math.min(1, Math.max(0, level.rms * 4));
          if (level.direction === "output") {
            setOutputLevel(normalized);
          } else {
            setAudioLevel(normalized);
          }
        },
        stateCallback: (newState: AgentState) => {
          if (!activeCallRef.current) return;
          if (newState === AgentState.CONNECTING) {
            setCallStatus("connecting");
          } else if (newState === AgentState.SPEAKING) {
            setCallStatus("speaking");
          } else if (newState === AgentState.LISTENING || newState === AgentState.CONNECTED) {
            setCallStatus(mutedRef.current ? "muted" : "listening");
          } else if (newState === AgentState.IDLE) {
            setCallStatus("ended");
            activeCallRef.current = false;
          } else if (newState === AgentState.ERROR) {
            setErrorMessage((prev) => prev ?? t.liveCallErrGeneric);
            setCallStatus("error");
            activeCallRef.current = false;
          }
        },
        transcriptCallback: async (msg: ServerTranscriptMsg) => {
          appendTurn(msg.role === "user" ? "user" : "bot", msg.content);
        },
        textCallback: async (msg: ServerTextChunkMsg | ServerTextMsgType) => {
          handleTextChunk(msg);
        },
        eventCallback: async (event: ServerEventBase) => {
          if (event.type === "server.event.user_interrupt") {
            setOutputLevel(0);
          }
        },
        endCallback: async () => {
          if (activeCallRef.current) {
            activeCallRef.current = false;
            setAudioLevel(0);
            setOutputLevel(0);
            setCallStatus("ended");
          }
        },
      });

      agentRef.current = agent;
      // Called directly inside user click gesture so browser permits mic + Web Audio playback.
      await agent.start();
    } catch (err) {
      activeCallRef.current = false;
      const failed = agentRef.current;
      agentRef.current = null;
      if (failed) {
        void failed.stop().catch(() => {});
      }
      setErrorMessage(mapFriendlyCallError(err, t));
      setCallStatus("error");
    }
  };

  const handleToggleMute = () => {
    const agent = agentRef.current;
    if (!agent || !activeCallRef.current) return;
    if (muted) {
      agent.unmute();
      setMuted(false);
      setCallStatus((curr) => (curr === "muted" ? "listening" : curr));
    } else {
      agent.mute();
      setMuted(true);
      setCallStatus("muted");
    }
  };

  const handleLauncherClick = () => {
    if (drawerOpen) {
      if (activeCallRef.current) {
        void stopActiveCall("ended");
      } else {
        void startCall();
      }
      return;
    }
    void startCall();
  };

  const isCallActive =
    callStatus === "connecting" ||
    callStatus === "listening" ||
    callStatus === "speaking" ||
    callStatus === "muted";

  const activeLevel = callStatus === "speaking" ? outputLevel : muted ? 0 : audioLevel;
  const pulseScale = 1 + activeLevel * 0.45;

  const statusLabel =
    callStatus === "connecting"
      ? t.liveCallConnecting
      : callStatus === "speaking"
      ? t.liveCallSpeaking
      : callStatus === "muted"
      ? t.liveCallMuted
      : callStatus === "listening"
      ? t.liveCallListening
      : callStatus === "ended"
      ? t.liveCallEnded
      : t.liveCallReady;

  const statusBadgeClass =
    callStatus === "speaking"
      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
      : callStatus === "listening"
      ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
      : callStatus === "muted"
      ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
      : callStatus === "connecting"
      ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
      : callStatus === "error"
      ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
      : "border-white/15 bg-white/[0.06] text-slate-300";

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      {drawerOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={t.liveCallButton}
          className="glass-card animate-enter flex w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border-emerald-400/25 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.95),0_0_32px_-12px_rgba(16,185,129,0.45)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-black/40 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-400/40">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full bg-emerald-400/25 transition-transform duration-100"
                  style={{
                    transform: isCallActive ? `scale(${pulseScale})` : "scale(1)",
                    opacity: isCallActive ? 0.35 + activeLevel * 0.65 : 0,
                  }}
                />
                {callStatus === "connecting" ? (
                  <Loader2 className="relative h-4 w-4 animate-spin text-emerald-300" />
                ) : (
                  <Phone className="relative h-4 w-4 text-emerald-300" />
                )}
              </div>
              <div className="min-w-0">
                <p className="indic-text truncate text-sm font-bold text-white">
                  {t.liveCallButton}
                </p>
                <span
                  className={`indic-text mt-0.5 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full motion-reduce:animate-none ${
                      callStatus === "speaking"
                        ? "animate-pulse bg-emerald-400"
                        : callStatus === "listening"
                        ? "animate-pulse bg-cyan-400"
                        : callStatus === "muted"
                        ? "bg-amber-400"
                        : callStatus === "connecting"
                        ? "animate-pulse bg-indigo-400"
                        : callStatus === "error"
                        ? "bg-rose-400"
                        : "bg-slate-400"
                    }`}
                  />
                  {statusLabel}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (activeCallRef.current) {
                  void stopActiveCall("ended");
                }
                setDrawerOpen(false);
                launcherRef.current?.focus();
              }}
              aria-label={t.dismissAria}
              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Live Level Bars + Transcript */}
          <div
            ref={transcriptScrollRef}
            aria-live="polite"
            aria-relevant="additions text"
            className="max-h-60 min-h-[140px] space-y-2.5 overflow-y-auto bg-[#070a12]/80 px-4 py-3"
          >
            {isCallActive && (
              <div className="flex h-6 items-center justify-center gap-1" aria-hidden="true">
                {[0.55, 0.9, 1.0, 0.75, 0.95, 0.65, 0.85].map((weight, idx) => (
                  <span
                    key={idx}
                    className={`w-1 rounded-full transition-all duration-75 ${
                      callStatus === "speaking"
                        ? "bg-emerald-400"
                        : muted
                        ? "bg-amber-400/40"
                        : "bg-cyan-400"
                    }`}
                    style={{
                      height: `${Math.max(18, Math.min(100, Math.round(activeLevel * weight * 100 + 18)))}%`,
                    }}
                  />
                ))}
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="indic-text flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 p-2.5 text-xs text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{errorMessage}</span>
              </div>
            )}

            {transcript.length === 0 && !errorMessage ? (
              <p className="indic-text py-6 text-center text-xs text-slate-400">
                {callStatus === "connecting" ? t.liveCallConnecting : t.liveCallEmptyHint}
              </p>
            ) : (
              transcript.map((item) => (
                <div
                  key={item.id}
                  className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`indic-text max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      item.role === "user"
                        ? "rounded-br-sm border border-cyan-400/30 bg-cyan-500/15 text-cyan-50"
                        : "rounded-bl-sm border border-white/10 bg-white/[0.06] text-slate-100"
                    }`}
                  >
                    <p
                      className={`mb-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        item.role === "user" ? "text-cyan-300" : "text-emerald-300"
                      }`}
                    >
                      {item.role === "user" ? t.liveCallYou : t.liveCallEnforcer}
                    </p>
                    <p>{item.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 border-t border-white/[0.08] bg-black/50 px-4 py-3">
            {isCallActive ? (
              <>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  disabled={callStatus === "connecting"}
                  className={`indic-text inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-[0.985] disabled:opacity-50 ${
                    muted
                      ? "border-amber-400/45 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30"
                      : "border-white/15 bg-white/[0.06] text-slate-100 hover:bg-white/[0.12]"
                  }`}
                >
                  {muted ? (
                    <>
                      <MicOff className="h-3.5 w-3.5 shrink-0" />
                      {t.liveCallUnmute}
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 shrink-0" />
                      {t.liveCallMute}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void stopActiveCall("ended")}
                  className="indic-text inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 px-3 py-2 text-xs font-bold text-white shadow-[0_8px_20px_-8px_rgba(225,29,72,0.8)] transition hover:brightness-110 active:scale-[0.985]"
                >
                  <PhoneOff className="h-3.5 w-3.5 shrink-0" />
                  {t.liveCallEnd}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void startCall()}
                className="indic-text inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-3 py-2.5 text-xs font-bold text-slate-950 shadow-[0_10px_24px_-10px_rgba(16,185,129,0.75)] transition hover:brightness-110 active:scale-[0.985]"
              >
                <Phone className="h-4 w-4 shrink-0" />
                {t.liveCallStartAgain}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Always-visible fixed bottom-right launcher button */}
      <button
        ref={launcherRef}
        type="button"
        onClick={handleLauncherClick}
        className={`indic-text group inline-flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border px-4 py-3 text-xs font-bold leading-tight shadow-[0_16px_40px_-10px_rgba(0,0,0,0.9),0_0_28px_-10px_rgba(16,185,129,0.65)] backdrop-blur-md transition-all duration-200 active:scale-95 sm:gap-2.5 sm:text-sm ${
          isCallActive
            ? "border-rose-400/50 bg-gradient-to-r from-rose-600 to-rose-700 text-white shadow-[0_16px_40px_-10px_rgba(0,0,0,0.9),0_0_28px_-8px_rgba(225,29,72,0.75)] hover:brightness-110"
            : "border-emerald-400/45 bg-gradient-to-r from-[#0d1f1d]/95 via-[#0b1622]/95 to-[#0d2220]/95 text-emerald-100 hover:border-emerald-300/70 hover:text-white"
        }`}
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 motion-reduce:animate-none ${
              isCallActive ? "bg-white" : "bg-emerald-400"
            }`}
          />
          <span
            className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
              isCallActive ? "bg-white" : "bg-emerald-400"
            }`}
          />
        </span>
        {isCallActive ? (
          <PhoneOff className="h-4 w-4 shrink-0" />
        ) : (
          <Phone className="h-4 w-4 shrink-0 text-emerald-300 transition-transform duration-200 group-hover:scale-110" />
        )}
        <span>{isCallActive ? t.liveCallEnd : t.liveCallButton}</span>
      </button>
    </div>
  );
}
