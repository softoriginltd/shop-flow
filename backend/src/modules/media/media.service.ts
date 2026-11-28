import { prisma } from "../../lib/prisma";
import { AppError } from "../../utility/AppError";
import { deleteFromCloudinary, uploadBufferToCloudinary, type CloudinaryResourceType } from "../../utility/cloudinary";
import { buildPagination, buildPaginationMeta } from "../../utility/pagination";
import { responseMessages } from "../../utility/responseMessages";
import type { CreateMediaPayload, MediaListFilters, MediaType, UpdateMediaPayload } from "./media.interface";
import {
    buildCreateMediaData,
    buildMediaWhereClause,
    buildUpdateMediaData,
    ensureMediaUploaderExists,
    mapMedia,
    mediaInclude,
    validateMediaPayload,
} from "./media.validation";

const getMediaTypeFromMime = (mimeType: string): MediaType => {
    if (mimeType.startsWith("image/")) {
        return "IMAGE";
    }

    if (mimeType.startsWith("video/")) {
        return "VIDEO";
    }

    return "DOCUMENT";
};

const getCloudinaryResourceType = (mediaType?: MediaType | null): CloudinaryResourceType => {
    if (mediaType === "VIDEO") {
        return "video";
    }

    if (mediaType === "DOCUMENT") {
        return "raw";
    }

    return "image";
};

const createMedia = async (payload: CreateMediaPayload, userId?: string) => {
    try {
        validateMediaPayload(payload);

        const uploadedById = payload.uploadedById || userId || null;
        await ensureMediaUploaderExists(uploadedById);

        const media = await prisma.media.create({
            data: buildCreateMediaData(payload, uploadedById),
            include: mediaInclude,
        });

        return mapMedia(media);
    } catch (error) {
        throw error;
    }
};

const uploadMedia = async (file: Express.Multer.File | undefined, userId?: string) => {
    try {
        if (!file) {
            throw new AppError(400, "Media file is required");
        }

        const type = getMediaTypeFromMime(file.mimetype);
        const result = await uploadBufferToCloudinary({
            buffer: file.buffer,
            resourceType: getCloudinaryResourceType(type),
            fileName: file.originalname,
        });

        return await createMedia({
            url: result.secure_url,
            publicId: result.public_id,
            type,
            fileName: file.originalname,
            size: result.bytes || file.size,
        }, userId);
    } catch (error) {
        throw error;
    }
};

const getMediaList = async (filters: MediaListFilters = {}) => {
    try {
        const where = buildMediaWhereClause(filters);
        const { page, limit, skip } = buildPagination(filters);
        const [media, total] = await Promise.all([
            prisma.media.findMany({
                where,
                orderBy: [
                    { createdAt: "desc" },
                ],
                skip,
                take: limit,
                include: mediaInclude,
            }),
            prisma.media.count({ where }),
        ]);

        return {
            items: media.map((item) => mapMedia(item)),
            total,
            meta: buildPaginationMeta(total, page, limit),
        };
    } catch (error) {
        throw error;
    }
};

const getMediaById = async (id: string) => {
    try {
        const media = await prisma.media.findUnique({
            where: { id },
            include: mediaInclude,
        });

        if (!media) {
            throw new AppError(404, responseMessages.common.notFound);
        }

        return mapMedia(media);
    } catch (error) {
        throw error;
    }
};

const updateMedia = async (id: string, payload: UpdateMediaPayload) => {
    try {
        validateMediaPayload(payload, true);

        const existingMedia = await prisma.media.findUnique({
            where: { id },
            select: { id: true },
        });

        if (!existingMedia) {
            throw new AppError(404, responseMessages.common.notFound);
        }

        if (typeof payload.uploadedById !== "undefined") {
            await ensureMediaUploaderExists(payload.uploadedById);
        }

        const media = await prisma.media.update({
            where: { id },
            data: buildUpdateMediaData(payload),
            include: mediaInclude,
        });

        return mapMedia(media);
    } catch (error) {
        throw error;
    }
};

const deleteMedia = async (id: string) => {
    try {
        const existingMedia = await prisma.media.findUnique({
            where: { id },
            select: {
                id: true,
                url: true,
                publicId: true,
                type: true,
            },
        });

        if (!existingMedia) {
            throw new AppError(404, responseMessages.common.notFound);
        }

        if (existingMedia.publicId) {
            await deleteFromCloudinary(existingMedia.publicId, getCloudinaryResourceType(existingMedia.type));
        }

        const deletedMedia = await prisma.media.delete({
            where: { id },
        });

        return {
            id: deletedMedia.id,
            url: deletedMedia.url,
            publicId: deletedMedia.publicId,
        };
    } catch (error) {
        throw error;
    }
};

export const MediaService = {
    createMedia,
    uploadMedia,
    getMediaList,
    getMediaById,
    updateMedia,
    deleteMedia,
};
