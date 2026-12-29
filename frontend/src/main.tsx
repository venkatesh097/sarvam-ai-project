import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Apply persisted or OS-preferred theme before first React paint without inline scripts (CSP-safe).
try {
  const stored = window.localStorage.getItem("sarvam_theme");
  const theme =
    stored === "light" || stored === "dark"
      ? stored
      : window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "dark" ? "#070B12" : "#F6F3EC");
  }
} catch {
  document.documentElement.dataset.theme = "light";
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Register minimal offline/PWA service worker on HTTPS or localhost only (CSP-safe).
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const isSecureContext =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isSecureContext) {
      return;
    }
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // Ignore registration failures in restricted/private browser contexts.
    });
  });
}
