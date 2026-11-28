"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

import TopNavbar from "./TopNavbar";
import DesktopNavbar from "./DesktopNavbar";
import MobileNavbar from "./MobileNavbar";

/**
 * MainNavbar — composition only.
 *
 * File structure:
 *   TopNavbar.tsx      → always visible (hidden on mobile via its own CSS)
 *   DesktopNavbar.tsx  → large devices (lg+) — layout like 1st reference image
 *   MobileNavbar.tsx   → mobile devices (< lg) — layout like 2nd reference image
 *
 * You can edit Desktop / Mobile independently without touching the other.
 */
const MainNavbar: React.FC = () => {
  const lastScrollY = useRef(0);
  const topBarVisibilityRef = useRef(true);
  const [isTopBarVisible, setIsTopBarVisible] = useState(true);

  // Hide TopNavbar on scroll down (desktop only feel)
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const previousScrollY = lastScrollY.current;
      const scrollDelta = currentScrollY - previousScrollY;

      if (currentScrollY <= 10) {
        if (!topBarVisibilityRef.current) {
          topBarVisibilityRef.current = true;
          setIsTopBarVisible(true);
        }
        lastScrollY.current = currentScrollY;
        return;
      }

      if (Math.abs(scrollDelta) < 15) return;

      let nextVisibility = topBarVisibilityRef.current;
      if (scrollDelta > 0) {
        nextVisibility = false;
      } else {
        nextVisibility = true;
      }

      if (nextVisibility !== topBarVisibilityRef.current) {
        topBarVisibilityRef.current = nextVisibility;
        setIsTopBarVisible(nextVisibility);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div
      className={cn(
        "sticky top-0 z-[100] transition-transform duration-300 ease-in-out",
        !isTopBarVisible && "md:-translate-y-[45px]",
      )}
    >
      {/* 1. Top bar — same as before (hidden on mobile by its own class) */}
      <TopNavbar />

      {/* 2. Desktop navbar (lg and up) */}
      <DesktopNavbar />

      {/* 3. Mobile navbar (below lg) */}
      <MobileNavbar />
    </div>
  );
};

export default MainNavbar;
