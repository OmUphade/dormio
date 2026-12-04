import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().default('postgresql://dormio:dormio_dev_password@localhost:5433/dormio'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(16).default('dormio_dev_jwt_secret_must_be_at_least_32_chars_long'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(8)
    .default('dormio_dev_jwt_access_secret_must_be_at_least_32_chars_long'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(8)
    .default('dormio_dev_jwt_refresh_secret_must_be_at_least_32_chars_long'),
  COOKIE_DOMAIN: z.string().default('localhost'),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().int().default(1025),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('Dormio <no-reply@localhost>'),
  S3_ENDPOINT: z.string().default('http://localhost:9000'),
  S3_ACCESS_KEY: z.string().default('dormio'),
  S3_SECRET_KEY: z.string().default('dormio_dev_password'),
  S3_BUCKET: z.string().default('dormio'),
  S3_REGION: z.string().default('us-east-1'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  AI_PROVIDER: z.enum(['ollama', 'gemini', 'groq']).default('ollama'),
  OLLAMA_URL: z.string().default('http://127.0.0.1:11434'),
  OLLAMA_CHAT_MODEL: z.string().default('qwen3.5:4b'),
  OLLAMA_EMBED_MODEL: z.string().default('nomic-embed-text'),
  AI_TIMEOUT_MS: z.coerce.number().int().default(15000),
  AI_RATE_LIMIT_PER_MIN: z.coerce.number().int().default(20),
  GEMINI_API_KEY: z.string().optional().default(''),
  GROQ_API_KEY: z.string().optional().default(''),
  VAPID_PUBLIC_KEY: z.string().optional().default(''),
  VAPID_PRIVATE_KEY: z.string().optional().default(''),
  VAPID_SUBJECT: z.string().default('mailto:support@dormio.in'),
  SENTRY_DSN: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.format());
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production') {
  const defaultSecrets = [
    'dormio_dev_jwt_secret_must_be_at_least_32_chars_long',
    'dormio_dev_jwt_access_secret_must_be_at_least_32_chars_long',
    'dormio_dev_jwt_refresh_secret_must_be_at_least_32_chars_long',
    'change-me-access',
    'change-me-refresh',
  ];
  if (
    defaultSecrets.includes(parsed.data.JWT_ACCESS_SECRET) ||
    defaultSecrets.includes(parsed.data.JWT_REFRESH_SECRET) ||
    parsed.data.JWT_ACCESS_SECRET.length < 32 ||
    parsed.data.JWT_REFRESH_SECRET.length < 32
  ) {
    console.error('FATAL: Production JWT secrets must be custom >=32 char random strings.');
    process.exit(1);
  }
}

export const env = parsed.data;
