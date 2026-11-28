import { AppError } from "../../utility/AppError";
import type { CreateSettingsPayload, SettingsItem, UpdateSettingsPayload } from "./settings.interface";

type SettingsRecord = Omit<SettingsItem, "insideDhakaDeliveryFee" | "outsideDhakaDeliveryFee" | "freeDeliveryMode"> & {
    insideDhakaDeliveryFee: unknown;
    outsideDhakaDeliveryFee: unknown;
    freeDeliveryMode: string;
};

const urlFields: Array<keyof Pick<
    CreateSettingsPayload,
    "logo" | "favicon" | "messengerLink" | "facebookUrl" | "instagramUrl" | "tiktokUrl" | "youtubeUrl"
>> = ["logo", "favicon", "messengerLink", "facebookUrl", "instagramUrl", "tiktokUrl", "youtubeUrl"];

const nullableString = (value: string | undefined) => value?.trim() || null;

const isValidUrlLike = (value: string) => {
    if (value.startsWith("/")) {
        return true;
    }

    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
};

const validateUrlFields = (payload: CreateSettingsPayload | UpdateSettingsPayload) => {
    for (const field of urlFields) {
        const value = payload[field]?.trim();
        if (value && !isValidUrlLike(value)) {
            throw new AppError(400, `${String(field)} must be a valid URL or path`);
        }
    }
};

const validateEmail = (email?: string) => {
    if (!email?.trim()) {
        return;
    }

    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!isValid) {
        throw new AppError(400, "Valid email is required");
    }
};

export const validateCreateSettingsPayload = (payload: CreateSettingsPayload) => {
    const siteName = payload.siteName?.trim();
    const whatsappNumber = payload.whatsappNumber?.trim();

    if (!siteName) {
        throw new AppError(400, "Site name is required");
    }

    if (!whatsappNumber) {
        throw new AppError(400, "WhatsApp number is required");
    }

    validateEmail(payload.email);
    validateDeliveryFees(payload);
    validateUrlFields(payload);
};

const validateDeliveryFees = (payload: CreateSettingsPayload | UpdateSettingsPayload) => {
    for (const key of ["insideDhakaDeliveryFee", "outsideDhakaDeliveryFee"] as const) {
        const value = payload[key];
        if (typeof value !== "undefined" && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
            throw new AppError(400, `${key} must be a non-negative number`);
        }
    }
    if (typeof payload.freeDeliveryActive !== "undefined" && typeof payload.freeDeliveryActive !== "boolean") {
        throw new AppError(400, "freeDeliveryActive must be a boolean");
    }
    if (typeof payload.freeDeliveryMode !== "undefined" && !["ALL", "SELECTED"].includes(payload.freeDeliveryMode)) {
        throw new AppError(400, "freeDeliveryMode must be ALL or SELECTED");
    }
};

export const validateUpdateSettingsPayload = (payload: UpdateSettingsPayload) => {
    if (typeof payload.siteName !== "undefined" && !payload.siteName?.trim()) {
        throw new AppError(400, "Site name cannot be empty");
    }

    if (typeof payload.whatsappNumber !== "undefined" && !payload.whatsappNumber?.trim()) {
        throw new AppError(400, "WhatsApp number cannot be empty");
    }

    validateEmail(payload.email);
    validateDeliveryFees(payload);
    validateUrlFields(payload);
};

export const mapSettings = (settings: SettingsRecord): SettingsItem => ({
    id: settings.id,
    siteName: settings.siteName,
    logo: settings.logo,
    favicon: settings.favicon,
    whatsappNumber: settings.whatsappNumber,
    messengerLink: settings.messengerLink,
    facebookUrl: settings.facebookUrl,
    instagramUrl: settings.instagramUrl,
    tiktokUrl: settings.tiktokUrl,
    youtubeUrl: settings.youtubeUrl,
    email: settings.email,
    phone: settings.phone,
    insideDhakaDeliveryFee: Number(settings.insideDhakaDeliveryFee),
    outsideDhakaDeliveryFee: Number(settings.outsideDhakaDeliveryFee),
    freeDeliveryActive: settings.freeDeliveryActive,
    freeDeliveryMode: settings.freeDeliveryMode as SettingsItem["freeDeliveryMode"],
    address: settings.address,
    googleMapEmbed: settings.googleMapEmbed,
    businessHours: settings.businessHours,
    topNavbarItems: settings.topNavbarItems,
    footerText: settings.footerText,
    gaId: settings.gaId,
    gscId: settings.gscId,
    fbPixelId: settings.fbPixelId,
    updatedAt: settings.updatedAt,
});

export const buildCreateSettingsData = (payload: CreateSettingsPayload) => ({
    siteName: payload.siteName.trim(),
    logo: nullableString(payload.logo),
    favicon: nullableString(payload.favicon),
    whatsappNumber: payload.whatsappNumber.trim(),
    messengerLink: nullableString(payload.messengerLink),
    facebookUrl: nullableString(payload.facebookUrl),
    instagramUrl: nullableString(payload.instagramUrl),
    tiktokUrl: nullableString(payload.tiktokUrl),
    youtubeUrl: nullableString(payload.youtubeUrl),
    email: nullableString(payload.email),
    phone: nullableString(payload.phone),
    insideDhakaDeliveryFee: payload.insideDhakaDeliveryFee ?? 70,
    outsideDhakaDeliveryFee: payload.outsideDhakaDeliveryFee ?? 130,
    freeDeliveryActive: payload.freeDeliveryActive ?? false,
    freeDeliveryMode: payload.freeDeliveryMode ?? "ALL",
    address: nullableString(payload.address),
    googleMapEmbed: nullableString(payload.googleMapEmbed),
    businessHours: nullableString(payload.businessHours),
    topNavbarItems: nullableString(payload.topNavbarItems),
    footerText: nullableString(payload.footerText),
    gaId: nullableString(payload.gaId),
    gscId: nullableString(payload.gscId),
    fbPixelId: nullableString(payload.fbPixelId),
});

export const buildUpdateSettingsData = (payload: UpdateSettingsPayload) => ({
    ...(typeof payload.siteName !== "undefined" ? { siteName: payload.siteName.trim() } : {}),
    ...(typeof payload.logo !== "undefined" ? { logo: nullableString(payload.logo) } : {}),
    ...(typeof payload.favicon !== "undefined" ? { favicon: nullableString(payload.favicon) } : {}),
    ...(typeof payload.whatsappNumber !== "undefined" ? { whatsappNumber: payload.whatsappNumber.trim() } : {}),
    ...(typeof payload.messengerLink !== "undefined" ? { messengerLink: nullableString(payload.messengerLink) } : {}),
    ...(typeof payload.facebookUrl !== "undefined" ? { facebookUrl: nullableString(payload.facebookUrl) } : {}),
    ...(typeof payload.instagramUrl !== "undefined" ? { instagramUrl: nullableString(payload.instagramUrl) } : {}),
    ...(typeof payload.tiktokUrl !== "undefined" ? { tiktokUrl: nullableString(payload.tiktokUrl) } : {}),
    ...(typeof payload.youtubeUrl !== "undefined" ? { youtubeUrl: nullableString(payload.youtubeUrl) } : {}),
    ...(typeof payload.email !== "undefined" ? { email: nullableString(payload.email) } : {}),
    ...(typeof payload.phone !== "undefined" ? { phone: nullableString(payload.phone) } : {}),
    ...(typeof payload.insideDhakaDeliveryFee !== "undefined" ? { insideDhakaDeliveryFee: Number(payload.insideDhakaDeliveryFee) } : {}),
    ...(typeof payload.outsideDhakaDeliveryFee !== "undefined" ? { outsideDhakaDeliveryFee: Number(payload.outsideDhakaDeliveryFee) } : {}),
    ...(typeof payload.freeDeliveryActive !== "undefined" ? { freeDeliveryActive: payload.freeDeliveryActive } : {}),
    ...(typeof payload.freeDeliveryMode !== "undefined" ? { freeDeliveryMode: payload.freeDeliveryMode } : {}),
    ...(typeof payload.address !== "undefined" ? { address: nullableString(payload.address) } : {}),
    ...(typeof payload.googleMapEmbed !== "undefined" ? { googleMapEmbed: nullableString(payload.googleMapEmbed) } : {}),
    ...(typeof payload.businessHours !== "undefined" ? { businessHours: nullableString(payload.businessHours) } : {}),
    ...(typeof payload.topNavbarItems !== "undefined" ? { topNavbarItems: nullableString(payload.topNavbarItems) } : {}),
    ...(typeof payload.footerText !== "undefined" ? { footerText: nullableString(payload.footerText) } : {}),
    ...(typeof payload.gaId !== "undefined" ? { gaId: nullableString(payload.gaId) } : {}),
    ...(typeof payload.gscId !== "undefined" ? { gscId: nullableString(payload.gscId) } : {}),
    ...(typeof payload.fbPixelId !== "undefined" ? { fbPixelId: nullableString(payload.fbPixelId) } : {}),
});
