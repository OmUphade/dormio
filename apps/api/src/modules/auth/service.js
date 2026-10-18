import crypto from 'node:crypto';
import { eq, and, isNull, gt } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { users, refreshTokens, authTokens } from '../../db/schema/index.js';
import { hashPassword, verifyPassword } from './password.js';
import {
  signAccessToken,
  generateRefreshToken,
  hashToken,
  getRefreshTokenExpiry,
  getAuthTokenExpiry,
} from './tokens.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../../infra/mailer.js';
import { logger } from '../../infra/logger.js';

export class AuthService {
  /**
   * Register a new user
   */
  static async signup({ email, phone, fullName, password, deviceInfo }) {
    const existing =
      (await db.query?.users?.findFirst({
        where: eq(users.email, email),
      })) || (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];

    if (existing) {
      const error = new Error('An account with this email address already exists.');
      error.status = 409;
      error.code = 'EMAIL_ALREADY_EXISTS';
      throw error;
    }

    const passwordHash = await hashPassword(password);

    const [newUser] = await db
      .insert(users)
      .values({
        email,
        phone,
        fullName,
        passwordHash,
        role: 'SEEKER',
        isEmailVerified: false,
        status: 'ACTIVE',
      })
      .returning();

    // Generate tokens
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);
    const expiresAt = getRefreshTokenExpiry();

    await db.insert(refreshTokens).values({
      userId: newUser.id,
      tokenHash,
      deviceInfo: deviceInfo || null,
      expiresAt,
    });

    const accessToken = await signAccessToken({
      sub: newUser.id,
      email: newUser.email,
      role: newUser.role,
      fullName: newUser.fullName,
    });

    // Create and dispatch email verification token in background
    try {
      await this.requestEmailVerification(newUser.email, newUser);
    } catch (err) {
      logger.warn({ error: err.message }, 'Failed to send initial verification email');
    }

    return {
      user: {
        id: newUser.id,
        email: newUser.email,
        phone: newUser.phone,
        fullName: newUser.fullName,
        role: newUser.role,
        isEmailVerified: newUser.isEmailVerified,
      },
      accessToken,
      refreshToken: rawRefreshToken,
    };
  }

  /**
   * Log in with email and password
   */
  static async login({ email, password, deviceInfo }) {
    const user = (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];

    if (!user || !user.passwordHash) {
      const error = new Error('Invalid email or password.');
      error.status = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    if (user.status !== 'ACTIVE') {
      const error = new Error('Account is suspended or deactivated.');
      error.status = 403;
      error.code = 'ACCOUNT_INACTIVE';
      throw error;
    }

    const isValid = await verifyPassword(user.passwordHash, password);
    if (!isValid) {
      const error = new Error('Invalid email or password.');
      error.status = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    // Generate and persist refresh token
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);
    const expiresAt = getRefreshTokenExpiry();

    await db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash,
      deviceInfo: deviceInfo || null,
      expiresAt,
    });

    const accessToken = await signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken,
      refreshToken: rawRefreshToken,
    };
  }

  /**
   * Rotate refresh token and issue new token pair
   */
  static async refresh({ refreshToken: rawRefreshToken, deviceInfo }) {
    if (!rawRefreshToken) {
      const error = new Error('Refresh token is required.');
      error.status = 401;
      error.code = 'MISSING_REFRESH_TOKEN';
      throw error;
    }

    const tokenHash = hashToken(rawRefreshToken);
    const now = new Date();

    const [tokenRecord] = await db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, now)
        )
      )
      .limit(1);

    if (!tokenRecord) {
      const error = new Error('Invalid or expired refresh token.');
      error.status = 401;
      error.code = 'INVALID_REFRESH_TOKEN';
      throw error;
    }

    // Fetch user
    const [user] = await db.select().from(users).where(eq(users.id, tokenRecord.userId)).limit(1);
    if (!user || user.status !== 'ACTIVE') {
      const error = new Error('User not found or account inactive.');
      error.status = 401;
      error.code = 'USER_INACTIVE';
      throw error;
    }

    // Revoke old token (rotation)
    await db
      .update(refreshTokens)
      .set({ revokedAt: now })
      .where(eq(refreshTokens.id, tokenRecord.id));

    // Issue new refresh token
    const newRawRefreshToken = generateRefreshToken();
    const newTokenHash = hashToken(newRawRefreshToken);
    const newExpiresAt = getRefreshTokenExpiry();

    await db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: newTokenHash,
      deviceInfo: deviceInfo || tokenRecord.deviceInfo || null,
      expiresAt: newExpiresAt,
    });

    // Issue new access token
    const accessToken = await signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    return {
      accessToken,
      refreshToken: newRawRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    };
  }

  /**
   * Log out and revoke active refresh token
   */
  static async logout({ refreshToken: rawRefreshToken }) {
    if (rawRefreshToken) {
      const tokenHash = hashToken(rawRefreshToken);
      await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.tokenHash, tokenHash));
    }
    return { success: true };
  }

  /**
   * Request email verification link
   */
  static async requestEmailVerification(email, preloadedUser = null) {
    const user =
      preloadedUser || (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];

    if (!user) {
      // Return cleanly to prevent email enumeration
      return { success: true };
    }

    if (user.isEmailVerified) {
      return { success: true, alreadyVerified: true };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = getAuthTokenExpiry(24);

    await db.insert(authTokens).values({
      userId: user.id,
      tokenHash,
      type: 'EMAIL_VERIFY',
      expiresAt,
    });

    await sendVerificationEmail({
      to: user.email,
      name: user.fullName,
      token: rawToken,
    });

    return { success: true };
  }

  /**
   * Confirm email verification with token
   */
  static async confirmEmailVerification(rawToken) {
    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const [tokenRecord] = await db
      .select()
      .from(authTokens)
      .where(
        and(
          eq(authTokens.tokenHash, tokenHash),
          eq(authTokens.type, 'EMAIL_VERIFY'),
          isNull(authTokens.usedAt),
          gt(authTokens.expiresAt, now)
        )
      )
      .limit(1);

    if (!tokenRecord) {
      const error = new Error('Invalid or expired verification token.');
      error.status = 400;
      error.code = 'INVALID_TOKEN';
      throw error;
    }

    await db.update(authTokens).set({ usedAt: now }).where(eq(authTokens.id, tokenRecord.id));

    await db
      .update(users)
      .set({ isEmailVerified: true, updatedAt: now })
      .where(eq(users.id, tokenRecord.userId));

    return { success: true, message: 'Email address verified successfully.' };
  }

  /**
   * Request password reset link
   */
  static async requestPasswordReset(email) {
    const user = (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];

    if (!user) {
      // Avoid enumeration
      return { success: true };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = getAuthTokenExpiry(1); // 1 hour

    await db.insert(authTokens).values({
      userId: user.id,
      tokenHash,
      type: 'PASSWORD_RESET',
      expiresAt,
    });

    await sendPasswordResetEmail({
      to: user.email,
      name: user.fullName,
      token: rawToken,
    });

    return { success: true };
  }

  /**
   * Confirm password reset and update password
   */
  static async confirmPasswordReset(rawToken, newPassword) {
    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const [tokenRecord] = await db
      .select()
      .from(authTokens)
      .where(
        and(
          eq(authTokens.tokenHash, tokenHash),
          eq(authTokens.type, 'PASSWORD_RESET'),
          isNull(authTokens.usedAt),
          gt(authTokens.expiresAt, now)
        )
      )
      .limit(1);

    if (!tokenRecord) {
      const error = new Error('Invalid or expired password reset link.');
      error.status = 400;
      error.code = 'INVALID_TOKEN';
      throw error;
    }

    const newHash = await hashPassword(newPassword);

    await db.update(authTokens).set({ usedAt: now }).where(eq(authTokens.id, tokenRecord.id));

    await db
      .update(users)
      .set({ passwordHash: newHash, updatedAt: now })
      .where(eq(users.id, tokenRecord.userId));

    // Revoke all existing refresh tokens for security
    await db
      .update(refreshTokens)
      .set({ revokedAt: now })
      .where(and(eq(refreshTokens.userId, tokenRecord.userId), isNull(refreshTokens.revokedAt)));

    return {
      success: true,
      message: 'Password reset successfully. Please log in with your new password.',
    };
  }
}
