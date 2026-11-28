import multer from "multer";
import config from "../config";
import { AppError } from "./AppError";

const defaultAllowedMimeTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/avif",
    "image/gif",
    "video/mp4",
    "application/pdf",
];

const getAllowedMimeTypes = () => (
    config.upload_allowed_mime_types
        ? config.upload_allowed_mime_types.split(",").map((type) => type.trim()).filter(Boolean)
        : defaultAllowedMimeTypes
);

const maxFileSize = Number(config.upload_max_file_size_mb || 5) * 1024 * 1024;

export const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: maxFileSize,
        files: 5,
    },
    fileFilter: (req, file, callback) => {
        const allowedMimeTypes = getAllowedMimeTypes();

        if (!allowedMimeTypes.includes(file.mimetype)) {
            callback(new AppError(400, "Unsupported file type"));
            return;
        }

        callback(null, true);
    },
});

export const singleMediaUpload = upload.single("file");

export const reviewImageUpload = upload.array("images", 5);
