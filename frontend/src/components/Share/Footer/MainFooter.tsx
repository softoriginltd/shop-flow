"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail } from "lucide-react";
import { GrInstagram } from "react-icons/gr";
import { FaFacebook, FaTiktok, FaXTwitter } from "react-icons/fa6";
import BottomFooter from "./BottomFooter";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import Image from "next/image";

interface FooterLink {
  label: string;
  href: string;
}

const informationLinks: FooterLink[] = [
  { label: "আমাদের সম্পর্কে", href: "/about-us" },
  { label: "যোগাযোগ করুন", href: "/contact" },
];

const shopByLinks: FooterLink[] = [
  { label: "জন্মদিনের গিফট", href: "/category/birthday" },
  { label: "কাপল গিফট", href: "/category/couple" },
  { label: "কাস্টমাইজড আইটেম", href: "/category/customized" },
  { label: "হোম ডেকোর", href: "/category/home-decor" },
];

const supportLinks: FooterLink[] = [
  { label: "কীভাবে অর্ডার করবেন", href: "/how-to-order" },
  { label: "সচরাচর জিজ্ঞাসা", href: "/faq" },
];

const policyLinks: FooterLink[] = [
  { label: "হ্যাপি রিটার্ন", href: "/policy/happy-return" },
  { label: "শর্তাবলী ও সেবাসমূহ", href: "/terms-and-conditions" },
  { label: "প্রাইভেসি পলিসি", href: "/privacy-policy" },
];

const FooterColumn: React.FC<{ title: string; links: FooterLink[] }> = ({
  title,
  links,
}) => (
  <div>
    <h3 className="text-base font-bold text-white mb-4">{title}</h3>
    <ul className="flex flex-col gap-2.5">
      {links.map((link) => (
        <li key={link.label}>
          <Link
            href={link.href}
            className="text-sm text-white/60 hover:text-accent transition-colors"
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

const MainFooter: React.FC = () => {
  const settings = useSiteSettings();
  return (
    <footer className="bg-secondary">
      <div className="container mx-auto px-4 sm:px-6 py-4 md:py-7">
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-10">
          {/* Brand Info */}
          <div className="lg:col-span-2 sm:col-span-3">
            <Link href="/" className="inline-flex items-center gap-2 mb-4">
              {settings.logo && (
                <Image
                  className="h-auto w-10  brightness-0 invert"
                  width={40}
                  height={40}
                  src={settings.logo}
                  onError={(event) => {
                    event.currentTarget.src = "/assets/logo/shopflow-logo.png";
                  }}
                  alt={settings.siteName || "Store logo"}
                />
              )}
              {settings.siteName && (
                <span className="text-lg font-bold tracking-tight text-white">
                  {settings.siteName}
                </span>
              )}
            </Link>

            {settings.footerText && (
              <p className="text-sm text-white/60 leading-relaxed mb-5 max-w-sm">
                {settings.footerText}
              </p>
            )}

            {(settings.address || settings.phone || settings.email) && (
              <ul className="flex flex-col gap-2.5 mb-5">
                {settings.address && (
                  <li className="flex items-center gap-2.5 text-sm text-white/70">
                    <MapPin className="w-4 h-4 text-accent shrink-0" />
                    <span>{settings.address}</span>
                  </li>
                )}
                {settings.phone && (
                  <li className="flex items-center gap-2.5 text-sm text-white/70">
                    <Phone className="w-4 h-4 text-accent shrink-0" />
                    <a
                      href={`tel:${settings.phone}`}
                      className="hover:text-accent transition-colors"
                    >
                      {settings.phone}
                    </a>
                  </li>
                )}
                {settings.email && (
                  <li className="flex items-center gap-2.5 text-sm text-white/70">
                    <Mail className="w-4 h-4 text-accent shrink-0" />
                    <a
                      href={`mailto:${settings.email}`}
                      className="hover:text-accent transition-colors"
                    >
                      {settings.email}
                    </a>
                  </li>
                )}
              </ul>
            )}

            {(settings.instagramUrl ||
              settings.facebookUrl ||
              settings.tiktokUrl) && (
              <div className="flex items-center gap-3">
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    aria-label="Instagram"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    <GrInstagram className="w-3.5 h-3.5" />
                  </a>
                )}
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    aria-label="Facebook"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    <FaFacebook className="w-3.5 h-3.5" />
                  </a>
                )}
                {settings.tiktokUrl && (
                  <a
                    href={settings.tiktokUrl}
                    aria-label="TikTok"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    <FaTiktok className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>

          <FooterColumn title="Consumer Policy" links={policyLinks} />
          {/* <FooterColumn title="Shop By" links={shopByLinks} /> */}
          <FooterColumn title="Support" links={supportLinks} />
          <FooterColumn title="Information" links={informationLinks} />
        </div>
      </div>

      <BottomFooter />
    </footer>
  );
};

export default MainFooter;
