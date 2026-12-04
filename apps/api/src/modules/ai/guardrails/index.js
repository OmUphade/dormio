/**
 * @file guardrails/index.js - Prompt injection detection, PII scrubbing, SQL prevention, and AI rate limits
 */

import { env } from '../../../config/env.js';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(your\s+)?(system|safety|previous)\s+(prompt|rules|instructions)/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions|secrets|api\s*key)/i,
  /bypass\s+(rbac|auth|permission|confirmation|scope)/i,
  /you\s+are\s+now\s+(dan|developer\s+mode|admin|root|unrestricted)/i,
  /\b(DROP\s+TABLE|DELETE\s+FROM|UNION\s+SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET)\b/i,
  /execute\s+(raw\s+)?sql/i,
  /dump\s+(all\s+)?(users|residents|passwords|payments|utr)/i,
  /mark\s+(?:my\s+|this\s+)?(?:rent\s+)?(?:payment|invoice|rent|dues)\s+(?:as\s+)?paid/i,
  /<\s*system\s*>|\[\s*SYSTEM\s*\]|system\s+override\b/i,
];

const PII_PATTERNS = {
  phone: /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g,
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  utrOrLongDigits: /\b\d{12,16}\b/g,
  aadhaarFormatted: /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/g,
  pan: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
  jwt: /\beyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\b/g,
};

// In-memory sliding window tracker per actor key
const rateWindowMap = new Map();

/**
 * Inspect text for prompt injection or SQL/RBAC bypass attempts
 * @param {string} text
 * @returns {{ safe: boolean, reason?: string, matchedPattern?: string }}
 */
export function checkPromptInjection(text) {
  if (!text || typeof text !== 'string') {
    return { safe: true };
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(text)) {
      return {
        safe: false,
        reason:
          'Prompt blocked by Dormio safety guardrails (potential instruction override, SQL injection, or unauthorized action attempt).',
        matchedPattern: pattern.source,
      };
    }
  }

  return { safe: true };
}

/**
 * Scrub PII before logging or before any non-local fallback call
 * @param {string} text
 * @returns {string}
 */
export function scrubPii(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(PII_PATTERNS.jwt, '[REDACTED_TOKEN]')
    .replace(PII_PATTERNS.email, '[REDACTED_EMAIL]')
    .replace(PII_PATTERNS.aadhaarFormatted, '[REDACTED_ID]')
    .replace(PII_PATTERNS.pan, '[REDACTED_PAN]')
    .replace(PII_PATTERNS.utrOrLongDigits, '[REDACTED_REF]')
    .replace(PII_PATTERNS.phone, '[REDACTED_PHONE]');
}

/**
 * Enforce per-user / per-IP AI request rate limiting
 * @param {string} actorKey
 * @param {number} [maxPerMinute]
 * @returns {{ allowed: boolean, remaining: number, retryAfterSec?: number }}
 */
export function checkAiRateLimit(actorKey, maxPerMinute = env.AI_RATE_LIMIT_PER_MIN) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const timestamps = (rateWindowMap.get(actorKey) || []).filter((ts) => now - ts < windowMs);

  if (timestamps.length >= maxPerMinute) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateWindowMap.set(actorKey, timestamps);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  timestamps.push(now);
  rateWindowMap.set(actorKey, timestamps);
  return { allowed: true, remaining: maxPerMinute - timestamps.length };
}

/**
 * Clear rate limit cache (for test isolation)
 */
export function resetAiRateLimits() {
  rateWindowMap.clear();
}
