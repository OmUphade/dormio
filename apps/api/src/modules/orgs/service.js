import { eq } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { organizations } from '../../db/schema/orgs.js';
import { orgMembers } from '../../db/schema/memberships.js';
import { kycDocuments } from '../../db/schema/profiles-kyc.js';
import { OrgRole, KycStatus } from '@dormio/shared';

export class OrgService {
  /**
   * Create an organization (Individual, Business, Institution) and assign creator as ORG_OWNER
   */
  async createOrg(userId, { name, kind = 'INDIVIDUAL', upiId = null }) {
    const [org] = await db
      .insert(organizations)
      .values({
        name,
        kind,
        upiId,
        kycStatus: KycStatus.PENDING,
      })
      .returning();

    await db.insert(orgMembers).values({
      userId,
      organizationId: org.id,
      role: OrgRole.OWNER,
    });

    return org;
  }

  /**
   * Update organization settings (name, upiId)
   */
  async updateOrg(orgId, data) {
    const [updated] = await db
      .update(organizations)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, orgId))
      .returning();

    return updated;
  }

  /**
   * Submit KYC document for organization
   */
  async submitKyc(orgId, userId, { documentType, documentNumber, fileUrl }) {
    const [doc] = await db
      .insert(kycDocuments)
      .values({
        userId,
        documentType,
        documentNumber,
        fileUrl,
        status: KycStatus.PENDING,
      })
      .returning();

    await db
      .update(organizations)
      .set({
        kycStatus: KycStatus.PENDING,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, orgId));

    return doc;
  }

  /**
   * List organizations where user has membership
   */
  async getMyOrgs(userId) {
    const rows = await db
      .select({
        org: organizations,
        role: orgMembers.role,
      })
      .from(orgMembers)
      .innerJoin(organizations, eq(orgMembers.organizationId, organizations.id))
      .where(eq(orgMembers.userId, userId));

    return rows.map((r) => ({
      ...r.org,
      role: r.role,
    }));
  }
}

export const orgService = new OrgService();
