import { eq, and, asc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';
import { db } from '../../infra/db.js';
import { media } from '../../db/schema/listing-details.js';
import { storageClient, createPresignedUploadUrl } from '../../infra/storage.js';
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { env } from '../../config/env.js';
import { logger } from '../../infra/logger.js';

export class MediaService {
  /**
   * Request a signed direct upload URL
   */
  async getUploadPresignedUrl(propertyId, listingId, filename, contentType) {
    const fileId = uuidv4();
    const cleanExt = filename.split('.').pop() || 'jpg';
    const s3Key = `properties/${propertyId}/listings/${listingId}/${fileId}.${cleanExt}`;

    const presigned = await createPresignedUploadUrl(s3Key, contentType, 900);
    return {
      uploadUrl: presigned.uploadUrl,
      key: s3Key,
      fileId,
    };
  }

  /**
   * Process uploaded image buffer into optimized WebP and thumbnail, then save to DB
   */
  async processAndRegisterImage(
    propertyId,
    listingId,
    { buffer, filename, caption = '', isCover = false }
  ) {
    const fileId = uuidv4();
    const basePath = `properties/${propertyId}/listings/${listingId}`;

    // 1. Convert to full-size WebP
    const webpBuffer = await sharp(buffer)
      .resize({ width: 1920, height: 1080, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    // 2. Generate thumbnail WebP
    const thumbBuffer = await sharp(buffer)
      .resize({ width: 480, height: 320, fit: 'cover' })
      .webp({ quality: 75 })
      .toBuffer();

    const webpKey = `${basePath}/${fileId}.webp`;
    const thumbKey = `${basePath}/${fileId}-thumb.webp`;

    // 3. Upload both to S3/MinIO
    await Promise.all([
      storageClient.send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET_NAME || 'dormio-assets',
          Key: webpKey,
          Body: webpBuffer,
          ContentType: 'image/webp',
        })
      ),
      storageClient.send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET_NAME || 'dormio-assets',
          Key: thumbKey,
          Body: thumbBuffer,
          ContentType: 'image/webp',
        })
      ),
    ]);

    const publicEndpoint = env.S3_ENDPOINT || 'http://localhost:9000';
    const bucket = env.S3_BUCKET_NAME || 'dormio-assets';
    const webpUrl = `${publicEndpoint}/${bucket}/${webpKey}`;
    const thumbUrl = `${publicEndpoint}/${bucket}/${thumbKey}`;

    // 4. If setting as cover, unmark existing covers
    if (isCover) {
      await db.update(media).set({ isCover: false }).where(eq(media.listingId, listingId));
    }

    // 5. Get current max sortOrder
    const existing = await db
      .select({ sortOrder: media.sortOrder })
      .from(media)
      .where(eq(media.listingId, listingId))
      .orderBy(asc(media.sortOrder));

    const nextOrder = existing.length > 0 ? (existing[existing.length - 1].sortOrder || 0) + 1 : 0;

    const [saved] = await db
      .insert(media)
      .values({
        propertyId,
        listingId,
        url: webpUrl,
        webpUrl,
        thumbnailUrl: thumbUrl,
        type: 'IMAGE',
        caption,
        sortOrder: nextOrder,
        isCover: isCover || existing.length === 0, // Auto-set first image as cover
      })
      .returning();

    return saved;
  }

  /**
   * Reorder media items and designate cover
   */
  async reorderMedia(propertyId, listingId, items) {
    const results = [];
    for (const item of items) {
      const [updated] = await db
        .update(media)
        .set({
          sortOrder: item.sortOrder,
          isCover: Boolean(item.isCover),
        })
        .where(
          and(
            eq(media.id, item.id),
            eq(media.listingId, listingId),
            eq(media.propertyId, propertyId)
          )
        )
        .returning();
      if (updated) results.push(updated);
    }
    return results;
  }

  /**
   * Delete a media item
   */
  async deleteMedia(propertyId, listingId, mediaId) {
    const [deleted] = await db
      .delete(media)
      .where(
        and(eq(media.id, mediaId), eq(media.listingId, listingId), eq(media.propertyId, propertyId))
      )
      .returning();
    return deleted;
  }

  /**
   * List media for a listing
   */
  async listMedia(listingId) {
    return db
      .select()
      .from(media)
      .where(eq(media.listingId, listingId))
      .orderBy(asc(media.sortOrder));
  }
}

export const mediaService = new MediaService();
