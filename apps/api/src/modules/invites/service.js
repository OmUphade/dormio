import crypto from 'node:crypto';
import { eq, and, gt } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import {
  invites,
  propertyMembers,
  orgMembers,
  properties,
  organizations,
} from '../../db/schema/index.js';
import { hashToken } from '../auth/tokens.js';
import { sendInviteEmail } from '../../infra/mailer.js';

export class InvitesService {
  static async createInvite(inviterUser, { email, phone, role, propertyId, organizationId }) {
    if (!propertyId && !organizationId) {
      const error = new Error(
        'Either propertyId or organizationId must be provided for an invite.'
      );
      error.status = 400;
      throw error;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const [invite] = await db
      .insert(invites)
      .values({
        propertyId: propertyId || null,
        organizationId: organizationId || null,
        email: email.toLowerCase().trim(),
        phone: phone || null,
        role,
        tokenHash,
        invitedBy: inviterUser.id,
        expiresAt,
        status: 'PENDING',
      })
      .returning();

    // Fetch entity name for email
    let propertyName = null;
    let orgName = null;

    if (propertyId) {
      const [prop] = await db
        .select()
        .from(properties)
        .where(eq(properties.id, propertyId))
        .limit(1);
      propertyName = prop?.name;
    } else if (organizationId) {
      const [org] = await db
        .select()
        .from(organizations)
        .where(eq(organizations.id, organizationId))
        .limit(1);
      orgName = org?.name;
    }

    try {
      await sendInviteEmail({
        to: email,
        role,
        propertyName,
        orgName,
        token: rawToken,
      });
    } catch {
      // In tests/offline SMTP, allow creation
    }

    return {
      invite: {
        id: invite.id,
        email: invite.email,
        role: invite.role,
        expiresAt: invite.expiresAt,
        status: invite.status,
      },
      token: rawToken,
    };
  }

  static async getInvite(rawToken) {
    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const [invite] = await db
      .select()
      .from(invites)
      .where(
        and(
          eq(invites.tokenHash, tokenHash),
          eq(invites.status, 'PENDING'),
          gt(invites.expiresAt, now)
        )
      )
      .limit(1);

    if (!invite) {
      const error = new Error('Invite not found or has expired.');
      error.status = 404;
      throw error;
    }

    let entityName = 'Dormio Workspace';
    if (invite.propertyId) {
      const [prop] = await db
        .select()
        .from(properties)
        .where(eq(properties.id, invite.propertyId))
        .limit(1);
      if (prop) entityName = prop.name;
    } else if (invite.organizationId) {
      const [org] = await db
        .select()
        .from(organizations)
        .where(eq(organizations.id, invite.organizationId))
        .limit(1);
      if (org) entityName = org.name;
    }

    return {
      id: invite.id,
      email: invite.email,
      role: invite.role,
      entityName,
      propertyId: invite.propertyId,
      organizationId: invite.organizationId,
      expiresAt: invite.expiresAt,
    };
  }

  static async acceptInvite(rawToken, acceptingUser) {
    const invite = await this.getInvite(rawToken);
    const now = new Date();

    // Mark invite accepted
    await db
      .update(invites)
      .set({ status: 'ACCEPTED', acceptedAt: now })
      .where(eq(invites.id, invite.id));

    // Assign membership
    if (invite.propertyId) {
      await db
        .insert(propertyMembers)
        .values({
          propertyId: invite.propertyId,
          userId: acceptingUser.id,
          role: invite.role,
          status: 'ACTIVE',
        })
        .onConflictDoNothing();
    } else if (invite.organizationId) {
      await db
        .insert(orgMembers)
        .values({
          organizationId: invite.organizationId,
          userId: acceptingUser.id,
          role: invite.role,
        })
        .onConflictDoNothing();
    }

    return {
      success: true,
      message: `Successfully accepted invitation as ${invite.role}.`,
      role: invite.role,
      entityName: invite.entityName,
    };
  }

  static async revokeInvite(inviteId, user) {
    const [revoked] = await db
      .update(invites)
      .set({ status: 'REVOKED' })
      .where(eq(invites.id, inviteId))
      .returning();

    if (!revoked) {
      const error = new Error('Invite not found.');
      error.status = 404;
      throw error;
    }

    return { success: true };
  }
}
