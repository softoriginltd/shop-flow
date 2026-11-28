import {
    v2 as cloudinary,
    type UploadApiErrorResponse,
    type UploadApiResponse,
} from "cloudinary";
import config from "../config";
import { AppError } from "./AppError";

export type CloudinaryResourceType = "image" | "video" | "raw";

type UploadBufferOptions = {
    buffer: Buffer;
    folder?: string;
    resourceType?: CloudinaryResourceType;
    fileName?: string;
};

const getCloudinaryErrorMessage = (error: unknown, fallback: string) => {
    if (error instanceof Error && error.message) {
        return error.message;
    }

    if (typeof error === "object" && error !== null && "message" in error) {
        const message = (error as UploadApiErrorResponse).message;
        if (typeof message === "string" && message.trim()) {
            return message;
        }
    }

    if (typeof error === "object" && error !== null && "http_code" in error) {
        const statusCode = (error as UploadApiErrorResponse).http_code;
        if (typeof statusCode === "number") {
            return `${fallback} (Cloudinary HTTP ${statusCode})`;
        }
    }

    return fallback;
};

const requiredCloudinaryEnv = [
    ["CLOUDINARY_CLOUD_NAME", config.cloudinary_cloud_name],
    ["CLOUDINARY_API_KEY", config.cloudinary_api_key],
    ["CLOUDINARY_API_SECRET", config.cloudinary_api_secret],
] as const;

const ensureCloudinaryConfigured = () => {
    const missingKey = requiredCloudinaryEnv.find(([, value]) => !value)?.[0];

    if (missingKey) {
        throw new AppError(500, `${missingKey} is not configured`);
    }
};

cloudinary.config({
    cloud_name: config.cloudinary_cloud_name || "",
    api_key: config.cloudinary_api_key || "",
    api_secret: config.cloudinary_api_secret || "",
    secure: true,
});

export const uploadBufferToCloudinary = async ({
    buffer,
    folder = config.cloudinary_folder,
    resourceType = "image",
    fileName,
}: UploadBufferOptions): Promise<UploadApiResponse> => {
    try {
        ensureCloudinaryConfigured();

        return await new Promise<UploadApiResponse>((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder,
                    resource_type: resourceType,
                    use_filename: true,
                    unique_filename: true,
                    overwrite: false,
                    ...(fileName ? { filename_override: fileName } : {}),
                    ...(resourceType === "image" ? { quality_analysis: true } : {}),
                },
                (error, result) => {
                    if (error || !result) {
                        reject(error || new Error("Cloudinary upload failed"));
                        return;
                    }

                    resolve(result);
                },
            );

            stream.end(buffer);
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(
            500,
            `Cloudinary upload failed: ${getCloudinaryErrorMessage(error, "Unknown provider error")}`,
        );
    }
};

export const deleteFromCloudinary = async (publicId: string, resourceType: CloudinaryResourceType = "image") => {
    try {
        ensureCloudinaryConfigured();

        return await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
            invalidate: true,
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(
            500,
            `Cloudinary delete failed: ${getCloudinaryErrorMessage(error, "Unknown provider error")}`,
        );
    }
};

export default cloudinary;
