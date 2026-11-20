import { db } from '../../infra/db.js';
import {
  cameras,
  edgePairingTokens,
  cctvViewAuditLogs,
  properties,
} from '../../db/schema/index.js';
import { eq, and, desc, isNull } from 'drizzle-orm';
import crypto from 'crypto';
import { env } from '../../config/env.js';
import pino from 'pino';

const logger = pino({ name: 'cctv-service' });
const STREAM_SECRET = env.JWT_SECRET || 'dormio-secret-signing-key-for-gate-tokens-32b';
const STREAM_TOKEN_TTL_SECONDS = 300; // 5 minutes

export const cctvService = {
  // ==========================================
  // Task 10.6: Camera Registry & Feature Flag
  // ==========================================

  async checkCctvEnabled(propertyId) {
    const [property] = await db
      .select({ id: properties.id, features: properties.features })
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1);

    if (!property) {
      throw new Error('Property not found');
    }

    const features = property.features || {};
    return !!features.cctv;
  },

  async enableCctvFeature(propertyId, isEnabled = true) {
    const [property] = await db
      .select({ id: properties.id, features: properties.features })
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1);

    if (!property) throw new Error('Property not found');

    const updatedFeatures = {
      ...(property.features || {}),
      cctv: isEnabled,
    };

    await db
      .update(properties)
      .set({ features: updatedFeatures, updatedAt: new Date() })
      .where(eq(properties.id, propertyId));

    return { propertyId, cctvEnabled: isEnabled };
  },

  async createCamera(propertyId, data) {
    const [camera] = await db
      .insert(cameras)
      .values({
        propertyId,
        name: data.name,
        location: data.location,
        rtspPath: data.rtspPath,
        webrtcStreamName: data.webrtcStreamName,
        isOnline: true,
        lastHeartbeatAt: new Date(),
        status: 'ACTIVE',
      })
      .returning();

    // Auto-enable cctv feature flag on property if not already set
    await this.enableCctvFeature(propertyId, true);

    return camera;
  },

  async getCameras(propertyId) {
    const list = await db
      .select()
      .from(cameras)
      .where(eq(cameras.propertyId, propertyId))
      .orderBy(cameras.name);

    return list;
  },

  async getCameraById(cameraId) {
    const [camera] = await db.select().from(cameras).where(eq(cameras.id, cameraId)).limit(1);
    if (!camera) throw new Error('Camera not found');
    return camera;
  },

  async updateCamera(cameraId, data) {
    const [updated] = await db
      .update(cameras)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(cameras.id, cameraId))
      .returning();

    if (!updated) throw new Error('Camera not found');
    return updated;
  },

  async deleteCamera(cameraId) {
    const [deleted] = await db.delete(cameras).where(eq(cameras.id, cameraId)).returning();
    if (!deleted) throw new Error('Camera not found');
    return deleted;
  },

  // ==========================================
  // Task 10.7: Edge Connector Pairing
  // ==========================================

  async generatePairingToken(propertyId) {
    const token = `DRM-EDGE-${crypto.randomBytes(16).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const [record] = await db
      .insert(edgePairingTokens)
      .values({
        propertyId,
        token,
        expiresAt,
        status: 'PENDING',
      })
      .returning();

    return record;
  },

  async pairEdgeConnector(data) {
    const { token, connectorVersion = '1.0.0', connectorIp } = data;

    const [pairing] = await db
      .select()
      .from(edgePairingTokens)
      .where(eq(edgePairingTokens.token, token.trim()))
      .limit(1);

    if (!pairing) {
      throw new Error('Invalid pairing token');
    }

    if (pairing.status !== 'PENDING' || new Date() > new Date(pairing.expiresAt)) {
      throw new Error('Pairing token has expired or was already used');
    }

    const now = new Date();
    const [updated] = await db
      .update(edgePairingTokens)
      .set({
        status: 'PAIRED',
        pairedAt: now,
        connectorVersion,
        connectorIp: connectorIp || null,
      })
      .where(eq(edgePairingTokens.id, pairing.id))
      .returning();

    return {
      success: true,
      propertyId: updated.propertyId,
      message: 'Edge connector paired successfully',
    };
  },

  // ==========================================
  // Task 10.7: Signed Short-Lived Stream URLs & View Audit Log
  // ==========================================

  async generateSignedStreamUrl(cameraId, userId, userRole, ipAddress, userAgent) {
    const camera = await this.getCameraById(cameraId);

    // Verify authorized role
    const authorizedRoles = ['OWNER', 'MANAGER', 'WARDEN', 'GUARD', 'ADMIN', 'PLATFORM_ADMIN'];
    const cleanRole = (userRole || '').replace(/^(ORG_|PROP_)/, '');

    if (!authorizedRoles.includes(cleanRole) && !authorizedRoles.includes(userRole)) {
      throw new Error(
        'Unauthorized: CCTV feeds are accessible only to security staff and managers'
      );
    }

    const expiresAt = Math.floor(Date.now() / 1000) + STREAM_TOKEN_TTL_SECONDS;
    const payload = `${camera.id}:${userId}:${expiresAt}`;
    const hmac = crypto.createHmac('sha256', STREAM_SECRET);
    hmac.update(payload);
    const signature = hmac.digest('hex');

    const streamToken = Buffer.from(
      JSON.stringify({
        cameraId: camera.id,
        webrtcStream: camera.webrtcStreamName,
        userId,
        expiresAt,
        sig: signature,
      })
    ).toString('base64url');

    // Record view in audit log
    const now = new Date();
    const [auditLog] = await db
      .insert(cctvViewAuditLogs)
      .values({
        propertyId: camera.propertyId,
        cameraId: camera.id,
        viewerUserId: userId,
        viewerRole: cleanRole || userRole,
        startedAt: now,
        durationSeconds: 0,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
      })
      .returning();

    const signedUrl = `/api/v1/cctv/stream/${camera.id}?token=${streamToken}`;

    return {
      cameraId: camera.id,
      cameraName: camera.name,
      location: camera.location,
      webrtcStreamName: camera.webrtcStreamName,
      signedUrl,
      streamToken,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
      expiresInSeconds: STREAM_TOKEN_TTL_SECONDS,
      auditLogId: auditLog.id,
    };
  },

  async getViewAuditLogs(propertyId, query = {}) {
    const limit = Math.min(Number(query.limit) || 20, 100);
    const logs = await db
      .select({
        id: cctvViewAuditLogs.id,
        cameraId: cctvViewAuditLogs.cameraId,
        viewerUserId: cctvViewAuditLogs.viewerUserId,
        viewerRole: cctvViewAuditLogs.viewerRole,
        startedAt: cctvViewAuditLogs.startedAt,
        ipAddress: cctvViewAuditLogs.ipAddress,
      })
      .from(cctvViewAuditLogs)
      .where(eq(cctvViewAuditLogs.propertyId, propertyId))
      .orderBy(desc(cctvViewAuditLogs.startedAt))
      .limit(limit);

    return logs;
  },
};
