/**
 * @file pwa-and-push.test.js - Web Push (VAPID), Subscription Persistence & Emergency Broadcast Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { db } from '../src/infra/db.js';
import { signAccessToken } from '../src/modules/auth/tokens.js';
import { pushService, pushTransport } from '../src/modules/communication/pushService.js';

describe('Phase 14: Web Push (VAPID) Notifications & Subscriptions', () => {
  const app = createApp();
  const userId = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
  const propertyId = '11111111-1111-4111-8111-111111111111';
  let residentToken;

  beforeEach(async () => {
    vi.restoreAllMocks();
    residentToken = await signAccessToken({
      sub: userId,
      role: 'RESIDENT',
      email: 'resident@dormio.in',
      fullName: 'Aarav Sharma',
    });
  });

  it('GET /api/v1/communication/push/vapid-public-key returns a valid URL-safe VAPID public key', async () => {
    const res = await request(app).get('/api/v1/communication/push/vapid-public-key');
    expect(res.status).toBe(200);
    expect(typeof res.body.publicKey).toBe('string');
    expect(res.body.publicKey.length).toBeGreaterThan(30);
  });

  it('POST /api/v1/communication/push/subscribe stores validated push subscription for user', async () => {
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: async () => [],
        }),
      }),
    });

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: async () => [
          {
            id: 'sub-1',
            userId,
            propertyId,
            endpoint: 'https://fcm.googleapis.com/fcm/send/demo-token-1',
            isActive: true,
          },
        ],
      }),
    });

    const res = await request(app)
      .post('/api/v1/communication/push/subscribe')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        propertyId,
        subscription: {
          endpoint: 'https://fcm.googleapis.com/fcm/send/demo-token-1',
          keys: {
            p256dh: 'BOr6Z7-mock-p256dh-key-payload-long-enough',
            auth: 'mock-auth-secret',
          },
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.subscription.isActive).toBe(true);
  });

  it('broadcastEmergencyPush dispatches high-urgency push and deactivates 410 Gone endpoints', async () => {
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: async () => [
          { id: 'sub-ok', endpoint: 'https://push.ok/1', p256dh: 'k1', auth: 'a1' },
          { id: 'sub-gone', endpoint: 'https://push.gone/2', p256dh: 'k2', auth: 'a2' },
        ],
      }),
    });

    const sendMock = vi
      .spyOn(pushTransport, 'sendNotification')
      .mockResolvedValueOnce({ statusCode: 201 })
      .mockRejectedValueOnce(Object.assign(new Error('Gone'), { statusCode: 410 }));

    const updateSpy = vi.spyOn(db, 'update').mockReturnValueOnce({
      set: () => ({
        where: async () => null,
      }),
    });

    const result = await pushService.broadcastEmergencyPush(propertyId, {
      id: 'emg-1',
      title: 'Fire Drill Evacuation',
      message: 'Proceed to assembly point immediately.',
    });

    expect(sendMock).toHaveBeenCalledTimes(2);
    expect(result.attempted).toBe(2);
    expect(result.sent).toBe(1);
    expect(result.failed).toBe(1);
    expect(updateSpy).toHaveBeenCalledTimes(1);
  });
});
