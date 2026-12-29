import { useEffect, useState } from "react";

export type RouteId =
  | "home"
  | "app"
  | "create-account"
  | "signin"
  | "faq"
  | "privacy"
  | "not-found";

const ROUTE_CHANGE_EVENT = "sarvam:routechange";

export function normalizePathname(raw: string): string {
  if (!raw || raw === "/") return "/";
  const trimmed = raw.replace(/\/+$/, "");
  return (trimmed || "/").toLowerCase();
}

export function resolveRoute(pathname: string): RouteId {
  const path = normalizePathname(pathname);
  switch (path) {
    case "/":
      return "home";
    case "/app":
      return "app";
    case "/create-account":
    case "/signup":
      return "create-account";
    case "/signin":
    case "/login":
      return "signin";
    case "/faq":
      return "faq";
    case "/privacy":
      return "privacy";
    default:
      return "not-found";
  }
}

export const ROUTE_TITLES: Record<RouteId, string> = {
  home: "Financial Enforcer — Save More Money",
  app: "Workspace — Financial Enforcer",
  "create-account": "Create Account — Financial Enforcer",
  signin: "Sign In — Financial Enforcer",
  faq: "FAQ — Financial Enforcer",
  privacy: "Privacy Policy — Financial Enforcer",
  "not-found": "Page Not Found — Financial Enforcer",
};

export function navigate(to: string, options?: { replace?: boolean }): void {
  if (typeof window === "undefined") return;
  const target = to.startsWith("/") ? to : `/${to}`;
  const current = window.location.pathname + window.location.search + window.location.hash;
  if (current === target) {
    window.scrollTo({ top: 0, behavior: "auto" });
    return;
  }
  if (options?.replace) {
    window.history.replaceState(null, "", target);
  } else {
    window.history.pushState(null, "", target);
  }
  window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
  window.scrollTo({ top: 0, behavior: "auto" });
}

export function useRoute(): {
  pathname: string;
  route: RouteId;
  navigate: typeof navigate;
} {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname : "/"
  );

  useEffect(() => {
    const sync = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener("popstate", sync);
    window.addEventListener(ROUTE_CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener(ROUTE_CHANGE_EVENT, sync);
    };
  }, []);

  const route = resolveRoute(pathname);

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  return { pathname, route, navigate };
}
