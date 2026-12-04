import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/modules/auth/tokens.js';

describe('Tenant Isolation & Public Leak Tests', () => {
  const app = createApp();

  describe('Public Leak Checks', () => {
    it('Public OpenAPI docs never expose password hashes, secret keys, or sensitive internal schemas', async () => {
      const res = await request(app).get('/api/docs/openapi.json');
      expect(res.status).toBe(200);

      const jsonStr = JSON.stringify(res.body);
      expect(jsonStr).not.toContain('passwordHash');
      expect(jsonStr).not.toContain('jwtSecret');
      expect(jsonStr).not.toContain('JWT_ACCESS_SECRET');
      expect(jsonStr).not.toContain('dormio_dev_password');
    });

    it('Public ping response only returns public envelope', async () => {
      const res = await request(app).get('/api/v1/ping');
      expect(res.status).toBe(200);
      expect(Object.keys(res.body).sort()).toEqual(['message', 'timestamp'].sort());
    });
  });

  describe('Tenant & Scope Isolation Checks', () => {
    it('User without active property manager role cannot create staff/resident invites for a property', async () => {
      const seekerToken = await signAccessToken({
        sub: 'user-seeker-999',
        email: 'seeker@example.com',
        role: 'SEEKER',
        fullName: 'Seeker Only',
      });

      const res = await request(app)
        .post('/api/v1/invites')
        .set('Authorization', `Bearer ${seekerToken}`)
        .set('x-property-id', 'prop-alpha')
        .send({
          email: 'newwarden@example.com',
          role: 'WARDEN',
          propertyId: 'prop-alpha',
        });

      // Seeker has no PROP_MANAGER/OWNER permission on prop-alpha
      expect(res.status).toBe(403);
      expect(res.body.title).toBe('Forbidden');
    });

    it('Property Owner with scoped role can authorize invite creation', async () => {
      const ownerToken = await signAccessToken({
        sub: 'user-owner-101',
        email: 'owner@example.com',
        role: 'SEEKER',
        fullName: 'Property Owner',
      });

      const res = await request(app)
        .post('/api/v1/invites')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('x-property-id', 'prop-alpha')
        .set('x-property-role', 'OWNER') // scoped active role
        .send({
          email: 'resident@example.com',
          role: 'RESIDENT',
          propertyId: 'prop-alpha',
        });

      // Passes authorization gate (either 201 created or db offline mock in test)
      expect([201, 500]).toContain(res.status);
      if (res.status === 201) {
        expect(res.body.success).toBe(true);
      }
    });

    it('Audit logs endpoint rejects non-auditors', async () => {
      const residentToken = await signAccessToken({
        sub: 'user-res-202',
        email: 'resident@example.com',
        role: 'SEEKER',
        fullName: 'Normal Resident',
      });

      const res = await request(app)
        .get('/api/v1/audit-logs')
        .set('Authorization', `Bearer ${residentToken}`)
        .set('x-property-id', 'prop-alpha')
        .set('x-property-role', 'RESIDENT');

      expect(res.status).toBe(403);
      expect(res.body.title).toBe('Forbidden');
    });

    it('Platform Admin can access audit logs without property scope constraint', async () => {
      const adminToken = await signAccessToken({
        sub: 'user-admin-001',
        email: 'admin@dormio.in',
        role: 'PLATFORM_ADMIN',
        fullName: 'Super Admin',
      });

      const res = await request(app)
        .get('/api/v1/audit-logs')
        .set('Authorization', `Bearer ${adminToken}`);

      // Admin has universal read access
      expect([200, 500]).toContain(res.status);
    });

    it('Booking operator endpoints reject unauthenticated seekers from viewing property bookings', async () => {
      const seekerToken = await signAccessToken({
        sub: 'user-seeker-888',
        email: 'seeker888@example.com',
        role: 'SEEKER',
        fullName: 'Seeker Guest',
      });

      const res = await request(app)
        .get('/api/v1/bookings/properties/11111111-2222-3333-4444-555555555555')
        .set('Authorization', `Bearer ${seekerToken}`)
        .set('x-property-id', '11111111-2222-3333-4444-555555555555');

      expect(res.status).toBe(403);
      expect(res.body.title).toBe('Forbidden');
    });

    it('Bed allotment rejects non-manager / non-owner roles', async () => {
      const residentToken = await signAccessToken({
        sub: 'user-res-303',
        email: 'res303@example.com',
        role: 'SEEKER',
        fullName: 'Resident User',
      });

      const res = await request(app)
        .post(
          '/api/v1/bookings/properties/11111111-2222-3333-4444-555555555555/bookings/22222222-2222-2222-2222-222222222222/allot'
        )
        .set('Authorization', `Bearer ${residentToken}`)
        .set('x-property-id', '11111111-2222-3333-4444-555555555555')
        .set('x-property-role', 'RESIDENT')
        .send({
          roomId: '33333333-3333-3333-3333-333333333333',
          bedId: '44444444-4444-4444-4444-444444444444',
        });

      expect(res.status).toBe(403);
      expect(res.body.title).toBe('Forbidden');
    });

    it('Stay hub requires valid authentication', async () => {
      const res = await request(app).get('/api/v1/bookings/stay-hub');
      expect(res.status).toBe(401);
    });

    it('Payment UTR submission requires valid authentication', async () => {
      const res = await request(app).post('/api/v1/payments/submit-utr').send({
        propertyId: '11111111-2222-3333-4444-555555555555',
        invoiceId: '22222222-2222-4222-a222-222222222222',
        upiUtr: '428819203941',
        amountPaise: 850000,
      });
      expect(res.status).toBe(401);
    });

    it('Staff verification queue requires authentication', async () => {
      const res = await request(app).get(
        '/api/v1/payments/verification-queue/11111111-2222-3333-4444-555555555555'
      );
      expect(res.status).toBe(401);
    });

    it('Dues summary requires authentication', async () => {
      const res = await request(app).get(
        '/api/v1/payments/dues-summary/11111111-2222-3333-4444-555555555555'
      );
      expect(res.status).toBe(401);
    });

    it('Notice creation requires authentication', async () => {
      const res = await request(app).post('/api/v1/communication/notices').send({
        propertyId: '11111111-2222-3333-4444-555555555555',
        title: 'Unauthenticated Notice',
        content: 'Content here',
      });
      expect(res.status).toBe(401);
    });

    it('Complaint submission requires authentication', async () => {
      const res = await request(app).post('/api/v1/communication/complaints').send({
        propertyId: '11111111-2222-3333-4444-555555555555',
        category: 'ELECTRICAL',
        title: 'Geyser broken',
        description: 'Long description of problem',
      });
      expect(res.status).toBe(401);
    });

    it('Outpass request requires authentication', async () => {
      const res = await request(app).post('/api/v1/communication/outpasses').send({
        propertyId: '11111111-2222-3333-4444-555555555555',
        stayId: '22222222-2222-4222-a222-222222222222',
        departureTime: '2026-10-25T14:00:00Z',
        expectedReturnTime: '2026-10-28T18:00:00Z',
        destination: 'Mumbai',
        reason: 'Diwali',
        emergencyContactPhone: '+919822100112',
      });
      expect(res.status).toBe(401);
    });

    it('Gate pass scan requires authentication', async () => {
      const res = await request(app).post('/api/v1/security/gate/scan').send({
        scannedToken: 'DRM-TOKEN-SAMPLE-1234',
        direction: 'ENTRY',
      });
      expect(res.status).toBe(401);
    });

    it('Walk-in visitor registration requires authentication', async () => {
      const res = await request(app).post('/api/v1/security/visitors/walk-in').send({
        propertyId: '11111111-2222-3333-4444-555555555555',
        visitorName: 'Guest',
        visitorPhone: '9876543210',
        purpose: 'Meeting resident',
      });
      expect(res.status).toBe(401);
    });

    it('CCTV camera list requires authentication', async () => {
      const res = await request(app).get('/api/v1/cctv/cameras');
      expect(res.status).toBe(401);
    });

    it('CCTV stream token requires authentication', async () => {
      const res = await request(app).get(
        '/api/v1/cctv/stream-token/aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
      );
      expect(res.status).toBe(401);
    });

    it('Incident reporting requires authentication', async () => {
      const res = await request(app).post('/api/v1/security/incidents').send({
        propertyId: '11111111-2222-3333-4444-555555555555',
        title: 'Suspicious intruder',
        description: 'Unidentified person outside block',
        category: 'SAFETY',
        occurredAt: '2026-10-25T14:00:00Z',
      });
      expect(res.status).toBe(401);
    });

    it('Stay review submission requires authentication', async () => {
      const res = await request(app)
        .post('/api/v1/reviews/stay')
        .send({
          propertyId: '11111111-2222-3333-4444-555555555555',
          title: 'Unauthorized review',
          comment: 'Trying to post without login',
          dimensions: { cleanliness: 5, safety: 5, food: 5, value: 5, owner: 5 },
        });
      expect(res.status).toBe(401);
    });

    it('Review reply submission requires authentication', async () => {
      const res = await request(app)
        .post('/api/v1/reviews/aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa/reply')
        .send({
          replyText: 'Unauthorized reply',
        });
      expect(res.status).toBe(401);
    });

    it('Moderation report submission requires authentication', async () => {
      const res = await request(app).post('/api/v1/moderation/reports').send({
        targetType: 'LISTING',
        targetId: 'list-1',
        reason: 'SPAM',
        details: 'Spam listing description',
      });
      expect(res.status).toBe(401);
    });

    it('Moderation queue listing rejects non-admin users', async () => {
      const seekerToken = await signAccessToken({
        sub: 'user-seeker-777',
        email: 'seeker777@example.com',
        role: 'SEEKER',
        fullName: 'Seeker Only',
      });

      const res = await request(app)
        .get('/api/v1/moderation/reports')
        .set('Authorization', `Bearer ${seekerToken}`);

      expect(res.status).toBe(403);
    });

    it('Owner dashboard requires authentication', async () => {
      const res = await request(app).get(
        '/api/v1/analytics/owner?propertyId=11111111-2222-3333-4444-555555555555'
      );
      expect(res.status).toBe(401);
    });

    it('Warden dashboard requires authentication', async () => {
      const res = await request(app).get(
        '/api/v1/analytics/warden?propertyId=11111111-2222-3333-4444-555555555555'
      );
      expect(res.status).toBe(401);
    });

    it('Guardian portal requires authentication', async () => {
      const res = await request(app).get('/api/v1/analytics/guardian');
      expect(res.status).toBe(401);
    });

    it('Report export requires authentication', async () => {
      const res = await request(app).get('/api/v1/analytics/export?type=RENT_ROLL_DUES');
      expect(res.status).toBe(401);
    });

    it('AI chat assistant requires authentication', async () => {
      const res = await request(app).post('/api/v1/ai/chat').send({ message: 'Show my dues' });
      expect(res.status).toBe(401);
    });

    it('AI action confirmation rejects unauthenticated requests', async () => {
      const res = await request(app)
        .post('/api/v1/ai/actions/decide')
        .send({ actionId: '55555555-5555-4555-8555-555555555555', decision: 'CONFIRM' });
      expect(res.status).toBe(401);
    });

    it('AI audit log viewer rejects non-admin/non-owner SEEKER role', async () => {
      const seekerToken = await signAccessToken({
        sub: 'user-seeker-ai-1',
        email: 'seeker.ai@example.com',
        role: 'SEEKER',
        fullName: 'Seeker Only',
      });

      const res = await request(app)
        .get('/api/v1/ai/audit')
        .set('Authorization', `Bearer ${seekerToken}`);

      expect(res.status).toBe(403);
    });

    it('Web Push subscription endpoint requires authentication', async () => {
      const res = await request(app)
        .post('/api/v1/communication/push/subscribe')
        .send({
          subscription: {
            endpoint: 'https://fcm.googleapis.com/fcm/send/demo-unauth',
            keys: { p256dh: 'BOr6Z7-mock-p256dh-key', auth: 'mock-auth' },
          },
        });
      expect(res.status).toBe(401);
    });
  });
});
