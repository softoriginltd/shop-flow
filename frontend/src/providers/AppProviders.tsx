"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

import QueryProvider from "@/providers/QueryProvider";
import VisitorTracker from "@/providers/VisitorTracker";
import SiteFavicon from "@/components/Share/SiteFavicon";

const Toaster = dynamic(
  () => import("sonner").then((mod) => mod.Toaster),
  { ssr: false },
);

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <VisitorTracker />
      <SiteFavicon />
      {children}
      <Toaster richColors expand duration={1000} />
    </QueryProvider>
  );
}
