import { eq, and } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { users, userProfiles, kycDocuments } from '../../db/schema/index.js';
import { getPresignedUploadUrl, getPresignedDownloadUrl } from '../../infra/storage.js';

export class UsersService {
  static async getProfile(userId) {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      const error = new Error('User not found.');
      error.status = 404;
      throw error;
    }

    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);
    const kycList = await db.select().from(kycDocuments).where(eq(kycDocuments.userId, userId));

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
      profile: profile || null,
      kyc: kycList,
    };
  }

  static async updateProfile(userId, data) {
    const {
      fullName,
      phone,
      avatarUrl,
      emergencyContactName,
      emergencyContactPhone,
      bloodGroup,
      guardianName,
      guardianPhone,
    } = data;

    if (fullName || phone) {
      await db
        .update(users)
        .set({
          ...(fullName ? { fullName } : {}),
          ...(phone ? { phone } : {}),
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
    }

    const [existing] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(userProfiles)
        .set({
          avatarUrl: avatarUrl !== undefined ? avatarUrl : existing.avatarUrl,
          emergencyContactName:
            emergencyContactName !== undefined
              ? emergencyContactName
              : existing.emergencyContactName,
          emergencyContactPhone:
            emergencyContactPhone !== undefined
              ? emergencyContactPhone
              : existing.emergencyContactPhone,
          bloodGroup: bloodGroup !== undefined ? bloodGroup : existing.bloodGroup,
          guardianName: guardianName !== undefined ? guardianName : existing.guardianName,
          guardianPhone: guardianPhone !== undefined ? guardianPhone : existing.guardianPhone,
          updatedAt: new Date(),
        })
        .where(eq(userProfiles.userId, userId))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(userProfiles)
      .values({
        userId,
        avatarUrl: avatarUrl || null,
        emergencyContactName: emergencyContactName || null,
        emergencyContactPhone: emergencyContactPhone || null,
        bloodGroup: bloodGroup || null,
        guardianName: guardianName || null,
        guardianPhone: guardianPhone || null,
      })
      .returning();

    return created;
  }

  static async presignKycUpload(
    userId,
    { documentType, contentType = 'image/jpeg', filename = 'document.jpg' }
  ) {
    const validTypes = ['AADHAAR', 'PAN', 'COLLEGE_ID', 'EMPLOYMENT_ID', 'POLICE_VERIFICATION'];
    if (!validTypes.includes(documentType)) {
      const error = new Error(`Invalid document type. Must be one of: ${validTypes.join(', ')}`);
      error.status = 400;
      throw error;
    }

    const ext = filename.split('.').pop() || 'jpg';
    const fileKey = `kyc/${userId}/${documentType.toLowerCase()}-${Date.now()}.${ext}`;

    const presigned = await getPresignedUploadUrl({
      key: fileKey,
      contentType,
      expiresIn: 900, // 15 mins
    });

    return {
      uploadUrl: presigned.uploadUrl,
      fileKey,
      documentType,
    };
  }

  static async submitKyc(userId, { documentType, fileKey }) {
    const [kyc] = await db
      .insert(kycDocuments)
      .values({
        userId,
        documentType,
        fileKey,
        status: 'PENDING',
      })
      .returning();

    return kyc;
  }

  static async getPendingKyc() {
    return db.select().from(kycDocuments).where(eq(kycDocuments.status, 'PENDING'));
  }

  static async reviewKyc(adminUserId, kycId, { status, rejectionReason }) {
    if (!['VERIFIED', 'REJECTED'].includes(status)) {
      const error = new Error("Status must be either 'VERIFIED' or 'REJECTED'.");
      error.status = 400;
      throw error;
    }

    const [updated] = await db
      .update(kycDocuments)
      .set({
        status,
        verifiedBy: adminUserId,
        verifiedAt: new Date(),
        rejectionReason:
          status === 'REJECTED' ? rejectionReason || 'Document rejected by reviewer' : null,
      })
      .where(eq(kycDocuments.id, kycId))
      .returning();

    if (!updated) {
      const error = new Error('KYC document not found.');
      error.status = 404;
      throw error;
    }

    return updated;
  }

  static async getKycDownloadUrl(kycId, requestingUser) {
    const [kyc] = await db.select().from(kycDocuments).where(eq(kycDocuments.id, kycId)).limit(1);
    if (!kyc) {
      const error = new Error('Document not found.');
      error.status = 404;
      throw error;
    }

    // Only document owner, platform admin, or staff may access
    const isOwner = kyc.userId === requestingUser.id;
    const isAdmin = requestingUser.role === 'PLATFORM_ADMIN' || requestingUser.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      const error = new Error('Access to this document is restricted.');
      error.status = 403;
      throw error;
    }

    const downloadUrl = await getPresignedDownloadUrl({ key: kyc.fileKey, expiresIn: 1800 });
    return { downloadUrl };
  }
}
