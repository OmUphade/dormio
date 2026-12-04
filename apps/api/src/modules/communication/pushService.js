/**
 * @file pushService.js - Web Push (VAPID) Subscription Manager & Emergency Broadcast Service
 */

import { createRequire } from 'node:module';
import { eq, and } from 'drizzle-orm';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

export const pushTransport = {
  sendNotification: (subscription, payload, options) =>
    webpush.sendNotification(subscription, payload, options),
};
import { db } from '../../infra/db.js';
import { pushSubscriptions } from '../../db/schema/communication.js';
import { env } from '../../config/env.js';
import { logger } from '../../infra/logger.js';

let activeVapidKeys = null;

function ensureVapidConfigured() {
  if (activeVapidKeys) return activeVapidKeys;

  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
    activeVapidKeys = {
      publicKey: env.VAPID_PUBLIC_KEY,
      privateKey: env.VAPID_PRIVATE_KEY,
      subject: env.VAPID_SUBJECT || 'mailto:support@dormio.in',
    };
  } else {
    // Ephemeral dev/test VAPID keypair fallback when env vars aren't populated yet
    const generated = webpush.generateVAPIDKeys();
    activeVapidKeys = {
      publicKey: generated.publicKey,
      privateKey: generated.privateKey,
      subject: env.VAPID_SUBJECT || 'mailto:support@dormio.in',
    };
  }

  webpush.setVapidDetails(
    activeVapidKeys.subject,
    activeVapidKeys.publicKey,
    activeVapidKeys.privateKey
  );
  return activeVapidKeys;
}

export const pushService = {
  getPublicKey() {
    return ensureVapidConfigured().publicKey;
  },

  /**
   * Register or reactivate a Web Push subscription for an authenticated user
   */
  async subscribe(userId, { subscription, propertyId = null, userAgent = '' }) {
    const [existing] = await db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, subscription.endpoint))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(pushSubscriptions)
        .set({
          userId,
          propertyId: propertyId || existing.propertyId,
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
          userAgent,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(pushSubscriptions.id, existing.id))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(pushSubscriptions)
      .values({
        userId,
        propertyId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        userAgent,
        isActive: true,
      })
      .returning();

    return created;
  },

  /**
   * Unsubscribe endpoint owned by userId
   */
  async unsubscribe(userId, endpoint) {
    const [updated] = await db
      .update(pushSubscriptions)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)))
      .returning();
    return { unsubscribed: !!updated };
  },

  /**
   * Dispatch encrypted Web Push notification to all active devices of a user
   */
  async sendToUser(userId, payload) {
    ensureVapidConfigured();
    const subs = await db
      .select()
      .from(pushSubscriptions)
      .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.isActive, true)));

    return this._dispatchBatch(subs, payload, { urgency: payload.isEmergency ? 'high' : 'normal' });
  },

  /**
   * Broadcast high-urgency Web Push emergency alert to all property subscribers
   */
  async broadcastEmergencyPush(propertyId, alert) {
    ensureVapidConfigured();
    const subs = await db
      .select()
      .from(pushSubscriptions)
      .where(
        and(eq(pushSubscriptions.propertyId, propertyId), eq(pushSubscriptions.isActive, true))
      );

    return this._dispatchBatch(
      subs,
      {
        title: `URGENT: ${alert.title}`,
        body: alert.message,
        url: '/stay/notices',
        tag: `emergency-${alert.id}`,
        isEmergency: true,
        requireInteraction: true,
      },
      { urgency: 'high', TTL: 86400 }
    );
  },

  async _dispatchBatch(subs, payload, options = {}) {
    let sent = 0;
    let failed = 0;
    const jsonPayload = JSON.stringify(payload);

    for (const sub of subs) {
      try {
        await pushTransport.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          jsonPayload,
          options
        );
        sent++;
      } catch (err) {
        failed++;
        logger.warn({ statusCode: err.statusCode, subId: sub.id }, 'Web Push delivery failed');
        if (err.statusCode === 404 || err.statusCode === 410) {
          await db
            .update(pushSubscriptions)
            .set({ isActive: false, updatedAt: new Date() })
            .where(eq(pushSubscriptions.id, sub.id))
            .catch(() => null);
        }
      }
    }

    return { attempted: subs.length, sent, failed };
  },
};
