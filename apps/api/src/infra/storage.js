import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env.js';

let s3ClientInstance = null;

export function getS3Client() {
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region: env.S3_REGION || 'us-east-1',
      endpoint: env.S3_ENDPOINT || 'http://localhost:9000',
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY || 'dormio',
        secretAccessKey: env.S3_SECRET_KEY || 'dormio_dev_password',
      },
      forcePathStyle: true, // Required for MinIO
    });
  }
  return s3ClientInstance;
}

export const storageClient = {
  send: (command) => getS3Client().send(command),
};

export async function createPresignedUploadUrl(
  key,
  contentType = 'application/octet-stream',
  expiresIn = 900
) {
  return getPresignedUploadUrl({ key, contentType, expiresIn });
}

/**
 * Generate a presigned PUT URL for direct client upload
 */
export async function getPresignedUploadUrl({
  key,
  contentType = 'application/octet-stream',
  expiresIn = 900,
}) {
  const client = getS3Client();
  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn });
  return {
    uploadUrl,
    key,
    bucket: env.S3_BUCKET,
    expiresIn,
  };
}

/**
 * Generate a presigned GET URL for secure, temporary document download
 */
export async function getPresignedDownloadUrl({ key, expiresIn = 3600 }) {
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
  });

  return getSignedUrl(client, command, { expiresIn });
}
