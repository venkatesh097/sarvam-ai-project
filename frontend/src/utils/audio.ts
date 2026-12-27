const TARGET_SAMPLE_RATE = 16000;

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

function encodePcm16Wav(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

/**
 * Converts a browser MediaRecorder blob (WebM/Opus, Ogg, MP4) into a 16 kHz mono
 * 16-bit PCM WAV file so Saaras v4 REST always receives a clean, valid WAV payload.
 */
export async function blobTo16kMonoWav(blob: Blob, filename = "voice-recording.wav"): Promise<File> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Web Audio API is not supported in this browser.");
  }

  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const targetLength = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
    const offlineCtx = new OfflineAudioContext(1, targetLength, TARGET_SAMPLE_RATE);

    // Downmix to mono inside OfflineAudioContext automatically by routing all channels through a single source.
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(offlineCtx.destination);
    source.start(0);

    const rendered = await offlineCtx.startRendering();
    const monoSamples = rendered.getChannelData(0);
    const wavBlob = encodePcm16Wav(monoSamples, TARGET_SAMPLE_RATE);
    return new File([wavBlob], filename, { type: "audio/wav" });
  } finally {
    void audioCtx.close().catch(() => {});
  }
}

export function formatInr(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "₹0.00";
  }
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return value < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatLatency(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || Number.isNaN(ms)) {
    return "—";
  }
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(2)}s`;
  }
  return `${Math.round(ms)}ms`;
}

export function extractSplitCount(merchant: string | null | undefined): number | null {
  if (!merchant) return null;
  const match = merchant.match(/\(Split\s+1\/(\d+)\)/i);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed >= 2 ? parsed : null;
}

export function buildWhatsAppSplitMessage(
  merchant: string | null,
  perPersonShare: number | null,
  splitCount: number,
  template?: string
): string {
  const cleanLabel = (merchant ?? "our bill").replace(/\s*\(Split\s+1\/\d+\)/i, "").trim() || "our bill";
  const shareText = perPersonShare !== null ? formatInr(perPersonShare) : "your share";
  if (template) {
    return template
      .replace(/\{merchant\}/g, cleanLabel)
      .replace(/\{count\}/g, String(splitCount))
      .replace(/\{share\}/g, shareText);
  }
  return `Hey! Reminder for ${cleanLabel} (split ${splitCount} ways). Please UPI your share of ${shareText} when you get a chance. Sent via Sarvam AI Financial Enforcer.`;
}

/**
 * Strips any accidentally leaked `<expense_data>...</expense_data>` prompt wrapper tags
 * from LLM-generated roast strings (e.g. legacy DB rows) so raw XML never renders in UI.
 */
export function sanitizeRoastText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/<expense_data>[\s\S]*?<\/expense_data>/gi, "")
    .replace(/<\/?expense_data>/gi, "")
    .trim();
}

/**
 * Writes text to the clipboard using the async Clipboard API when available,
 * falling back to a hidden textarea + execCommand('copy') for restricted contexts.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy copy fallback.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
