import { describe, it, expect, vi } from 'vitest';
import { hashPassword, verifyPassword } from '../src/modules/auth/password.js';
import {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashToken,
} from '../src/modules/auth/tokens.js';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('Auth Unit Tests — Cryptography & Tokens', () => {
  it('hashes password with argon2id and verifies correctly', async () => {
    const password = 'StrongPassword123!';
    const hash = await hashPassword(password);

    expect(hash).toBeDefined();
    expect(hash).toContain('$argon2id$');

    const isValid = await verifyPassword(hash, password);
    expect(isValid).toBe(true);

    const isInvalid = await verifyPassword(hash, 'WrongPassword999!');
    expect(isInvalid).toBe(false);
  });

  it('signs and verifies JWT access token via jose', async () => {
    const payload = {
      sub: 'user-uuid-1234',
      email: 'test@dormio.in',
      role: 'SEEKER',
      fullName: 'Rahul Sharma',
    };

    const token = await signAccessToken(payload);
    expect(typeof token).toBe('string');
    expect(token.split('.').length).toBe(3);

    const decoded = await verifyAccessToken(token);
    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.role).toBe(payload.role);
    expect(decoded.fullName).toBe(payload.fullName);
  });

  it('generates cryptographically secure refresh token and SHA-256 hash', () => {
    const rawToken = generateRefreshToken();
    expect(rawToken.length).toBeGreaterThanOrEqual(48);

    const hash1 = hashToken(rawToken);
    const hash2 = hashToken(rawToken);
    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64); // SHA-256 hex length
  });
});

describe('Auth API Validation Endpoints', () => {
  const app = createApp();

  it('POST /api/v1/auth/signup fails when email is invalid', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send({
      email: 'invalid-email',
      phone: '+919876543210',
      fullName: 'Valid Name',
      password: 'StrongPassword123',
    });

    expect(res.status).toBe(400);
    expect(res.body.title).toBe('Validation Error');
  });

  it('POST /api/v1/auth/signup fails when password has no uppercase or number', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send({
      email: 'valid@example.com',
      phone: '+919876543210',
      fullName: 'Valid Name',
      password: 'weakpassword',
    });

    expect(res.status).toBe(400);
    expect(res.body.title).toBe('Validation Error');
  });

  it('POST /api/v1/auth/login fails when missing required fields', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'missingpassword@example.com',
    });

    expect(res.status).toBe(400);
    expect(res.body.title).toBe('Validation Error');
  });

  it('GET /api/v1/auth/me returns 401 Unauthorized without token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.title).toBe('Unauthorized');
  });

  it('GET /api/v1/auth/me returns user details with valid signed bearer token', async () => {
    const token = await signAccessToken({
      sub: 'mock-user-123',
      email: 'resident@dormio.in',
      role: 'RESIDENT',
      fullName: 'Ananya Deshmukh',
    });

    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.id).toBe('mock-user-123');
    expect(res.body.data.user.email).toBe('resident@dormio.in');
    expect(res.body.data.user.role).toBe('RESIDENT');
  });

  it('GET /api/v1/auth/me returns user details with valid access_token cookie', async () => {
    const token = await signAccessToken({
      sub: 'cookie-user-456',
      email: 'cookie@dormio.in',
      role: 'SEEKER',
      fullName: 'Vikram Joshi',
    });

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`access_token=${token}`]);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.id).toBe('cookie-user-456');
    expect(res.body.data.user.role).toBe('SEEKER');
  });
});
