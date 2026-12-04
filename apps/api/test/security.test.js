import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('Security Hardening & Headers', () => {
  const app = createApp();

  it('Responses include strict Helmet security headers', async () => {
    const res = await request(app).get('/api/v1/ping');

    expect(res.headers).toHaveProperty('content-security-policy');
    expect(res.headers).toHaveProperty('x-content-type-options', 'nosniff');
    expect(res.headers).toHaveProperty('x-frame-options', 'SAMEORIGIN');
    expect(res.headers).toHaveProperty('strict-transport-security');
  });

  it('Rate limiting headers are attached to responses', async () => {
    const res = await request(app).get('/api/v1/ping');

    expect(res.headers).toHaveProperty('ratelimit-limit');
    expect(res.headers).toHaveProperty('ratelimit-remaining');
    expect(res.headers).toHaveProperty('ratelimit-reset');
  });

  it('CSRF protection blocks mutating requests originating from foreign untrusted domains', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .set('Origin', 'https://malicious-phishing-site.com')
      .send({
        email: 'attacker@evil.com',
        phone: '+919999999999',
        fullName: 'Attacker',
        password: 'Password123!',
      });

    expect(res.status).toBe(403);
    expect(res.body.title).toBe('Forbidden');
    expect(res.body.detail).toContain('CSRF');
  });

  it('CSRF protection permits mutating requests originating from allowed same-origin domains', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .set('Origin', 'http://localhost:3000')
      .send({
        email: 'invalid-email',
      });

    // Allowed past CSRF check to input validation (400 validation error, not 403 CSRF block)
    expect(res.status).toBe(400);
    expect(res.body.title).toBe('Validation Error');
  });

  it('CSRF protection rejects domain prefix spoofing attempts (e.g. localhost:3000.evil.com)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .set('Origin', 'http://localhost:3000.evil.com')
      .send({ email: 'spoof@evil.com' });

    expect(res.status).toBe(403);
    expect(res.body.detail).toContain('CSRF');
  });

  it('Readiness probe /ready returns expected 200 or 503 JSON without leaking secrets', async () => {
    const res = await request(app).get('/ready');
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('ready');
    expect(JSON.stringify(res.body)).not.toContain('postgresql://');
  });
});
