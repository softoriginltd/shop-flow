"use client";

import { FaFacebookMessenger, FaWhatsapp } from "react-icons/fa6";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const normalizeWhatsappNumber = (value: string) =>
  value
    .replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)))
    .replace(/\D/g, "")
    .replace(/^0/, "880");

const FloatingContactButtons = () => {
  const settings = useSiteSettings();
  const whatsappNumber = normalizeWhatsappNumber(
    settings.whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "",
  );
  const whatsappHref = whatsappNumber ? `https://wa.me/${whatsappNumber}` : "";
  const messengerHref =
    settings.messengerLink || process.env.NEXT_PUBLIC_MESSENGER_LINK || "";

  if (!whatsappHref && !messengerHref) return null;

  return (
    <div className="fixed bottom-20 right-4 z-40 flex flex-col gap-3 sm:bottom-24 sm:right-5 md:bottom-24 md:right-6">
      {messengerHref && (
        <a
          href={messengerHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Message us on Messenger"
          title="Messenger"
          className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-[#0084ff] text-white shadow-lg ring-2 ring-white transition hover:scale-105 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#0084ff]/30"
        >
          {/* Animated background ripple (Messenger Blue) */}
          <span className="absolute inset-0 -z-10 h-full w-full animate-[ping_1.5s_ease-in-out_infinite] rounded-full bg-[#0084ff]/40 duration-5000" />
          <FaFacebookMessenger className="h-6 w-6" />
        </a>
      )}

      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          title="WhatsApp"
          className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg ring-2 ring-white transition hover:scale-105 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#25d366]/30"
        >
          {/* Animated background ripple (WhatsApp Green) */}
          <span className="absolute inset-0 -z-10 h-full w-full animate-[ping_1.5s_ease-in-out_infinite] rounded-full bg-[#25d366]/40 duration-5000" />
          <FaWhatsapp className="h-7 w-7" />
        </a>
      )}
    </div>
  );
};

export default FloatingContactButtons;
