"use client";

import Image from "next/image";

import { useSiteSettings } from "@/hooks/useSiteSettings";

const fallbackLogo = "/assets/logo/shopflow-logo.png";

type SiteLogoProps = {
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
};

export default function SiteLogo({
  width,
  height,
  className,
  priority = false,
}: SiteLogoProps) {
  const settings = useSiteSettings();

  return (
    <Image
      src={settings.logo || fallbackLogo}
      alt={`${settings.siteName || "Store"} logo`}
      width={width}
      height={height}
      className={className}
      priority={priority}
    />
  );
}
