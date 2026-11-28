"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { changeGoogleLanguage } from "@/components/GoogleTranslate/GoogleTranslate";

const BottomFooter: React.FC = () => {
  const year = new Date().getFullYear();

  const [selectedLang, setSelectedLang] = useState("বাংলা");
  const [isOpen, setIsOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const languages = [
    { code: "bn", name: "বাংলা" },
    { code: "en", name: "English" },
  ];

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

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const syncLanguage = (event: Event) => {
      const language = (event as CustomEvent<"bn" | "en">).detail;
      setSelectedLang(language === "en" ? "English" : "বাংলা");
    };
    window.addEventListener("google-language-change", syncLanguage);
    return () => window.removeEventListener("google-language-change", syncLanguage);
  }, []);

  const handleSelectLanguage = (langName: string) => {
    setSelectedLang(langName);
    setIsOpen(false);
    changeGoogleLanguage(langName === "English" ? "en" : "bn");
  };

  return (
    <div className="border-t border-white/10 bg-[var(--brand-secondary)] py-4 notranslate" translate="no">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 gap-4 text-center md:grid-cols-3 md:items-center">
          {/* Left */}
          <p className="text-[12px] text-white/80 md:text-left">
            Copyright © {year} Shop Flow. All Rights Reserved.
          </p>

          {/* Center */}
          <div className="flex justify-center mb-3 md:mb-0">
            <a
              href="https://www.facebook.com/profile.php?id=61591997711038"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12px] text-white/80 transition-colors"
            >
              Designed &amp; Developed by{" "}
              <span className="font-medium underline hover:text-primary">
                Soft Origin Ltd.
              </span>
            </a>
          </div>

          {/* Right */}
          <div className="flex justify-center md:justify-end mr-13">
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] text-white/80 transition-colors hover:text-primary"
              >
                {selectedLang}

                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className="absolute right-0 bottom-full z-50 mb-2 w-28 rounded-lg border border-white/10 bg-gray-900 py-1 shadow-xl">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => handleSelectLanguage(lang.name)}
                      className="flex cursor-pointer w-full items-center justify-between px-3 py-1 text-left text-[12px] text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <span>{lang.name}</span>

                      {selectedLang === lang.name && (
                        <Check className="h-3.5 w-3.5 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BottomFooter;
