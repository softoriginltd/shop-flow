import type { Metadata } from "next";
import { siteUrl } from "@/lib/site-url";

export function createPageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  const url = `${siteUrl}${path}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "bn_BD",
      siteName: "Shop Flow",
      title,
      description,
      url,
      images: [{ url: `${siteUrl}/assets/logo/shopflow-logo.png`, alt: "Shop Flow" }],
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: [`${siteUrl}/assets/logo/shopflow-logo.png`],
    },
  };
}
