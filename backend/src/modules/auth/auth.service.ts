import bcrypt from "bcrypt";
import crypto from "node:crypto";
import jwt, { type JwtPayload, type Secret, type SignOptions } from "jsonwebtoken";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import { DashboardRealtimeService } from "../../realtime/dashboard";
import { AppError } from "../../utility/AppError";
import { SUPER_ADMIN_EMAIL } from "../rbac/rbac.constants";
import { sendEmailSafely } from "../../utility/sendEmail";
import type {
    AuthResponse,
    AuthTokens,
    AuthUser,
    ChangePasswordPayload,
    ForgotPasswordPayload,
    GoogleLoginPayload,
    LoginPayload,
    RegisterPayload,
    ResetPasswordPayload,
} from "./auth.interface";

type TokenPayload = JwtPayload & {
    userId: string;
    email: string;
};

const requireEnv = (value: string | undefined, name: string): string => {
    if (!value) {
        throw new Error(`${name} is not configured`);
    }

    return value;
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const validateEmail = (email: string) => {
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!isValid) {
        throw new Error("Valid email is required");
    }
};

const validatePassword = (password: string, fieldName = "Password") => {
    if (!password || password.length < 8) {
        throw new Error(`${fieldName} must be at least 8 characters`);
    }
};

const mapUser = (user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
    type: string;
    status: string;
    lastLogin: Date | null;
    createdAt: Date;
    updatedAt: Date;
    roles?: { role: { id: string; name: string; permissions: { permission: { id: string; name: string; module: string } }[] } }[];
}): AuthUser => ({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    type: user.type,
    status: user.status,
    lastLogin: user.lastLogin,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    roles: user.roles?.map(({ role }) => ({ id: role.id, name: role.name, permissions: role.permissions.map(({ permission }) => permission) })) || (normalizeEmail(user.email) === SUPER_ADMIN_EMAIL ? [{ id: "super-admin", name: "SUPER_ADMIN", permissions: [] }] : []),
    permissions: normalizeEmail(user.email) === SUPER_ADMIN_EMAIL ? ["*"] : Array.from(new Set(user.roles?.flatMap(({ role }) => role.permissions.flatMap(({ permission }) => [permission.name, `${permission.module}.${permission.name}`])) || [])),
});

const ensureSuperAdminRole = async (userId: string) => {
    const role = await prisma.role.upsert({
        where: { name: "SUPER_ADMIN" },
        create: { name: "SUPER_ADMIN" },
        update: {},
        select: { id: true },
    });
    const permissions = await prisma.permission.findMany({
        where: { module: { not: "system-internal" } },
        select: { id: true },
    });
    if (permissions.length) {
        await prisma.rolePermission.createMany({
            data: permissions.map(({ id: permissionId }) => ({ roleId: role.id, permissionId })),
            skipDuplicates: true,
        });
    }
    await prisma.userRole.upsert({
        where: { userId_roleId: { userId, roleId: role.id } },
        create: { userId, roleId: role.id },
        update: {},
    });
    await prisma.user.update({ where: { id: userId }, data: { type: "ADMIN" } });
};

const getAuthUser = async (userId: string) => {
    let user = await prisma.user.findUnique({
        where: { id: userId },
        include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });
    if (!user) throw new Error("User not found");
    if (normalizeEmail(user.email) === SUPER_ADMIN_EMAIL) {
        await ensureSuperAdminRole(user.id);
        user = await prisma.user.findUnique({
            where: { id: userId },
            include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
        });
        if (!user) throw new Error("User not found");
    }
    return mapUser(user);
};

const getCurrentUser = async (userId: string): Promise<AuthUser> => {
    try {
        return getAuthUser(userId);
    } catch (error) {
        throw error;
    }
};

const getSaltRounds = () => Number(config.bcrypt_salt_rounds || 12);

const getAccessSecret = () => requireEnv(config.jwt_access_secrete, "JWT_ACCESS_SECRETE");

const getRefreshSecret = () => requireEnv(config.jwt_refresh_secrete, "JWT_REFRESH_SECRETE");

const signToken = (
    payload: TokenPayload,
    secret: string,
    expiresIn: SignOptions["expiresIn"],
) => jwt.sign(payload, secret as Secret, { expiresIn } as SignOptions);

const createTokens = (user: { id: string; email: string }): AuthTokens => {
    const payload = {
        userId: user.id,
        email: user.email,
    };

    return {
        accessToken: signToken(
            payload,
            getAccessSecret(),
            (config.jwt_access_expires_in || "30m") as SignOptions["expiresIn"],
        ),
        refreshToken: signToken(
            payload,
            getRefreshSecret(),
            (config.jwt_refresh_expires_in || "7d") as SignOptions["expiresIn"],
        ),
    };
};

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

const escapeHtml = (value: string) => value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const getPasswordResetUrl = (token: string) => {
    const appUrl = config.email_app_url || config.app_url || "http://localhost:3000";
    const resetUrl = new URL("/reset-password", appUrl);
    resetUrl.searchParams.set("token", token);

    return resetUrl.toString();
};

const getEmailAppUrl = () => (config.email_app_url || config.app_url || "http://localhost:3000").replace(/\/$/, "");

const sendPasswordResetEmail = async ({
    email,
    name,
    resetUrl,
    expiresInMinutes,
}: {
    email: string;
    name: string;
    resetUrl: string;
    expiresInMinutes: number;
}) => {
    const safeName = escapeHtml(name);
    const safeResetUrl = escapeHtml(resetUrl);
    const emailAppUrl = getEmailAppUrl();
    const logoUrl = `${emailAppUrl}/assets/PerfectGiftsStation.png`;
    const safeLogoUrl = escapeHtml(logoUrl);
    const safeSupportEmail = escapeHtml(config.email_from || config.smtp_user || "perfectgiftsstation@gmail.com");

    return sendEmailSafely({
        to: email,
        subject: "Reset your Shop Flow password",
        text: [
            `Hi ${name},`,
            "",
            "We received a request to reset the password for your Shop Flow account.",
            `Click the link below within ${expiresInMinutes} minutes to create a new password:`,
            resetUrl,
            "",
            "For your security, this link can be used only once.",
            "If you did not request a password reset, you can safely ignore this email.",
            "",
            "Shop Flow",
        ].join("\n"),
        html: [
            '<div style="margin:0;padding:0;background:#f6f7fb;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">',
            '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background:#f6f7fb;padding:32px 16px;">',
            '<tr><td align="center">',
            '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border-collapse:collapse;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;">',
            '<tr><td align="center" style="padding:32px 32px 18px;background:#fff7fb;">',
            `<img src="${safeLogoUrl}" width="72" height="72" alt="Shop Flow" style="display:block;border:0;margin:0 auto 16px;border-radius:50%;">`,
            '<div style="font-size:22px;line-height:30px;font-weight:700;color:#111827;">Shop Flow</div>',
            '<div style="font-size:14px;line-height:22px;color:#be2c91;font-weight:600;margin-top:4px;">Password Reset Request</div>',
            '</td></tr>',
            '<tr><td style="padding:30px 32px 12px;">',
            `<p style="margin:0 0 16px;font-size:16px;line-height:26px;">Hi ${safeName},</p>`,
            '<p style="margin:0 0 18px;font-size:15px;line-height:25px;color:#4b5563;">We received a request to reset the password for your Shop Flow account. Click the button below to create a new password.</p>',
            '<div style="text-align:center;margin:28px 0;">',
            `<a href="${safeResetUrl}" style="display:inline-block;background:#c12b92;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 24px;border-radius:8px;">Reset Password</a>`,
            '</div>',
            `<p style="margin:0 0 14px;font-size:14px;line-height:23px;color:#6b7280;">This link will expire in <strong>${expiresInMinutes} minutes</strong> and can be used only once.</p>`,
            '<p style="margin:0 0 20px;font-size:14px;line-height:23px;color:#6b7280;">If the button does not work, copy and paste this link into your browser:</p>',
            `<p style="word-break:break-all;margin:0 0 22px;font-size:12px;line-height:20px;color:#6b7280;"><a href="${safeResetUrl}" style="color:#be2c91;">${safeResetUrl}</a></p>`,
            '<p style="margin:0;font-size:14px;line-height:23px;color:#6b7280;">If you did not request this, you can safely ignore this email.</p>',
            '</td></tr>',
            '<tr><td style="padding:22px 32px 30px;border-top:1px solid #eef2f7;background:#fbfbfd;text-align:center;">',
            '<p style="margin:0 0 6px;font-size:13px;line-height:20px;color:#6b7280;">With care,<br><strong style="color:#111827;">Shop Flow Team</strong></p>',
            `<p style="margin:0;font-size:12px;line-height:18px;color:#9ca3af;">Need help? Contact ${safeSupportEmail}</p>`,
            '</td></tr>',
            '</table>',
            '</td></tr>',
            '</table>',
            '</div>',
        ].join(""),
    });
};

const saveRefreshToken = async (userId: string, refreshToken: string) => {
    const refreshTokenHash = await bcrypt.hash(refreshToken, getSaltRounds());

    await prisma.user.update({
        where: { id: userId },
        data: { refreshTokenHash },
    });
};

const buildAuthResponse = async (user: AuthUser): Promise<AuthResponse> => {
    const tokens = createTokens(user);
    await saveRefreshToken(user.id, tokens.refreshToken);

    return {
        user,
        ...tokens,
    };
};

const register = async (payload: RegisterPayload): Promise<AuthResponse> => {
    try {
        const name = payload.name?.trim();
        const email = normalizeEmail(payload.email || "");
        const phone = payload.phone?.trim();

        if (!name) {
            throw new Error("Name is required");
        }

        validateEmail(email);
        validatePassword(payload.password);
        if (email === SUPER_ADMIN_EMAIL) {
            throw new Error("The super admin account cannot be registered publicly");
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            throw new Error("Email already registered");
        }

        const password = await bcrypt.hash(payload.password, getSaltRounds());
        const user = await prisma.user.create({
            data: {
                name,
                email,
                phone: phone || null,
                password,
            },
        });
        void DashboardRealtimeService.broadcastDashboardChanged();

        return buildAuthResponse(await getAuthUser(user.id));
    } catch (error) {
        throw error;
    }
};

const login = async (payload: LoginPayload): Promise<AuthResponse> => {
    try {
        const email = normalizeEmail(payload.email || "");
        validateEmail(email);

        if (!payload.password) {
            throw new Error("Password is required");
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            throw new Error("Invalid email or password");
        }

        if (user.status !== "ACTIVE") {
            throw new Error("Account is not active");
        }

        const isPasswordValid = await bcrypt.compare(payload.password, user.password);
        if (!isPasswordValid) {
            throw new Error("Invalid email or password");
        }

        const updatedUser = await prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() },
        });

        return buildAuthResponse(await getAuthUser(updatedUser.id));
    } catch (error) {
        throw error;
    }
};

type GoogleTokenInfo = {
    sub?: string;
    email?: string;
    email_verified?: string;
    name?: string;
    picture?: string;
    aud?: string;
};

const googleLogin = async (payload: GoogleLoginPayload): Promise<AuthResponse> => {
    const googleClientId = requireEnv(config.google_client_id, "GOOGLE_CLIENT_ID");
    const response = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(payload.credential)}`,
    );

    if (!response.ok) {
        throw new Error("Invalid Google credential");
    }

    const tokenInfo = (await response.json()) as GoogleTokenInfo;
    if (
        !tokenInfo.sub ||
        !tokenInfo.email ||
        tokenInfo.email_verified !== "true" ||
        tokenInfo.aud !== googleClientId
    ) {
        throw new Error("Google account verification failed");
    }

    const email = normalizeEmail(tokenInfo.email);
    let user = await prisma.user.findUnique({ where: { email } });

    if (user && user.type !== "USER" && email !== SUPER_ADMIN_EMAIL) {
        throw new Error("Google login is only available for user accounts");
    }

    if (user && user.status !== "ACTIVE") {
        throw new Error("Account is not active");
    }
    if (!user) {
        const password = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), getSaltRounds());
        user = await prisma.user.create({
            data: {
                name: tokenInfo.name?.trim() || email.split("@")[0] || "Google user",
                email,
                password,
                type: email === SUPER_ADMIN_EMAIL ? "ADMIN" : "USER",
                avatar: tokenInfo.picture || null,
                emailVerifiedAt: new Date(),
                lastLogin: new Date(),
            },
        });
    } else {
        user = await prisma.user.update({
            where: { id: user.id },
            data: {
                lastLogin: new Date(),
                ...(tokenInfo.picture && !user.avatar ? { avatar: tokenInfo.picture } : {}),
                ...(!user.emailVerifiedAt ? { emailVerifiedAt: new Date() } : {}),
            },
        });
    }

    if (email === SUPER_ADMIN_EMAIL) {
        const superAdminRole = await prisma.role.findUnique({ where: { name: "SUPER_ADMIN" }, select: { id: true } });
        if (!superAdminRole) throw new Error("Super admin role is not initialized");
        await prisma.userRole.upsert({
            where: { userId_roleId: { userId: user.id, roleId: superAdminRole.id } },
            create: { userId: user.id, roleId: superAdminRole.id },
            update: {},
        });
        if (user.type !== "ADMIN") {
            user = await prisma.user.update({ where: { id: user.id }, data: { type: "ADMIN" } });
        }
    }

    return buildAuthResponse(await getAuthUser(user.id));
};

const forgotPassword = async (payload: ForgotPasswordPayload) => {
    try {
        const email = normalizeEmail(payload.email || "");
        validateEmail(email);

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return {
                message: "If the email exists, password reset instructions will be sent.",
            };
        }

        const resetToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = hashToken(resetToken);
        const expiresInMinutes = Number(config.reset_token_expires_in_minutes || 15);
        const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

        await prisma.passwordResetToken.create({
            data: {
                userId: user.id,
                tokenHash,
                expiresAt,
            },
        });

        const resetUrl = getPasswordResetUrl(resetToken);
        const emailResult = await sendPasswordResetEmail({
            email: user.email,
            name: user.name,
            resetUrl,
            expiresInMinutes,
        });

        if (!emailResult.sent) {
            await prisma.passwordResetToken.deleteMany({ where: { tokenHash } });
            throw new AppError(503, "Could not send password reset email. Please try again later.");
        }

        return {
            message: "If the email exists, password reset instructions will be sent.",
        };
    } catch (error) {
        throw error;
    }
};

const resetPassword = async (payload: ResetPasswordPayload) => {
    try {
        if (!payload.token) {
            throw new Error("Reset token is required");
        }

        validatePassword(payload.password);

        const tokenHash = hashToken(payload.token);
        const resetToken = await prisma.passwordResetToken.findUnique({
            where: { tokenHash },
            include: { user: true },
        });

        if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
            throw new Error("Reset token is invalid or expired");
        }

        const password = await bcrypt.hash(payload.password, getSaltRounds());

        await prisma.$transaction([
            prisma.user.update({
                where: { id: resetToken.userId },
                data: {
                    password,
                    refreshTokenHash: null,
                    passwordChangedAt: new Date(),
                },
            }),
            prisma.passwordResetToken.update({
                where: { id: resetToken.id },
                data: { usedAt: new Date() },
            }),
        ]);

        return { message: "Password reset successfully" };
    } catch (error) {
        throw error;
    }
};

const changePassword = async (userId: string, payload: ChangePasswordPayload) => {
    try {
        if (!payload.currentPassword) {
            throw new Error("Current password is required");
        }

        validatePassword(payload.newPassword, "New password");

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            throw new Error("User not found");
        }

        const isPasswordValid = await bcrypt.compare(payload.currentPassword, user.password);
        if (!isPasswordValid) {
            throw new Error("Current password is incorrect");
        }

        const password = await bcrypt.hash(payload.newPassword, getSaltRounds());
        await prisma.user.update({
            where: { id: user.id },
            data: {
                password,
                refreshTokenHash: null,
                passwordChangedAt: new Date(),
            },
        });

        return { message: "Password changed successfully" };
    } catch (error) {
        throw error;
    }
};

const refreshToken = async (refreshTokenValue: string): Promise<AuthResponse> => {
    try {
        if (!refreshTokenValue) {
            throw new Error("Refresh token is required");
        }

        const decoded = jwt.verify(refreshTokenValue, getRefreshSecret()) as TokenPayload;
        const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

        if (!user || !user.refreshTokenHash || user.status !== "ACTIVE") {
            throw new Error("Invalid refresh token");
        }

        const isTokenValid = await bcrypt.compare(refreshTokenValue, user.refreshTokenHash);
        if (!isTokenValid) {
            throw new Error("Invalid refresh token");
        }

        return buildAuthResponse(await getAuthUser(user.id));
    } catch (error) {
        throw error;
    }
};

const logout = async (userId: string | undefined) => {
    try {
        if (userId) {
            await prisma.user.update({
                where: { id: userId },
                data: { refreshTokenHash: null },
            });
        }

        return { message: "Logged out successfully" };
    } catch (error) {
        throw error;
    }
};

const verifyAccessToken = (token: string): TokenPayload => {
    try {
        return jwt.verify(token, getAccessSecret()) as TokenPayload;
    } catch (error) {
        throw error;
    }
};

export const AuthService = {
    register,
    login,
    googleLogin,
    getCurrentUser,
    forgotPassword,
    resetPassword,
    changePassword,
    refreshToken,
    logout,
    verifyAccessToken,
};
