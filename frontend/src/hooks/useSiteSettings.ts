"use client";

import { useEffect, useState } from "react";
import Axios from "@/hooks/useAxios";

export type SiteSettings = {
  siteName: string;
  logo: string;
  favicon: string;
  whatsappNumber: string;
  email: string;
  phone: string;
  insideDhakaDeliveryFee: number;
  outsideDhakaDeliveryFee: number;
  freeDeliveryActive: boolean;
  freeDeliveryMode: "ALL" | "SELECTED";
  address: string;
  businessHours: string;
  topNavbarItems: string;
  footerText: string;
  messengerLink: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  googleMapEmbed: string;
  gaId: string;
  gscId: string;
  fbPixelId: string;
};

export const defaultSiteSettings: SiteSettings = {
  siteName: "",
  logo: "",
  favicon: "",
  whatsappNumber: "",
  email: "",
  phone: "",
  insideDhakaDeliveryFee: 70,
  outsideDhakaDeliveryFee: 130,
  freeDeliveryActive: false,
  freeDeliveryMode: "ALL",
  address: "",
  businessHours: "",
  topNavbarItems: "",
  footerText: "",
  messengerLink: "",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  youtubeUrl: "",
  googleMapEmbed: "",
  gaId: "",
  gscId: "",
  fbPixelId: "",
};

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);

  useEffect(() => {
    let mounted = true;
    const applySettings = (data: Partial<SiteSettings>) => {
      if (!mounted || !data) return;
      setSettings(
        (current) =>
          ({
            ...current,
            ...Object.fromEntries(
              Object.keys(defaultSiteSettings).map((key) => [
                key,
                data[key as keyof SiteSettings] ?? current[key as keyof SiteSettings],
              ]),
            ),
          }) as SiteSettings,
      );
    };

    void Axios.get("/settings")
      .then((response) => {
        const data = response.data?.data;
        applySettings(data);
      })
      .catch(() => undefined);

    const handleSettingsUpdate = (event: Event) => {
      applySettings((event as CustomEvent<Partial<SiteSettings>>).detail);
    };
    window.addEventListener("site-settings-updated", handleSettingsUpdate);

    return () => {
      mounted = false;
      window.removeEventListener("site-settings-updated", handleSettingsUpdate);
    };
  }, []);

  return settings;
}
