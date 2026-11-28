"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, ChevronDown, Info, Phone } from "lucide-react";
import Link from "next/link";
import { changeGoogleLanguage } from "@/components/GoogleTranslate/GoogleTranslate";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const defaultInfoItems: string[] = [
  "ফ্রি ডেলিভারি",
  "পণ্য হাতে পেয়ে টাকা পরিশোধের সুবিধা",
  "৫০০০+ সন্তুষ্ট গ্রাহক",
  "অর্ডার করুন ০১৭৩৪৫৮৪৯৯০",
  "প্রিমিয়াম কোয়ালিটি প্রোডাক্ট",
];

const TopNavbar: React.FC = () => {
  const settings = useSiteSettings();
  const [selectedLang, setSelectedLang] = useState<string>("বাংলা");
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const languages = [
    { code: "bn", name: "বাংলা" },
    { code: "en", name: "English" },
  ];

  const handleSelectLanguage = (langName: string) => {
    setSelectedLang(langName);
    setIsOpen(false);
    changeGoogleLanguage(langName === "English" ? "en" : "bn");
  };

  const infoItems = settings.topNavbarItems
    ?.split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
  const visibleInfoItems = infoItems?.length ? infoItems : defaultInfoItems;

  useEffect(() => {
    const syncLanguage = (event: Event) => {
      const language = (event as CustomEvent<"bn" | "en">).detail;
      setSelectedLang(language === "en" ? "English" : "বাংলা");
    };
    window.addEventListener("google-language-change", syncLanguage);
    return () =>
      window.removeEventListener("google-language-change", syncLanguage);
  }, []);

  // বাইরে ক্লিক করলে ড্রপডাউন বন্ধ হওয়ার লজিক
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="bg-[var(--brand-secondary)] hidden md:block text-secondary-foreground relative z-50">
      <div className="flex container mx-auto items-center justify-between px-4 sm:px-6 py-2 gap-3 text-xs sm:text-sm">
        {/* Phone number */}
        {settings.phone && (
          <a
            href={`tel:${settings.phone}`}
            className="flex items-center gap-1.5 font-medium shrink-0 hover:text-accent transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{settings.phone}</span>
          </a>
        )}

        {/* Scrolling info items (desktop only) */}
        <div className="hidden lg:flex flex-1 overflow-hidden group relative">
          <motion.div
            className="flex items-center whitespace-nowrap group-hover:[animation-play-state:paused]"
            animate={{ x: ["0%", "-50%"] }}
            transition={{
              duration: 25,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            {[...visibleInfoItems, ...visibleInfoItems].map((item, idx) => (
              <div key={idx} className="flex items-center shrink-0">
                <span className="px-4 text-secondary-foreground/90">
                  {item}
                </span>

                <span className="mx-2 text-accent/60">•</span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right side items */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Free delivery badge */}
          <Link
            href="/about-us"
            className="flex items-center gap-1.5 font-medium hover:text-primary transition-colors"
          >
            <Info className="w-3.5 h-3.5 text-accent" />
            <span>আমাদের সম্পর্কে</span>
          </Link>

          {/* Separator line */}
          <span className="text-white/20">|</span>

          {/* Dropdown Container */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="flex cursor-pointer items-center gap-1 px-2 py-1 hover:text-accent transition-colors rounded-md focus:outline-none"
            >
              <span>{selectedLang}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Dropdown Menu List (Positoned below the button) */}
            {isOpen && (
              <div className="absolute right-0 top-full mt-2 w-28 bg-gray-900 border border-white/10 rounded-lg shadow-xl py-1 z-50">
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSelectLanguage(lang.name)}
                    className="w-full cursor-pointer text-left px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white transition-colors flex items-center justify-between"
                  >
                    <span>{lang.name}</span>
                    {selectedLang === lang.name && (
                      <Check className="w-3.5 h-3.5 text-accent" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopNavbar;
