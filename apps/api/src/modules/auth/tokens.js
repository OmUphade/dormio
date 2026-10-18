import * as jose from 'jose';
import crypto from 'node:crypto';
import { env } from '../../config/env.js';

const ACCESS_TOKEN_EXPIRATION = '15m';
const REFRESH_TOKEN_DAYS = 7;

function getAccessSecretKey() {
  return new TextEncoder().encode(env.JWT_ACCESS_SECRET);
}

/**
 * Sign JWT access token (15m validity)
 */
export async function signAccessToken(payload) {
  const secretKey = getAccessSecretKey();
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRATION)
    .sign(secretKey);
}

/**
 * Verify JWT access token
 */
export async function verifyAccessToken(token) {
  const secretKey = getAccessSecretKey();
  const { payload } = await jose.jwtVerify(token, secretKey);
  return payload;
}

/**
 * Generate cryptographically secure random refresh token string
 */
export function generateRefreshToken() {
  return crypto.randomBytes(48).toString('base64url');
}

/**
 * Hash token using SHA-256 for persistent database storage
 */
export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Calculate refresh token expiration date
 */
export function getRefreshTokenExpiry() {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + REFRESH_TOKEN_DAYS);
  return expiry;
}

/**
 * Calculate auth token (verify/reset) expiration date in hours
 */
export function getAuthTokenExpiry(hours = 24) {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + hours);
  return expiry;
}

/**
 * Set httpOnly SameSite=Lax cookies for access and refresh tokens
 */
export function setAuthCookies(res, { accessToken, refreshToken }) {
  const isProd = env.NODE_ENV === 'production';
  const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  };

  if (env.COOKIE_DOMAIN && env.COOKIE_DOMAIN !== 'localhost') {
    cookieOptions.domain = env.COOKIE_DOMAIN;
  }

  // 15 min cookie for access token
  res.cookie('access_token', accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000,
  });

  if (refreshToken) {
    // 7 day cookie for refresh token
    res.cookie('refresh_token', refreshToken, {
      ...cookieOptions,
      maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
    });
  }
}

/**
 * Clear authentication cookies on logout
 */
export function clearAuthCookies(res) {
  const isProd = env.NODE_ENV === 'production';
  const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  };

  if (env.COOKIE_DOMAIN && env.COOKIE_DOMAIN !== 'localhost') {
    cookieOptions.domain = env.COOKIE_DOMAIN;
  }

  res.clearCookie('access_token', cookieOptions);
  res.clearCookie('refresh_token', cookieOptions);
}
