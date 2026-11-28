"use client";

import React from "react";
import { Phone, MessageCircle, Mail, MapPin, Clock } from "lucide-react";
import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa6";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const getMapEmbedUrl = (value: string) => {
  const source = value.trim();
  if (!source) return "";

  const iframeSource = source.match(/<iframe[^>]+src=["']([^"']+)["']/i)?.[1];
  const candidate = iframeSource || source;

  try {
    const url = new URL(candidate);
    const isGoogleMap =
      ["www.google.com", "maps.google.com"].includes(url.hostname) &&
      url.pathname.startsWith("/maps/embed");

    return isGoogleMap ? url.toString() : "";
  } catch {
    return "";
  }
};

const Contact = () => {
  const settings = useSiteSettings();
  const mapEmbedUrl = getMapEmbedUrl(settings.googleMapEmbed);
  const hotline = settings.phone || settings.whatsappNumber;

  return (
    <section className="py-2 md:py-5">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* ================= 2. CONTACT INFO & MAP ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start ">
          {/* Contact Cards (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h3 className="text-2xl font-extrabold text-[var(--brand-secondary)] mb-2">
                যোগাযোগের তথ্য
              </h3>
              <p className="text-sm text-gray-600">
                যেকোনো প্রশ্ন বা অর্ডারের সহায়তায় সরাসরি আমাদের সাথে যোগাযোগ
                করুন।
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {settings.whatsappNumber && (
                <a
                  href={`https://wa.me/${settings.whatsappNumber.replace(/^0/, "880")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-4 rounded-xl bg-green-50/50 border border-green-200/60 flex items-center gap-4 hover:shadow-md transition-all"
                >
                  <div className="p-3 bg-green-500 text-white rounded-lg">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      WhatsApp
                    </p>
                    <p className="text-sm font-bold text-gray-800">
                      {settings.whatsappNumber}
                    </p>
                  </div>
                </a>
              )}

              {settings.messengerLink && (
                <a
                  href={settings.messengerLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-4 rounded-xl border border-blue-200/60 bg-blue-50/50 p-4 transition-all hover:shadow-md"
                >
                  <div className="rounded-lg bg-blue-600 p-3 text-white">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      Messenger
                    </p>
                    <p className="text-sm font-bold text-gray-800">
                      Messenger Order
                    </p>
                  </div>
                </a>
              )}

              {hotline && (
                <a
                  href={`tel:${hotline.replace(/[^\d+]/g, "")}`}
                  className="flex items-center gap-4 rounded-xl border border-purple-200/60 bg-purple-50/50 p-4 transition-all hover:shadow-md"
                >
                  <div className="p-3 bg-[var(--brand-primary)] text-white rounded-lg">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      Hotline Number
                    </p>
                    <p className="text-sm font-bold text-gray-800">{hotline}</p>
                  </div>
                </a>
              )}

              {settings.email && (
                <a
                  href={`mailto:${settings.email}`}
                  className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/60 flex items-center gap-4 hover:shadow-md transition-all"
                >
                  <div className="p-3 bg-blue-500 text-white rounded-lg">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-semibold text-gray-500">
                      Email Address
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-gray-800 truncate">
                      {settings.email}
                    </p>
                  </div>
                </a>
              )}

              {settings.businessHours && (
                <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/60 flex items-center gap-4">
                  <div className="p-3 bg-amber-500 text-white rounded-lg">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500">
                      Contact Hours
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-gray-800">
                      {settings.businessHours}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {settings.address && (
              <div className="p-5 rounded-2xl bg-white border border-gray-100 shadow-sm flex items-start gap-4">
                <div className="p-3 bg-[var(--brand-secondary)] text-white rounded-xl shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[var(--brand-secondary)]">
                    Office / Shop Address
                  </h4>
                  <p className="text-sm text-gray-600 mt-1">
                    {settings.address}
                  </p>
                </div>
              </div>
            )}

            {(settings.facebookUrl ||
              settings.instagramUrl ||
              settings.tiktokUrl) && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                  সোশ্যাল মিডিয়ায় আমরা
                </h4>
                <div className="flex gap-3">
                  {settings.facebookUrl && (
                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 rounded-xl bg-white border border-gray-200 text-[#1877F2] hover:bg-[#1877F2] hover:text-white transition-all shadow-sm flex items-center justify-center"
                    >
                      <FaFacebookF className="w-5 h-5" />
                    </a>
                  )}
                  {settings.instagramUrl && (
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 rounded-xl bg-white border border-gray-200 text-[#E4405F] hover:bg-[#E4405F] hover:text-white transition-all shadow-sm flex items-center justify-center"
                    >
                      <FaInstagram className="w-5 h-5" />
                    </a>
                  )}
                  {settings.tiktokUrl && (
                    <a
                      href={settings.tiktokUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 rounded-xl bg-white border border-gray-200 text-[var(--brand-secondary)] hover:bg-[var(--brand-secondary)] hover:text-white transition-all shadow-sm flex items-center justify-center"
                    >
                      <FaTiktok className="w-5 h-5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Map Embed */}
          {mapEmbedUrl ? (
            <div className="lg:col-span-5 h-full min-h-[350px] bg-gray-100 rounded-2xl overflow-hidden border border-gray-200 relative">
              <iframe
                title="Google Map Location"
                src={mapEmbedUrl}
                className="w-full h-full min-h-[380px] border-0"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              ></iframe>
            </div>
          ) : (
            <div className="lg:col-span-5 flex min-h-[350px] items-center justify-center rounded-2xl border border-dashed border-primary/25 bg-primary/[.04] p-8 text-center">
              <div className="max-w-sm">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MapPin className="size-7" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--brand-secondary)]">
                  আমাদের লোকেশন
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  ম্যাপটি এই মুহূর্তে দেখানো যাচ্ছে না। নিচের ঠিকানায় আমাদের
                  সাথে দেখা করতে পারেন।
                </p>
                {settings.address && (
                  <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm">
                    {settings.address}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Contact;
