import dotenv from "dotenv";
import { existsSync } from "node:fs";
import path from "path";

const cwd = process.cwd();
const envPaths = [
    path.resolve(cwd, "../.env"),
    path.resolve(cwd, ".env"),
    path.resolve(cwd, "backend/.env"),
];

for (const envPath of envPaths) {
    if (existsSync(envPath)) {
        dotenv.config({ path: envPath, override: true });
    }
}

export default {
    node_env: process.env.NODE_ENV || "development",
    port: process.env.PORT || 5000,
    domain: process.env.DOMAIN,
    database_url: process.env.DATABASE_URL,
    app_url: process.env.APP_URL,
    email_app_url: process.env.EMAIL_APP_URL,
    email_asset_base_url: process.env.EMAIL_ASSET_BASE_URL,
    bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS,
    jwt_access_secrete: process.env.JWT_ACCESS_SECRETE,
    jwt_refresh_secrete: process.env.JWT_REFRESH_SECRETE,
    jwt_access_expires_in: process.env.JWT_ACCESS_EXPIRES_IN,
    jwt_refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN,
    reset_token_expires_in_minutes: process.env.RESET_TOKEN_EXPIRES_IN_MINUTES,
    google_client_id: process.env.GOOGLE_CLIENT_ID,

    database_host: process.env.DATABASE_HOST,
    database_user: process.env.DATABASE_USER,
    database_password: process.env.DATABASE_PASSWORD,
    database_name: process.env.DATABASE_NAME,

    smtp_host: process.env.SMTP_HOST,
    smtp_port: process.env.SMTP_PORT,
    smtp_user: process.env.SMTP_USER,
    smtp_password: process.env.SMTP_PASSWORD,
    smtp_secure: process.env.SMTP_SECURE,
    email_from: process.env.EMAIL_FROM,
    admin_email: process.env.ADMIN_EMAIL,

    cloudinary_cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    cloudinary_api_key: process.env.CLOUDINARY_API_KEY,
    cloudinary_api_secret: process.env.CLOUDINARY_API_SECRET,
    cloudinary_folder: process.env.CLOUDINARY_FOLDER || "perfect-gifts-station",
    upload_max_file_size_mb: process.env.UPLOAD_MAX_FILE_SIZE_MB || "10",
    upload_allowed_mime_types: process.env.UPLOAD_ALLOWED_MIME_TYPES,
}
