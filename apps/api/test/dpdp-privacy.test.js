/**
 * @file dpdp-privacy.test.js - Task 15.5 DPDP Act 2023 Consent, Retention, Export & Erasure Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { db } from '../src/infra/db.js';
import { signAccessToken } from '../src/modules/auth/tokens.js';
import {
  computeRetentionCutoff,
  runRetentionCleanup,
  RETENTION_POLICY_DAYS,
} from '../src/modules/privacy/retention.js';

describe('Task 15.5: DPDP Act 2023 Compliance Suite', () => {
  const app = createApp();
  const userId = 'aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa';
  let userToken;

  beforeEach(async () => {
    vi.restoreAllMocks();
    userToken = await signAccessToken({
      sub: userId,
      email: 'resident.dpdp@dormio.in',
      role: 'SEEKER',
      fullName: 'Neha Deshmukh',
    });
  });

  it('GET /api/v1/privacy/retention-policy returns public retention schedule', async () => {
    const res = await request(app).get('/api/v1/privacy/retention-policy');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.schedule)).toBe(true);
    expect(res.body.schedule.some((s) => s.retentionDays === 7)).toBe(true);
    expect(res.body.schedule.some((s) => s.retentionDays === 365)).toBe(true);
  });

  it('enforces mandatory guardian details when isMinor is true under DPDP Section 9', async () => {
    const res = await request(app)
      .post('/api/v1/privacy/consents')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        isMinor: true,
        consents: [{ purpose: 'CORE_SERVICE', granted: true }],
      });

    expect(res.status).toBe(422);
    expect(res.body.detail || res.body.message).toContain('Guardian');
  });

  it('persists explicit DPDP consent preferences with minor guardian verification', async () => {
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({ limit: async () => [] }),
      }),
    });
    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: (vals) => ({
        returning: async () => [{ id: 'con-1', ...vals }],
      }),
    });

    const res = await request(app)
      .post('/api/v1/privacy/consents')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        isMinor: true,
        guardianName: 'Suresh Deshmukh',
        guardianPhone: '+919822011223',
        consents: [{ purpose: 'GUARDIAN_COMMUNICATIONS', granted: true }],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.consents[0].guardianName).toBe('Suresh Deshmukh');
  });

  it('GET /api/v1/privacy/export exports portable user data without leaking passwordHash', async () => {
    vi.spyOn(db, 'select')
      .mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: async () => [
              {
                id: userId,
                email: 'resident.dpdp@dormio.in',
                phone: '+919822000111',
                fullName: 'Neha Deshmukh',
                passwordHash: '$argon2id$SECRET_HASH_MUST_NEVER_LEAK',
                role: 'SEEKER',
              },
            ],
          }),
        }),
      })
      .mockReturnValue({
        from: () => ({
          where: async () => [],
        }),
      });

    const res = await request(app)
      .get('/api/v1/privacy/export')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.account.email).toBe('resident.dpdp@dormio.in');
    expect(res.body.account.passwordHash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('SECRET_HASH_MUST_NEVER_LEAK');
  });

  it('POST /api/v1/privacy/delete-request anonymizes PII and logs audit trail inside transaction', async () => {
    const updatePayloads = [];
    vi.spyOn(db, 'transaction').mockImplementationOnce(async (cb) =>
      cb({
        insert: () => ({
          values: (vals) => ({
            returning: async () => [{ id: 'del-1', ...vals }],
          }),
        }),
        update: () => ({
          set: (vals) => {
            updatePayloads.push(vals);
            return { where: async () => null };
          },
        }),
        delete: () => ({
          where: async () => null,
        }),
      })
    );

    const res = await request(app)
      .post('/api/v1/privacy/delete-request')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reason: 'Course finished and vacating', confirmPhrase: 'ERASE MY DATA' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(updatePayloads[0].status).toBe('ERASED');
    expect(updatePayloads[0].passwordHash).toBeNull();
    expect(updatePayloads[0].email).toContain('@erased.dormio.invalid');
  });

  it('computes exact DPDP retention cutoffs and executes retention cleanup idempotently', async () => {
    const refNow = new Date('2026-12-04T00:00:00Z');
    const cctvCutoff = computeRetentionCutoff(RETENTION_POLICY_DAYS.cctvSnapshots, refNow);
    expect(cctvCutoff.toISOString()).toBe('2026-11-27T00:00:00.000Z');

    vi.spyOn(db, 'delete').mockReturnValue({
      where: async () => ({ rowCount: 3 }),
    });
    const sweep = await runRetentionCleanup(refNow);
    expect(sweep.deletedCounts.gateEvents).toBe(3);
    expect(sweep.deletedCounts.aiConversations).toBe(3);
  });

  it('blocks non-admins from triggering retention cleanup manually', async () => {
    const res = await request(app)
      .post('/api/v1/privacy/retention/run')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });
});
