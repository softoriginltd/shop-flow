"use client";

import { useEffect } from "react";

type TranslateLanguage = "bn" | "en";

const languagePreferenceKey = "pgs_language";

const getStoredLanguage = (): TranslateLanguage => {
  if (typeof window === "undefined") return "bn";

  return window.localStorage.getItem(languagePreferenceKey) === "en"
    ? "en"
    : "bn";
};

let requestedLanguage: TranslateLanguage = "bn";

interface GoogleTranslateElementOptions {
  pageLanguage: string;
  includedLanguages: string;
  autoDisplay: boolean;
}

interface GoogleTranslateElementConstructor {
  new (options: GoogleTranslateElementOptions, elementId: string): unknown;
}

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement: GoogleTranslateElementConstructor;
      };
    };
    googleTranslateElementInit?: () => void;
  }
}

const clearGoogleTranslateCookie = () => {
  const hostname = window.location.hostname;
  const rootDomain = hostname.split(".").slice(-2).join(".");

  document.cookie =
    "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
  document.cookie =
    `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${hostname};`;
  document.cookie =
    `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${rootDomain};`;
};

const applyGoogleLanguage = (language: "en") => {
  const googleSelect = document.querySelector<HTMLSelectElement>(
    ".goog-te-combo"
  );

  if (!googleSelect) return false;

  googleSelect.value = language;
  googleSelect.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
};

export const changeGoogleLanguage = (language: TranslateLanguage) => {
  requestedLanguage = language;
  window.localStorage.setItem(languagePreferenceKey, language);
  document.documentElement.lang = language;
  window.dispatchEvent(
    new CustomEvent("google-language-change", { detail: language })
  );

  if (language === "bn") {
    clearGoogleTranslateCookie();
    window.location.reload();
    return;
  }

  applyGoogleLanguage("en");
};

const GoogleTranslate = () => {
  useEffect(() => {
    requestedLanguage = getStoredLanguage();
    document.documentElement.lang = requestedLanguage;

    if (requestedLanguage === "bn") {
      clearGoogleTranslateCookie();
      window.dispatchEvent(
        new CustomEvent("google-language-change", { detail: "bn" })
      );
    }

    const initializeGoogleTranslate = () => {
      const container = document.getElementById("google_translate_element");

      if (
        window.google?.translate &&
        container &&
        container.childElementCount === 0
      ) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "bn",
            includedLanguages: "bn,en",
            autoDisplay: false,
          },
          "google_translate_element"
        );

        if (requestedLanguage === "en") {
          window.setTimeout(() => applyGoogleLanguage("en"), 100);
        }
      }
    };

    window.googleTranslateElementInit = initializeGoogleTranslate;

    if (window.google?.translate) {
      initializeGoogleTranslate();
      return;
    }

    let script = document.getElementById(
      "google-translate-script"
    ) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = "google-translate-script";
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      script.onerror = () =>
        console.error("Google Translate script failed to load");
      document.body.appendChild(script);
    }
  }, []);

  return (
    <div
      id="google_translate_element"
      className="pointer-events-none fixed -left-[9999px] top-0 opacity-0"
      aria-hidden="true"
    />
  );
};

export default GoogleTranslate;
