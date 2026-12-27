import { Loader2, Mic, ReceiptText, RotateCcw, ShieldAlert, Sparkles } from "lucide-react";

export type DemoAction = "receipt" | "voice" | "duplicate" | "reset";

interface JudgeModeBannerProps {
  activeAction: DemoAction | null;
  slowRequestNotice: boolean;
  onDemoReceipt: () => void;
  onDemoVoice: () => void;
  onDemoDuplicate: () => void;
  onDemoReset: () => void;
  disabled: boolean;
}

export function JudgeModeBanner({
  activeAction,
  slowRequestNotice,
  onDemoReceipt,
  onDemoVoice,
  onDemoDuplicate,
  onDemoReset,
  disabled,
}: JudgeModeBannerProps) {
  const isBusy = activeAction !== null || disabled;

  return (
    <section className="glass-card rounded-2xl border-emerald-500/20 px-4 py-3.5 sm:px-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-start gap-2.5 sm:items-center">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-white">1-Click Judge Mode</h2>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/25">
                No mic or receipt needed
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Trigger live Document AI, Saaras v4, Prism, 105B, Bulbul v4 &amp; SHA-256 duplicate blocking in one click.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={onDemoReceipt}
            disabled={isBusy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-500/35 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
          >
            {activeAction === "receipt" ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-300" />
            ) : (
              <ReceiptText className="h-4 w-4 text-emerald-300" />
            )}
            <span>Demo Receipt</span>
          </button>

          <button
            type="button"
            onClick={onDemoVoice}
            disabled={isBusy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
          >
            {activeAction === "voice" ? (
              <Loader2 className="h-4 w-4 animate-spin text-sky-300" />
            ) : (
              <Mic className="h-4 w-4 text-sky-300" />
            )}
            <span>Demo Hinglish Voice</span>
          </button>

          <button
            type="button"
            onClick={onDemoDuplicate}
            disabled={isBusy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 ring-1 ring-amber-500/35 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
          >
            {activeAction === "duplicate" ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-amber-300" />
            )}
            <span>Test Duplicate (409)</span>
          </button>

          <button
            type="button"
            onClick={onDemoReset}
            disabled={isBusy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800/90 px-3.5 py-2 text-xs font-semibold text-slate-200 ring-1 ring-slate-600/60 transition hover:bg-slate-700/80 disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
          >
            {activeAction === "reset" ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-300" />
            ) : (
              <RotateCcw className="h-4 w-4 text-slate-300" />
            )}
            <span>Reset Demo</span>
          </button>
        </div>
      </div>

      {slowRequestNotice && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-300" />
          <span>Waking up cloud AI services on Render free tier... Please hold tight.</span>
        </div>
      )}
    </section>
  );
}
