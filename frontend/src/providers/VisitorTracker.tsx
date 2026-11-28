"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { io } from "socket.io-client";

const visitorStorageKey = "pgs_visitor_id";

const getSocketUrl = () => {
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL;
  return serverUrl?.replace(/\/api\/v1\/?$/, "") || undefined;
};

const getVisitorId = () => {
  const existing = window.localStorage.getItem(visitorStorageKey);
  if (existing) return existing;

  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  window.localStorage.setItem(visitorStorageKey, id);
  return id;
};

export default function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/dashboard")) return;

    const socket = io(getSocketUrl(), {
      transports: ["websocket", "polling"],
      withCredentials: true,
    });

    socket.emit("visitor:track", {
      visitorId: getVisitorId(),
      path: `${pathname}${window.location.search}`,
      referrer: document.referrer || null,
      userAgent: navigator.userAgent,
    });

    return () => {
      socket.disconnect();
    };
  }, [pathname]);

  return null;
}
