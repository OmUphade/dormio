/**
 * @file analytics-and-reports.test.js - Unit & API integration tests for Phase 12 Dashboards, Analytics & Exports
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { db } from '../src/infra/db.js';
import { signAccessToken } from '../src/modules/auth/tokens.js';
import { ReportExportType, ExportFormat } from '@dormio/shared';

describe('Phase 12: Dashboards, Analytics & Report Exports Suite', () => {
  const app = createApp();

  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockOwnerId = 'usr-owner-123';
  const mockWardenId = 'usr-warden-123';
  const mockAdminId = 'usr-admin-123';
  const mockGuardianId = 'usr-guardian-123';

  let ownerToken;
  let wardenToken;
  let adminToken;
  let guardianToken;

  beforeEach(async () => {
    vi.restoreAllMocks();

    ownerToken = await signAccessToken({
      sub: mockOwnerId,
      role: 'PROPERTY_MANAGER',
      email: 'owner@dormio.in',
      propertyId: mockPropertyId,
    });

    wardenToken = await signAccessToken({
      sub: mockWardenId,
      role: 'WARDEN',
      email: 'warden@dormio.in',
      propertyId: mockPropertyId,
    });

    adminToken = await signAccessToken({
      sub: mockAdminId,
      role: 'PLATFORM_ADMIN',
      email: 'admin@dormio.in',
    });

    guardianToken = await signAccessToken({
      sub: mockGuardianId,
      role: 'GUARDIAN',
      email: 'guardian@dormio.in',
      propertyId: mockPropertyId,
    });
  });

  describe('12.1 Owner Dashboard API', () => {
    it('GET /api/v1/analytics/owner returns comprehensive occupancy, financial, and action queue metrics', async () => {
      // Mock beds query
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [
            { id: 'b1', status: 'OCCUPIED' },
            { id: 'b2', status: 'OCCUPIED' },
            { id: 'b3', status: 'AVAILABLE' },
          ],
        }),
      }));

      // Mock invoices query
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [
            { id: 'inv1', status: 'PAID', amountPaidPaise: 850000, totalAmountPaise: 850000 },
            {
              id: 'inv2',
              status: 'UNPAID',
              amountPaidPaise: 0,
              totalAmountPaise: 900000,
              dueDate: '2026-11-01',
            },
          ],
        }),
      }));

      // Mock pending payments
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              limit: async () => [
                {
                  id: 'pay-1',
                  invoiceId: 'inv-2',
                  amountPaise: 900000,
                  upiUtr: '123456789012',
                  submittedAt: new Date(),
                  userId: 'usr-res-1',
                },
              ],
            }),
          }),
        }),
      }));

      // Mock leads
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [
            { id: 'l1', status: 'NEW' },
            { id: 'l2', status: 'CONTACTED' },
          ],
        }),
      }));

      // Mock complaints
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            orderBy: async () => [
              {
                id: 'c1',
                title: 'Water leak',
                category: 'PLUMBING',
                priority: 'URGENT',
                status: 'OPEN',
                slaHours: 12,
                createdAt: new Date(),
              },
            ],
          }),
        }),
      }));

      // Mock rooms breakdown
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [
            { id: 'r1', sharingType: 'DOUBLE', totalBeds: 2, availableBeds: 0 },
            { id: 'r2', sharingType: 'SINGLE', totalBeds: 1, availableBeds: 1 },
          ],
        }),
      }));

      const res = await request(app)
        .get(`/api/v1/analytics/owner?propertyId=${mockPropertyId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('x-property-role', 'OWNER');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('kpis');
      expect(res.body.kpis.totalBeds).toBe(3);
      expect(res.body.kpis.occupiedBeds).toBe(2);
      expect(res.body.kpis.vacantBeds).toBe(1);
      expect(res.body.kpis.occupancyRate).toBe(67);
      expect(res.body.kpis.monthlyRentCollectedPaise).toBe(850000);
      expect(res.body.kpis.newLeadsCount).toBe(1);
      expect(res.body.actionQueue.pendingUtrPayments).toHaveLength(1);
      expect(res.body.actionQueue.urgentComplaints).toHaveLength(1);
      expect(res.body.roomTypeBreakdown).toBeInstanceOf(Array);
      expect(res.body.revenueTrend).toHaveLength(6);
    });
  });

  describe('12.2 Warden / Manager Dashboard API', () => {
    it('GET /api/v1/analytics/warden returns live curfew status, SLA countdowns, and active outpasses', async () => {
      // Mock active stays
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [
            { id: 's1', userId: 'u1', status: 'ACTIVE' },
            { id: 's2', userId: 'u2', status: 'ACTIVE' },
          ],
        }),
      }));

      // Mock gate events
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              limit: async () => [
                {
                  id: 'ge1',
                  curfewBreached: true,
                  minutesLate: 35,
                  direction: 'IN',
                  createdAt: new Date(),
                },
                {
                  id: 'ge2',
                  curfewBreached: false,
                  minutesLate: 0,
                  direction: 'OUT',
                  createdAt: new Date(),
                },
              ],
            }),
          }),
        }),
      }));

      // Mock active complaints for SLA
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            orderBy: async () => [
              {
                id: 'comp-1',
                title: 'No power in room',
                category: 'ELECTRICAL',
                priority: 'URGENT',
                status: 'OPEN',
                slaHours: 4,
                createdAt: new Date(),
              },
            ],
          }),
        }),
      }));

      // Mock active outpasses
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              limit: async () => [
                {
                  id: 'out-1',
                  destination: 'Home Visit',
                  status: 'PENDING_WARDEN',
                  guardianStatus: 'APPROVED',
                  createdAt: new Date(),
                },
              ],
            }),
          }),
        }),
      }));

      // Mock curfew rule
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [{ curfewTime: '22:30' }],
          }),
        }),
      }));

      const res = await request(app)
        .get(`/api/v1/analytics/warden?propertyId=${mockPropertyId}`)
        .set('Authorization', `Bearer ${wardenToken}`)
        .set('x-property-role', 'WARDEN');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('securityPulse');
      expect(res.body.securityPulse.totalResidents).toBe(2);
      expect(res.body.securityPulse.lateCurfewBreaches).toBe(1);
      expect(res.body.securityPulse.curfewTime).toBe('22:30');
      expect(res.body.slaQueue).toHaveLength(1);
      expect(res.body.slaQueue[0]).toHaveProperty('slaRemainingHours');
      expect(res.body.activeOutpasses).toHaveLength(1);
    });
  });

  describe('12.3 Institution Campus Dashboard API', () => {
    it('GET /api/v1/analytics/institution returns campus hostel wings, department quotas, and mess metrics', async () => {
      // Mock properties query for campus
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [
            { id: 'w1', name: 'Boys Wing A', genderPolicy: 'MALE' },
            { id: 'w2', name: 'Girls Wing B', genderPolicy: 'FEMALE' },
          ],
        }),
      }));

      // Mock beds for wing 1
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [
            { id: 'b1', status: 'OCCUPIED' },
            { id: 'b2', status: 'OCCUPIED' },
          ],
        }),
      }));

      // Mock beds for wing 2
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [
            { id: 'b3', status: 'OCCUPIED' },
            { id: 'b4', status: 'AVAILABLE' },
          ],
        }),
      }));

      const res = await request(app)
        .get('/api/v1/analytics/institution?institutionId=inst-mit-pune')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('campusRollup');
      expect(res.body.campusRollup.totalWings).toBe(2);
      expect(res.body.campusRollup.totalCapacity).toBe(4);
      expect(res.body.campusRollup.totalHoused).toBe(3);
      expect(res.body.campusRollup.overallOccupancy).toBe(75);
      expect(res.body.wings).toHaveLength(2);
      expect(res.body.departmentDistribution).toBeInstanceOf(Array);
    });
  });

  describe('12.4 Platform Admin Dashboard API', () => {
    it('GET /api/v1/analytics/platform-admin returns network GMV, verification funnel, and regional distribution', async () => {
      // Mock all properties
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: async () => [
          { id: 'p1', kycStatus: 'APPROVED' },
          { id: 'p2', kycStatus: 'PENDING' },
          { id: 'p3', kycStatus: 'APPROVED' },
        ],
      }));

      // Mock beds
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: async () => [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }, { id: 'b4' }],
      }));

      // Mock paid invoices GMV
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: async () => [{ amount: 5000000 }, { amount: 3500000 }],
        }),
      }));

      // Mock open moderation reports
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              limit: async () => [
                { id: 'rep-1', targetType: 'LISTING', reason: 'SPAM', status: 'PENDING' },
              ],
            }),
          }),
        }),
      }));

      const res = await request(app)
        .get('/api/v1/analytics/platform-admin')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('platformLiquidity');
      expect(res.body.platformLiquidity.totalProperties).toBe(3);
      expect(res.body.platformLiquidity.verifiedProperties).toBe(2);
      expect(res.body.platformLiquidity.thirtyDayGmvPaise).toBe(8500000);
      expect(res.body.verificationFunnel.pendingKycCount).toBe(1);
      expect(res.body.moderationDesk.openReportsCount).toBe(1);
      expect(res.body.regionalDistribution).toHaveLength(3);
    });
  });

  describe('12.5 Guardian Portal API', () => {
    it('GET /api/v1/analytics/guardian returns ward profile, gate timeline, and outpass approvals', async () => {
      // Mock pending outpass
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              limit: async () => [
                {
                  id: 'out-guard-1',
                  destination: 'Family Wedding',
                  status: 'PENDING_GUARDIAN',
                  departureTime: '2026-11-22T09:00:00Z',
                  returnTime: '2026-11-24T18:00:00Z',
                },
              ],
            }),
          }),
        }),
      }));

      // Mock gate logs
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          orderBy: () => ({
            limit: async () => [
              { id: 'gate-1', direction: 'IN', verdict: 'ALLOWED', createdAt: new Date() },
            ],
          }),
        }),
      }));

      // Mock invoices/receipts
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            orderBy: () => ({
              limit: async () => [
                {
                  id: 'inv-rec-1',
                  billingMonth: '2026-11',
                  amountPaidPaise: 850000,
                  updatedAt: new Date(),
                },
              ],
            }),
          }),
        }),
      }));

      const res = await request(app)
        .get('/api/v1/analytics/guardian')
        .set('Authorization', `Bearer ${guardianToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('ward');
      expect(res.body.ward.name).toBe('Aarav Sharma');
      expect(res.body.pendingOutpasses).toHaveLength(1);
      expect(res.body.gateLogs).toHaveLength(1);
      expect(res.body.feeReceipts).toHaveLength(1);
    });

    it('POST /api/v1/analytics/guardian/outpass-decision allows 1-tap consent sign-off', async () => {
      vi.spyOn(db, 'update').mockImplementationOnce(() => ({
        set: () => ({
          where: () => ({
            returning: async () => [
              {
                id: 'out-guard-1',
                status: 'PENDING_WARDEN',
                guardianStatus: 'APPROVED',
              },
            ],
          }),
        }),
      }));

      const res = await request(app)
        .post('/api/v1/analytics/guardian/outpass-decision')
        .set('Authorization', `Bearer ${guardianToken}`)
        .send({
          outpassId: '33333333-4444-5555-6666-777777777777',
          decision: 'APPROVED',
          note: 'Approved by father',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.outpass.guardianStatus).toBe('APPROVED');
    });
  });

  describe('12.6 Report Exports API (CSV & PDF)', () => {
    it('GET /api/v1/analytics/export?type=RENT_ROLL_DUES&format=CSV exports RFC-4180 CSV file', async () => {
      // Mock property name lookup
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [{ name: 'Stanza Living Hinjawadi' }],
          }),
        }),
      }));

      // Mock invoices query
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [
              { id: 'inv-1', totalAmountPaise: 850000, status: 'PAID', dueDate: '2026-11-05' },
              { id: 'inv-2', totalAmountPaise: 900000, status: 'OVERDUE', dueDate: '2026-11-01' },
            ],
          }),
        }),
      }));

      const res = await request(app)
        .get(
          `/api/v1/analytics/export?propertyId=${mockPropertyId}&type=${ReportExportType.RENT_ROLL_DUES}&format=${ExportFormat.CSV}`
        )
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('x-property-role', 'OWNER');

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.headers['content-disposition']).toContain('attachment; filename="rent-roll-dues-');
      expect(res.text).toContain(
        '"Resident Name","Room No","Bed","Monthly Rent (INR)","Invoice Status","Overdue Days","Last UTR","Due Date"'
      );
      expect(res.text).toContain('"Aarav Sharma","304","B","8500.00","PAID"');
    });

    it('GET /api/v1/analytics/export?type=OCCUPANCY_VACANCY&format=PDF exports printable HTML report', async () => {
      // Mock property lookup
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [{ name: 'Sarojini Girls Wing B' }],
          }),
        }),
      }));

      // Mock rooms query
      vi.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [
              { roomNumber: '101', sharingType: 'DOUBLE', totalBeds: 2, availableBeds: 0 },
              { roomNumber: '102', sharingType: 'SINGLE', totalBeds: 1, availableBeds: 1 },
            ],
          }),
        }),
      }));

      const res = await request(app)
        .get(
          `/api/v1/analytics/export?propertyId=${mockPropertyId}&type=${ReportExportType.OCCUPANCY_VACANCY}&format=${ExportFormat.PDF}`
        )
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('x-property-role', 'OWNER');

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.text).toContain('Bed Occupancy & Vacancy Report');
      expect(res.text).toContain('Sarojini Girls Wing B');
      expect(res.text).toContain('100%');
    });
  });
});
