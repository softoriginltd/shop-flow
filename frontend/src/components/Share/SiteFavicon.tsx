"use client";

import { useEffect } from "react";

import { useSiteSettings } from "@/hooks/useSiteSettings";

const fallbackFavicon = "/assets/logo/shopflow-fav.png";

export default function SiteFavicon() {
  const { favicon, siteName } = useSiteSettings();

  useEffect(() => {
    const href = favicon || fallbackFavicon;
    const title = siteName || "Shop Flow";

    const applySettingsToHead = () => {
      if (document.title !== title) document.title = title;

      const icons = document.querySelectorAll<HTMLLinkElement>(
        'link[rel~="icon"]',
      );
      if (icons.length === 0) {
        const icon = document.createElement("link");
        icon.rel = "icon";
        icon.href = href;
        document.head.appendChild(icon);
        return;
      }

      icons.forEach((icon) => {
        if (icon.getAttribute("href") !== href) icon.href = href;
      });
    };

    applySettingsToHead();
    const observer = new MutationObserver(applySettingsToHead);
    observer.observe(document.head, {
      attributes: true,
      attributeFilter: ["href", "rel"],
      childList: true,
      characterData: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, [favicon, siteName]);

  return null;
}
