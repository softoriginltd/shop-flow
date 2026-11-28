"use client";

import React from "react";

import DesktopNavbar from "./DesktopNavbar";
import MobileNavbar from "./MobileNavbar";

/**
 * MainNavbar — composition only.
 *
 * File structure:
 *   TopNavbar.tsx      → optional top information strip (currently hidden)
 *   DesktopNavbar.tsx  → large devices (lg+) — layout like 1st reference image
 *   MobileNavbar.tsx   → mobile devices (< lg) — layout like 2nd reference image
 *
 * You can edit Desktop / Mobile independently without touching the other.
 */
const MainNavbar: React.FC = () => {
  return (
    <div className="sticky top-0 z-[100]">
      {/* Desktop navbar (lg and up) */}
      <DesktopNavbar />

      {/* Mobile navbar (below lg) */}
      <MobileNavbar />
    </div>
  );
};

export default MainNavbar;
