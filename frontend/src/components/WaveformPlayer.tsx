import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { TranslationKeys } from "../i18n/translations";

const WAVEFORM_BARS = [
  28, 46, 72, 54, 88, 66, 38, 94, 78, 52, 64, 96, 70, 44, 84, 92,
  58, 40, 76, 86, 62, 48, 90, 74, 56, 82, 60, 42, 68, 50, 36, 26,
];

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export interface WaveformPlayerProps {
  t: TranslationKeys;
  audioSrc: string;
  accent: "rose" | "amber" | "emerald" | "cyan";
  receivedAt: number;
}

export function WaveformPlayer({ t, audioSrc, accent, receivedAt }: WaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setAutoplayBlocked(false);
    setIsPlaying(false);
    setHasEnded(false);
    setCurrentTime(0);
    setDuration(0);

    const el = audioRef.current;
    if (!el || !audioSrc) return;

    el.load();
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setAutoplayBlocked(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    }
  }, [audioSrc, receivedAt]);

  const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  const togglePlayPause = () => {
    const el = audioRef.current;
    if (!el) return;

    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    if (hasEnded || (duration > 0 && el.currentTime >= duration - 0.05)) {
      el.currentTime = 0;
      setHasEnded(false);
    }

    setAutoplayBlocked(false);
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    }
  };

  const handleReplay = () => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    setHasEnded(false);
    setAutoplayBlocked(false);
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    }
  };

  const seekToRatio = (ratio: number) => {
    const el = audioRef.current;
    if (!el || !duration || !Number.isFinite(duration)) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    el.currentTime = clamped * duration;
    setCurrentTime(el.currentTime);
    setHasEnded(false);
  };

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    seekToRatio((e.clientX - rect.left) / rect.width);
  };

  const btnClasses =
    accent === "rose"
      ? "bg-gradient-to-br from-rose-400 to-rose-600 text-white shadow-[0_0_24px_-4px_rgba(244,63,94,0.75)] hover:from-rose-300 hover:to-rose-500"
      : accent === "amber"
      ? "bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_24px_-4px_rgba(245,158,11,0.7)] hover:from-amber-200 hover:to-amber-400"
      : accent === "cyan"
      ? "bg-gradient-to-br from-cyan-300 to-sky-500 text-slate-950 shadow-[0_0_24px_-4px_rgba(6,182,212,0.75)] hover:from-cyan-200 hover:to-sky-400"
      : "bg-gradient-to-br from-emerald-300 to-teal-500 text-slate-950 shadow-[0_0_24px_-4px_rgba(16,185,129,0.75)] hover:from-emerald-200 hover:to-teal-400";

  const activeBarColor =
    accent === "rose"
      ? "bg-gradient-to-t from-rose-500 to-amber-300"
      : accent === "amber"
      ? "bg-gradient-to-t from-amber-500 to-yellow-200"
      : accent === "cyan"
      ? "bg-gradient-to-t from-cyan-500 to-emerald-200"
      : "bg-gradient-to-t from-emerald-500 to-cyan-300";

  const progressFill =
    accent === "rose"
      ? "bg-rose-400"
      : accent === "amber"
      ? "bg-amber-400"
      : accent === "cyan"
      ? "bg-cyan-400"
      : "bg-emerald-400";

  const primaryAriaLabel = isPlaying
    ? t.pauseAudio
    : hasEnded
    ? t.replay
    : t.playRoast;

  return (
    <div className="mt-4 rounded-xl border border-white/[0.08] bg-black/35 p-3">
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="metadata"
        className="hidden"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => {
          setIsPlaying(true);
          setHasEnded(false);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setHasEnded(true);
        }}
      />

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={primaryAriaLabel}
          title={primaryAriaLabel}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${btnClasses}`}
        >
          {isPlaying ? (
            <Pause className="h-4.5 w-4.5 fill-current" />
          ) : hasEnded ? (
            <RotateCcw className="h-4.5 w-4.5" />
          ) : (
            <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="relative flex h-9 cursor-pointer items-center gap-[3px] select-none" onClick={handleBarClick}>
            {WAVEFORM_BARS.map((heightPct, idx) => {
              const barRatio = idx / (WAVEFORM_BARS.length - 1);
              const isPlayed = barRatio <= progress;
              const delayMs = (idx % 7) * 90;

              return (
                <div
                  key={idx}
                  className={`waveform-bar flex-1 rounded-full ${
                    isPlaying ? "waveform-bar-active" : ""
                  } ${isPlayed ? activeBarColor : "bg-white/[0.14]"}`}
                  style={{
                    height: `${heightPct}%`,
                    animationDelay: isPlaying ? `${delayMs}ms` : undefined,
                    animationDuration: isPlaying ? `${0.75 + (idx % 4) * 0.14}s` : undefined,
                  }}
                />
              );
            })}

            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.05}
              value={Math.min(currentTime, duration > 0 ? duration : 1)}
              onChange={(e) => seekToRatio(Number(e.target.value) / (duration > 0 ? duration : 1))}
              aria-label={t.seekAudioAria}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className={`h-full rounded-full transition-[width] duration-100 ${progressFill}`}
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <span className="tabular-nums shrink-0 font-mono text-[11px] font-medium text-slate-300">
              {formatAudioTime(currentTime)} / {formatAudioTime(duration)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReplay}
          aria-label={t.replay}
          title={t.replay}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-white/20 hover:bg-white/[0.09] hover:text-white active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-400">
          <Volume2 className={`h-3.5 w-3.5 shrink-0 ${isPlaying ? "text-emerald-400" : "text-slate-500"}`} />
          Bulbul v4
        </span>

        {autoplayBlocked && (
          <span className="indic-text inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
            <VolumeX className="h-3 w-3 shrink-0" />
            {t.autoplayBlocked}
          </span>
        )}
      </div>
    </div>
  );
}
