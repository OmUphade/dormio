import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { securityService } from '../src/modules/security/service.js';
import { cctvService } from '../src/modules/cctv/service.js';
import {
  GateScanRequestSchema,
  GateManualScanRequestSchema,
  UpdateCurfewConfigSchema,
  VerifyVisitorPassSchema,
  CreateWalkInVisitorSchema,
  CreateCameraSchema,
  UpdateCameraSchema,
  PairEdgeConnectorSchema,
  CreateIncidentSchema,
  UpdateIncidentStatusSchema,
} from '@dormio/shared';

describe('Phase 10: Security, Gate Entry/Exit & CCTV Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockStayId = '22222222-2222-4222-a222-222222222222';
  const mockUserId = '88888888-8888-4888-a888-888888888888';
  const mockGuardId = '99999999-9999-4999-a999-999999999999';
  const mockCameraId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
  const mockIncidentId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // --- Task 10.1: Rotating Signed QR Gate Scans ---
  describe('10.1 Rotating Signed QR Pass & Scans', () => {
    it('validates GateScanRequestSchema correctly', () => {
      const valid = {
        scannedToken: 'DRM-TOKEN-ENCRYPTED-PAYLOAD-VALID-XYZ',
        direction: 'ENTRY',
        idempotencyKey: 'idemp-gate-scan-001',
      };
      expect(GateScanRequestSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        scannedToken: 'short',
        direction: 'INVALID_DIR',
      };
      expect(GateScanRequestSchema.safeParse(invalid).success).toBe(false);
    });

    it('generates a 60-second rotating signed pass token for an active resident', async () => {
      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([
                  {
                    id: mockStayId,
                    propertyId: mockPropertyId,
                    status: 'ACTIVE',
                    roomId: 'room-1',
                  },
                ]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([{ fullName: 'Rahul Sharma' }]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([{ roomNumber: '204' }]),
            }),
          }),
        });

      const pass = await securityService.generateResidentPassToken(mockUserId);
      expect(pass.token).toBeDefined();
      expect(pass.secondsRemaining).toBe(60);
      expect(pass.residentName).toBe('Rahul Sharma');
      expect(pass.roomNumber).toBe('204');

      // Verify the generated token
      const verification = securityService.verifyPassToken(pass.token);
      expect(verification.valid).toBe(true);
      expect(verification.data.userId).toBe(mockUserId);
      expect(verification.data.stayId).toBe(mockStayId);
      expect(verification.data.roomNumber).toBe('204');
    });

    it('rejects tampered or forged QR tokens', () => {
      const forgedToken = Buffer.from(
        JSON.stringify({
          stayId: mockStayId,
          propertyId: mockPropertyId,
          userId: mockUserId,
          issuedAt: Math.floor(Date.now() / 1000),
          expiresAt: Math.floor(Date.now() / 1000) + 60,
          sig: 'forged_fake_signature',
        })
      ).toString('base64url');

      const verification = securityService.verifyPassToken(forgedToken);
      expect(verification.valid).toBe(false);
      expect(verification.reason).toBe('INVALID_SIGNATURE');
    });

    it('handles duplicate submission via idempotencyKey', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: 'evt-cached',
                  propertyId: mockPropertyId,
                  status: 'APPROVED',
                  direction: 'ENTRY',
                  idempotencyKey: 'idemp-cached-001',
                },
              ]),
          }),
        }),
      });

      const res = await securityService.scanPass(mockGuardId, mockPropertyId, {
        scannedToken: 'dummy-token',
        direction: 'ENTRY',
        idempotencyKey: 'idemp-cached-001',
      });

      expect(res.isDuplicateSubmission).toBe(true);
      expect(res.id).toBe('evt-cached');
    });

    it('prevents anti-passback / rapid duplicate scan in same direction', async () => {
      // 1. Valid token
      const validToken = Buffer.from(
        JSON.stringify({
          stayId: mockStayId,
          propertyId: mockPropertyId,
          userId: mockUserId,
          userName: 'Rahul Sharma',
          roomNumber: '204',
          issuedAt: Math.floor(Date.now() / 1000),
          expiresAt: Math.floor(Date.now() / 1000) + 60,
          sig: 'valid_placeholder',
        })
      ).toString('base64url');

      vi.spyOn(securityService, 'verifyPassToken').mockReturnValueOnce({
        valid: true,
        data: {
          stayId: mockStayId,
          propertyId: mockPropertyId,
          userId: mockUserId,
          userName: 'Rahul Sharma',
          roomNumber: '204',
          issuedAt: Math.floor(Date.now() / 1000),
          expiresAt: Math.floor(Date.now() / 1000) + 60,
        },
      });

      // Stay check
      vi.spyOn(db, 'select')
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([
                  { id: mockStayId, status: 'ACTIVE', emergencyContactPhone: '9876543210' },
                ]),
            }),
          }),
        })
        // Last scan was 10 seconds ago with ENTRY
        .mockReturnValueOnce({
          from: () => ({
            where: () => ({
              orderBy: () => ({
                limit: () =>
                  Promise.resolve([
                    {
                      id: 'last-scan-1',
                      propertyId: mockPropertyId,
                      direction: 'ENTRY',
                      status: 'APPROVED',
                      scannedAt: new Date(Date.now() - 10000), // 10s ago
                    },
                  ]),
              }),
            }),
          }),
        });

      const res = await securityService.scanPass(mockGuardId, mockPropertyId, {
        scannedToken: validToken,
        direction: 'ENTRY',
      });

      expect(res.isRecentDuplicate).toBe(true);
      expect(res.reason).toContain('Duplicate ENTRY scan');
    });
  });

  // --- Task 10.2: Curfew Rules & Late-Entry Handling ---
  describe('10.2 Curfew Rules & Late Flags', () => {
    it('validates UpdateCurfewConfigSchema correctly', () => {
      const valid = {
        curfewTime: '22:30',
        morningUnlockTime: '06:00',
        graceMinutes: 20,
        lateAction: 'FLAG_LATE',
        notifyGuardianOnExit: true,
        notifyGuardianOnLate: true,
        isEnabled: true,
      };
      expect(UpdateCurfewConfigSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        curfewTime: '10 PM', // invalid format
      };
      expect(UpdateCurfewConfigSchema.safeParse(invalid).success).toBe(false);
    });

    it('denies gate entry and marks BLOCKED when resident stay is inactive or blocked', async () => {
      vi.spyOn(securityService, 'verifyPassToken').mockReturnValueOnce({
        valid: true,
        data: {
          stayId: mockStayId,
          propertyId: mockPropertyId,
          userId: mockUserId,
          userName: 'Suspended Resident',
          roomNumber: '101',
        },
      });

      // Stay check returns SUSPENDED
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([{ id: mockStayId, status: 'SUSPENDED' }]),
          }),
        }),
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'gate-evt-blocked', ...vals }]),
        }),
      });

      const res = await securityService.scanPass(mockGuardId, mockPropertyId, {
        scannedToken: 'dummy-token',
        direction: 'ENTRY',
      });

      expect(res.verdict).toBe('BLOCKED');
      expect(res.status).toBe('BLOCKED');
      expect(res.reason).toContain('Report to warden');
    });

    it('upserts and retrieves curfew configuration', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: 'curfew-1',
                  propertyId: mockPropertyId,
                  curfewTime: '22:00',
                  graceMinutes: 15,
                  lateAction: 'FLAG_LATE',
                  isEnabled: true,
                },
              ]),
          }),
        }),
      });

      const config = await securityService.getCurfewConfig(mockPropertyId);
      expect(config.curfewTime).toBe('22:00');
      expect(config.graceMinutes).toBe(15);
    });
  });

  // --- Task 10.3: Visitor Management at Gate ---
  describe('10.3 Visitor Management at Gate', () => {
    it('validates VerifyVisitorPassSchema and CreateWalkInVisitorSchema', () => {
      const validPass = {
        passCode: 'VIS-9988',
        direction: 'ENTRY',
      };
      expect(VerifyVisitorPassSchema.safeParse(validPass).success).toBe(true);

      const validWalkIn = {
        propertyId: mockPropertyId,
        visitorName: 'Rajesh Khanna',
        visitorPhone: '9876543210',
        purpose: 'Parent visiting resident',
        idProofType: 'AADHAAR',
      };
      expect(CreateWalkInVisitorSchema.safeParse(validWalkIn).success).toBe(true);
    });

    it('verifies pre-registered visitor pass code and marks CHECKED_IN', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: 'vis-pre-1',
                  propertyId: mockPropertyId,
                  passCode: 'VIS-8888',
                  visitorName: 'Anita Gupta',
                  visitorPhone: '9876543210',
                  purpose: 'Meeting sister in Room 204',
                  status: 'PRE_REGISTERED',
                  residentUserId: mockUserId,
                  stayId: mockStayId,
                },
              ]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => Promise.resolve([]),
        }),
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'gate-evt-vis', ...vals }]),
        }),
      });

      const res = await securityService.verifyVisitorPass(mockGuardId, mockPropertyId, {
        passCode: 'VIS-8888',
        direction: 'ENTRY',
      });

      expect(res.verdict).toBe('APPROVED');
      expect(res.visitorName).toBe('Anita Gupta');
      expect(res.passType).toBe('VISITOR_PASS');
    });

    it('registers walk-in visitor with ID proof and logs check-in', async () => {
      vi.spyOn(db, 'insert')
        .mockReturnValueOnce({
          values: (vals) => ({
            returning: () => Promise.resolve([{ id: 'walk-1', ...vals }]),
          }),
        })
        .mockReturnValueOnce({
          values: () => ({
            returning: () => Promise.resolve([]),
          }),
        });

      const res = await securityService.registerWalkInVisitor(mockGuardId, mockPropertyId, {
        visitorName: 'Suresh Patel',
        visitorPhone: '9123456789',
        purpose: 'Laptop delivery',
        idProofType: 'DRIVING_LICENSE',
      });

      expect(res.id).toBe('walk-1');
      expect(res.visitorName).toBe('Suresh Patel');
      expect(res.status).toBe('CHECKED_IN');
    });

    it('checks out walk-in visitor upon departure', async () => {
      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: 'walk-1',
                  propertyId: mockPropertyId,
                  visitorName: 'Suresh Patel',
                  visitorPhone: '9123456789',
                  status: 'CHECKED_OUT',
                },
              ]),
          }),
        }),
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: () => ({
          returning: () => Promise.resolve([]),
        }),
      });

      const res = await securityService.checkoutWalkInVisitor(
        'walk-1',
        mockGuardId,
        mockPropertyId
      );
      expect(res.status).toBe('CHECKED_OUT');
    });
  });

  // --- Task 10.6: CCTV Feature Flag & Camera Registry ---
  describe('10.6 CCTV Feature Flag & Camera Registry', () => {
    it('validates CreateCameraSchema and UpdateCameraSchema', () => {
      const valid = {
        propertyId: mockPropertyId,
        name: 'Main Gate Cam 01',
        location: 'Ground Floor Main Entrance',
        rtspPath: 'rtsp://192.168.1.100:554/stream1',
        webrtcStreamName: 'cam-main-gate',
      };
      expect(CreateCameraSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        propertyId: 'bad-id',
        name: 'A',
      };
      expect(CreateCameraSchema.safeParse(invalid).success).toBe(false);
    });

    it('creates camera and automatically enables CCTV feature flag on property', async () => {
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: mockCameraId, ...vals }]),
        }),
      });

      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([{ id: mockPropertyId, features: {} }]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => Promise.resolve([]),
        }),
      });

      const cam = await cctvService.createCamera(mockPropertyId, {
        name: 'Mess Dining Hall',
        location: 'Block A Ground Floor',
        rtspPath: 'rtsp://192.168.1.102:554/ch1',
        webrtcStreamName: 'cam-mess-hall',
      });

      expect(cam.id).toBe(mockCameraId);
      expect(cam.name).toBe('Mess Dining Hall');
      expect(cam.isOnline).toBe(true);
    });

    it('retrieves camera list for property', async () => {
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            orderBy: () =>
              Promise.resolve([
                { id: 'cam-1', name: 'Gate 1' },
                { id: 'cam-2', name: 'Corridor 2' },
              ]),
          }),
        }),
      });

      const list = await cctvService.getCameras(mockPropertyId);
      expect(list.length).toBe(2);
      expect(list[0].name).toBe('Gate 1');
    });
  });

  // --- Task 10.7: Edge Connector Pairing & Signed Live View URLs ---
  describe('10.7 Edge Connector Pairing & Signed Stream URLs', () => {
    it('validates PairEdgeConnectorSchema', () => {
      const valid = {
        token: 'DRM-EDGE-ABC12345678901234567',
        connectorVersion: '1.2.0',
      };
      expect(PairEdgeConnectorSchema.safeParse(valid).success).toBe(true);
    });

    it('generates pairing token with 24-hour expiration', async () => {
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'pair-1', ...vals }]),
        }),
      });

      const tokenRec = await cctvService.generatePairingToken(mockPropertyId);
      expect(tokenRec.token).toContain('DRM-EDGE-');
      expect(tokenRec.status).toBe('PENDING');
    });

    it('pairs edge connector successfully and activates credentials', async () => {
      const futureDate = new Date(Date.now() + 3600000);
      vi.spyOn(db, 'select').mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  id: 'pair-rec-1',
                  propertyId: mockPropertyId,
                  token: 'DRM-EDGE-PAIR-TOKEN-123',
                  status: 'PENDING',
                  expiresAt: futureDate,
                },
              ]),
          }),
        }),
      });

      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: () => ({
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  id: 'pair-rec-1',
                  propertyId: mockPropertyId,
                  status: 'PAIRED',
                },
              ]),
          }),
        }),
      });

      const result = await cctvService.pairEdgeConnector({
        token: 'DRM-EDGE-PAIR-TOKEN-123',
        connectorVersion: '1.0.0',
      });

      expect(result.success).toBe(true);
      expect(result.propertyId).toBe(mockPropertyId);
    });

    it('generates signed short-lived stream URL for authorized guard/warden role and logs view audit', async () => {
      vi.spyOn(cctvService, 'getCameraById').mockResolvedValueOnce({
        id: mockCameraId,
        propertyId: mockPropertyId,
        name: 'Gate Cam',
        location: 'Entrance',
        webrtcStreamName: 'cam-gate',
      });

      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: 'audit-log-1', ...vals }]),
        }),
      });

      const stream = await cctvService.generateSignedStreamUrl(
        mockCameraId,
        mockGuardId,
        'GUARD',
        '127.0.0.1',
        'Mozilla/5.0'
      );

      expect(stream.signedUrl).toContain(`/api/v1/cctv/stream/${mockCameraId}?token=`);
      expect(stream.expiresInSeconds).toBe(300);
      expect(stream.auditLogId).toBe('audit-log-1');
    });

    it('rejects unauthorized roles (SEEKER / RESIDENT) from accessing live CCTV streams', async () => {
      vi.spyOn(cctvService, 'getCameraById').mockResolvedValueOnce({
        id: mockCameraId,
        propertyId: mockPropertyId,
        name: 'Gate Cam',
      });

      await expect(
        cctvService.generateSignedStreamUrl(mockCameraId, mockUserId, 'RESIDENT', '127.0.0.1')
      ).rejects.toThrow('Unauthorized: CCTV feeds are accessible only to security staff');
    });
  });

  // --- Task 10.9: Incidents & Theft Reporting ---
  describe('10.9 Incidents & Theft Reporting', () => {
    it('validates CreateIncidentSchema and UpdateIncidentStatusSchema', () => {
      const valid = {
        propertyId: mockPropertyId,
        title: 'Bicycle stolen from Block B parking',
        description: 'Black mountain bicycle missing between 4 PM and 7 PM from cycle stand.',
        category: 'THEFT',
        severity: 'HIGH',
        occurredAt: new Date().toISOString(),
        location: 'Block B Cycle Stand',
      };
      expect(CreateIncidentSchema.safeParse(valid).success).toBe(true);

      const validUpdate = {
        status: 'RESOLVED',
        resolutionNotes: 'Bicycle located in basement rack; owner retrieved it.',
      };
      expect(UpdateIncidentStatusSchema.safeParse(validUpdate).success).toBe(true);
    });

    it('reports a new security incident with evidence links', async () => {
      vi.spyOn(db, 'insert').mockReturnValueOnce({
        values: (vals) => ({
          returning: () => Promise.resolve([{ id: mockIncidentId, ...vals }]),
        }),
      });

      const inc = await securityService.createIncident(mockPropertyId, mockUserId, {
        title: 'Broken window in corridor',
        description: 'Corridor window shattered by storm wind.',
        category: 'DAMAGE',
        severity: 'MEDIUM',
        occurredAt: new Date().toISOString(),
        location: '2nd Floor Corridor',
        evidenceUrls: ['https://example.com/photo1.webp'],
        linkedCameraId: mockCameraId,
      });

      expect(inc.id).toBe(mockIncidentId);
      expect(inc.title).toBe('Broken window in corridor');
      expect(inc.status).toBe('REPORTED');
      expect(inc.linkedCameraId).toBe(mockCameraId);
    });

    it('updates incident status to RESOLVED with notes', async () => {
      vi.spyOn(db, 'update').mockReturnValueOnce({
        set: (vals) => ({
          where: () => ({
            returning: () => Promise.resolve([{ id: mockIncidentId, ...vals }]),
          }),
        }),
      });

      const updated = await securityService.updateIncidentStatus(mockIncidentId, mockGuardId, {
        status: 'RESOLVED',
        resolutionNotes: 'Maintenance team replaced window glass panel.',
      });

      expect(updated.status).toBe('RESOLVED');
      expect(updated.resolutionNotes).toContain('replaced window');
      expect(updated.resolvedBy).toBe(mockGuardId);
    });
  });
});
