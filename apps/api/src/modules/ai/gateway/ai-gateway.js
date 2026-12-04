/**
 * @file ai-gateway.js - Central AI Gateway (Ollama local-first, non-PII cloud fallback, timeouts, logging, non-AI fallback)
 */

import { env } from '../../../config/env.js';
import { logger } from '../../../infra/logger.js';
import { AiProvider } from '@dormio/shared';
import { scrubPii } from '../guardrails/index.js';

export class AiGateway {
  /**
   * Call Ollama local chat/generate API
   * @param {object} opts
   * @param {string} opts.system
   * @param {string} opts.user
   * @param {boolean} [opts.json=false]
   * @param {number} [opts.timeoutMs]
   * @returns {Promise<{ text: string, provider: string, model: string, latencyMs: number }>}
   */
  async callOllama({ system, user, json = false, timeoutMs = env.AI_TIMEOUT_MS }) {
    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${env.OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: env.OLLAMA_CHAT_MODEL,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          stream: false,
          think: false,
          ...(json ? { format: 'json' } : {}),
          options: {
            temperature: json ? 0.1 : 0.3,
          },
        }),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`Ollama HTTP ${res.status}: ${errBody}`);
      }

      const data = await res.json();
      const text = data.message?.content || data.response || '';
      const latencyMs = Date.now() - start;

      return {
        text,
        provider: AiProvider.OLLAMA,
        model: env.OLLAMA_CHAT_MODEL,
        latencyMs,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Optional Cloud Fallback (Gemini or Groq) strictly for NON-PERSONAL public content only
   * @param {object} opts
   * @param {string} opts.system
   * @param {string} opts.user
   * @param {boolean} [opts.json=false]
   */
  async callCloudNonPersonal({ system, user, json = false }) {
    const scrubbedSystem = scrubPii(system);
    const scrubbedUser = scrubPii(user);
    const start = Date.now();

    if (env.GROQ_API_KEY) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.GROQ_API_KEY}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: 'llama-3.1-8b-instant',
            messages: [
              { role: 'system', content: scrubbedSystem },
              { role: 'user', content: scrubbedUser },
            ],
            temperature: 0.2,
            ...(json ? { response_format: { type: 'json_object' } } : {}),
          }),
        });
        if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
        const data = await res.json();
        return {
          text: data.choices?.[0]?.message?.content || '',
          provider: AiProvider.GROQ,
          model: 'llama-3.1-8b-instant',
          latencyMs: Date.now() - start,
        };
      } finally {
        clearTimeout(timer);
      }
    }

    if (env.GEMINI_API_KEY) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: `${scrubbedSystem}\n\n${scrubbedUser}` }] }],
              generationConfig: json ? { responseMimeType: 'application/json' } : {},
            }),
          }
        );
        if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
        const data = await res.json();
        return {
          text: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
          provider: AiProvider.GEMINI,
          model: 'gemini-2.0-flash',
          latencyMs: Date.now() - start,
        };
      } finally {
        clearTimeout(timer);
      }
    }

    throw new Error('No cloud fallback API key configured');
  }

  /**
   * Unified completion entry point with local-first routing, non-PII guard for cloud, and deterministic fallback
   * @param {object} opts
   * @param {string} opts.system
   * @param {string} opts.user
   * @param {boolean} [opts.isPersonal=true] - If true, NEVER routes to external cloud LLMs
   * @param {boolean} [opts.json=false]
   * @param {Function} [opts.fallback] - Deterministic non-AI fallback generator
   * @param {string} [opts.traceName='ai.complete']
   * @returns {Promise<{ text: string, parsed?: any, provider: string, model: string, latencyMs: number, fallbackUsed: boolean }>}
   */
  async complete({
    system,
    user,
    isPersonal = true,
    json = false,
    fallback = null,
    traceName = 'ai.complete',
  }) {
    const start = Date.now();
    let result = null;

    // 1. Try local Ollama first (unless explicitly overridden for non-personal)
    if (env.AI_PROVIDER === 'ollama' || isPersonal) {
      try {
        result = await this.callOllama({ system, user, json });
      } catch (err) {
        logger.warn(
          { err: err.message, traceName },
          'Ollama inference unavailable; evaluating fallback'
        );
      }
    }

    // 2. Optional cloud fallback ONLY when data is non-personal (public/anonymized)
    if (!result && !isPersonal && (env.GROQ_API_KEY || env.GEMINI_API_KEY)) {
      try {
        result = await this.callCloudNonPersonal({ system, user, json });
      } catch (err) {
        logger.warn({ err: err.message, traceName }, 'Cloud non-PII fallback failed');
      }
    }

    // 3. Parse JSON if requested, or fall back to deterministic rule-based response
    if (result && result.text) {
      if (json) {
        try {
          const cleanText = result.text
            .replace(/^```json\s*/i, '')
            .replace(/```$/i, '')
            .trim();
          const parsed = JSON.parse(cleanText);
          logger.info(
            {
              traceName,
              provider: result.provider,
              model: result.model,
              latencyMs: result.latencyMs,
            },
            'AI Gateway completion succeeded'
          );
          return { ...result, parsed, fallbackUsed: false };
        } catch (parseErr) {
          logger.warn(
            { traceName, err: parseErr.message },
            'AI JSON parse failed; using deterministic fallback'
          );
        }
      } else {
        logger.info(
          {
            traceName,
            provider: result.provider,
            model: result.model,
            latencyMs: result.latencyMs,
          },
          'AI Gateway completion succeeded'
        );
        return { ...result, fallbackUsed: false };
      }
    }

    // 4. Deterministic non-AI fallback guarantees graceful degradation
    if (typeof fallback === 'function') {
      const fb = await fallback();
      const latencyMs = Date.now() - start;
      const text = typeof fb === 'string' ? fb : JSON.stringify(fb);
      return {
        text,
        parsed: typeof fb === 'object' ? fb : undefined,
        provider: AiProvider.FALLBACK_RULE,
        model: 'deterministic-fallback-v1',
        latencyMs,
        fallbackUsed: true,
      };
    }

    throw new Error('AI service unavailable and no fallback provided');
  }
}

export const aiGateway = new AiGateway();
