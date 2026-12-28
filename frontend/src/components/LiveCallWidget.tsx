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
  const pulseScale = 1 + activeLevel * 0.35;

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
      ? "border-[#0F5132]/35 bg-[#E8F3ED] text-[#0F5132]"
      : callStatus === "listening"
      ? "border-[#0E7490]/35 bg-[#E6F4F7] text-[#0E7490]"
      : callStatus === "muted"
      ? "border-[#B45309]/40 bg-[#FEF3C7] text-[#92400E]"
      : callStatus === "connecting"
      ? "border-[#3730A3]/35 bg-[#E0E7FF] text-[#3730A3]"
      : callStatus === "error"
      ? "border-[#B91C1C]/35 bg-[#FEE2E2] text-[#B91C1C]"
      : "border-[#141413]/14 bg-[#F0ECE3] text-[#57534E]";

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      {drawerOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={t.liveCallButton}
          className="animate-enter flex w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-xl border border-[#141413]/20 bg-white shadow-[0_12px_32px_rgba(20,20,19,0.14)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[#141413]/12 bg-white px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#0F5132]/35 bg-[#E8F3ED]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full bg-[#0F5132]/15 transition-transform duration-100"
                  style={{
                    transform: isCallActive ? `scale(${pulseScale})` : "scale(1)",
                    opacity: isCallActive ? 0.3 + activeLevel * 0.6 : 0,
                  }}
                />
                {callStatus === "connecting" ? (
                  <Loader2 className="relative h-4 w-4 animate-spin text-[#0F5132]" />
                ) : (
                  <Phone className="relative h-4 w-4 text-[#0F5132]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-semibold text-[#141413]">
                  {t.liveCallButton}
                </p>
                <span
                  className={`indic-text mt-0.5 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full motion-reduce:animate-none ${
                      callStatus === "speaking"
                        ? "animate-pulse bg-[#0F5132]"
                        : callStatus === "listening"
                        ? "animate-pulse bg-[#0E7490]"
                        : callStatus === "muted"
                        ? "bg-[#B45309]"
                        : callStatus === "connecting"
                        ? "animate-pulse bg-[#3730A3]"
                        : callStatus === "error"
                        ? "bg-[#B91C1C]"
                        : "bg-[#57534E]"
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
              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-md p-1.5 text-[#57534E] transition hover:bg-[#F0ECE3] hover:text-[#141413]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Live Level Bars + Warm Stone Transcript Well */}
          <div
            ref={transcriptScrollRef}
            aria-live="polite"
            aria-relevant="additions text"
            className="max-h-60 min-h-[140px] space-y-2.5 overflow-y-auto bg-[#F0ECE3] px-4 py-3"
          >
            {isCallActive && (
              <div className="flex h-6 items-center justify-center gap-1" aria-hidden="true">
                {[0.55, 0.9, 1.0, 0.75, 0.95, 0.65, 0.85].map((weight, idx) => (
                  <span
                    key={idx}
                    className={`w-1 rounded-full transition-all duration-75 ${
                      callStatus === "speaking"
                        ? "bg-[#0F5132]"
                        : muted
                        ? "bg-[#B45309]/45"
                        : "bg-[#0E7490]"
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
                className="indic-text flex items-start gap-2 rounded-lg border border-[#B91C1C]/35 bg-[#FEE2E2] p-2.5 text-xs font-medium text-[#B91C1C]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {transcript.length === 0 && !errorMessage ? (
              <p className="indic-text py-6 text-center text-xs text-[#57534E]">
                {callStatus === "connecting" ? t.liveCallConnecting : t.liveCallEmptyHint}
              </p>
            ) : (
              transcript.map((item) => (
                <div
                  key={item.id}
                  className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`indic-text max-w-[85%] rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                      item.role === "user"
                        ? "border-[#0E7490]/30 bg-white text-[#141413]"
                        : "border-[#0F5132]/25 bg-[#E8F3ED] text-[#141413]"
                    }`}
                  >
                    <p
                      className={`mb-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        item.role === "user" ? "text-[#0E7490]" : "text-[#0F5132]"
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
          <div className="flex items-center gap-2 border-t border-[#141413]/12 bg-white px-4 py-3">
            {isCallActive ? (
              <>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  disabled={callStatus === "connecting"}
                  className={`indic-text inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors active:scale-[0.99] disabled:opacity-50 ${
                    muted
                      ? "border-[#B45309]/45 bg-[#FEF3C7] text-[#92400E] hover:bg-[#B45309] hover:text-white"
                      : "border-[#141413]/18 bg-[#F6F3EC] text-[#141413] hover:bg-[#F0ECE3]"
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
                  className="indic-text inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#B91C1C] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#991B1B] active:scale-[0.99]"
                >
                  <PhoneOff className="h-3.5 w-3.5 shrink-0" />
                  {t.liveCallEnd}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void startCall()}
                className="indic-text inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F5132] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A3D25] active:scale-[0.99]"
              >
                <Phone className="h-4 w-4 shrink-0" />
                {t.liveCallStartAgain}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Always-visible fixed bottom-right launcher pill */}
      <button
        ref={launcherRef}
        type="button"
        onClick={handleLauncherClick}
        className={`indic-text group inline-flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border px-4 py-3 text-xs font-semibold leading-tight text-white shadow-[0_6px_18px_rgba(20,20,19,0.2)] transition-colors duration-150 active:scale-95 sm:gap-2.5 sm:text-sm ${
          isCallActive
            ? "border-[#991B1B] bg-[#B91C1C] hover:bg-[#991B1B]"
            : "border-[#0A3D25] bg-[#0F5132] hover:bg-[#0A3D25]"
        }`}
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70 motion-reduce:animate-none" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
        </span>
        {isCallActive ? (
          <PhoneOff className="h-4 w-4 shrink-0" />
        ) : (
          <Phone className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
        )}
        <span>{isCallActive ? t.liveCallEnd : t.liveCallButton}</span>
      </button>
    </div>
  );
}
