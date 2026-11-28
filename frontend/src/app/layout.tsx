import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import { notoSerifBengali, poppins } from "./fonts";
import AppProviders from "@/providers/AppProviders";
import ScrollToTopButton from "@/components/Share/ScrollToTopButton";
import { siteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Shop Flow | অনলাইন শপিং বাংলাদেশ",
    template: "%s | Shop Flow",
  },
  description:
    "Shop Flow থেকে গ্যাজেট, ইলেকট্রনিক্স, ফ্যাশন ও প্রয়োজনীয় পণ্য অনলাইনে অর্ডার করুন। সারা বাংলাদেশে হোম ডেলিভারি এবং ক্যাশ অন ডেলিভারি সুবিধা।",
  applicationName: "Shop Flow",
  icons: {
    icon: "/assets/logo/shopflow-fav.png",
    shortcut: "/assets/logo/shopflow-fav.png",
    apple: "/assets/logo/shopflow-fav.png",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="bn">
      <body
        className={`flex min-h-screen flex-col overflow-x-clip bg-background font-sans text-foreground ${poppins.variable} ${notoSerifBengali.variable} antialiased`}
        suppressHydrationWarning
      >
        <AppProviders>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Organization",
                name: "Shop Flow",
                url: siteUrl,
                logo: `${siteUrl}/assets/logo/shopflow-logo.png`,
                contactPoint: {
                  "@type": "ContactPoint",
                  contactType: "customer service",
                  email: "shopflowonlinebd@gmail.com",
                  availableLanguage: ["Bengali", "English"],
                },
                sameAs: ["https://www.facebook.com/shopflow2"],
                areaServed: { "@type": "Country", name: "Bangladesh" },
              }).replace(/</g, "\\u003c"),
            }}
          />
          <main className="flex-1 overflow-x-clip">{children}</main>
          <ScrollToTopButton />
        </AppProviders>
      </body>
    </html>
  );
}
