/**
 * @file controller.js - AI Layer HTTP Controller (Chat, SSE Stream, Concierge, Triage, Assist, Evals, Audit)
 */

import { aiService } from './service.js';
import { conciergeService } from './concierge/concierge-service.js';
import { ragService } from './rag/rag-service.js';
import { aiToolRegistry } from './tools/tool-registry.js';
import { checkAiRateLimit } from './guardrails/index.js';

function getCallerContext(req) {
  return {
    userId: req.user?.id || null,
    role: req.user?.role || 'SEEKER',
    propertyId: req.body?.propertyId || req.query?.propertyId || req.scope?.propertyId || null,
    propertyRole: req.scope?.propertyRole || req.headers['x-property-role'] || null,
  };
}

function enforceAiRateLimit(req, res) {
  const actorKey = req.user?.id || req.ip || 'anonymous';
  const rate = checkAiRateLimit(actorKey);
  res.setHeader('X-AI-RateLimit-Remaining', String(rate.remaining));
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({
      error: {
        code: 'AI_RATE_LIMITED',
        message: `AI rate limit exceeded. Please wait ${rate.retryAfterSec}s before trying again.`,
      },
    });
    return false;
  }
  return true;
}

export class AiController {
  /**
   * POST /api/v1/ai/concierge (Public Search Concierge)
   */
  async concierge(req, res, next) {
    try {
      if (!enforceAiRateLimit(req, res)) return;
      const caller = getCallerContext(req);
      const result = await conciergeService.searchConcierge(req.body, caller);
      return res.status(result.blocked ? 400 : 200).json(result);
    } catch (err) {
      return next(err);
    }
  }

  /**
   * POST /api/v1/ai/chat (Resident / Owner Assistant with optional SSE streaming)
   */
  async chat(req, res, next) {
    try {
      if (!enforceAiRateLimit(req, res)) return;
      const caller = getCallerContext(req);
      const { conversationId, propertyId, mode, message, stream } = req.body;

      const result = await aiService.chat(caller, {
        conversationId,
        propertyId: propertyId || caller.propertyId,
        mode,
        message,
      });

      if (stream) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const words = (result.answer || '').split(/(\s+)/);
        for (const token of words) {
          if (token) {
            res.write(`event: chunk\ndata: ${JSON.stringify({ token })}\n\n`);
          }
        }
        res.write(
          `event: done\ndata: ${JSON.stringify({
            conversationId: result.conversationId,
            messageId: result.messageId,
            sources: result.sources,
            pendingAction: result.pendingAction,
            provider: result.provider,
            modelUsed: result.modelUsed,
            aiLabel: result.aiLabel,
            disclaimer: result.disclaimer,
            blocked: result.blocked,
          })}\n\n`
        );
        return res.end();
      }

      return res.status(result.blocked ? 400 : 200).json(result);
    } catch (err) {
      return next(err);
    }
  }

  /**
   * POST /api/v1/ai/actions/decide (Confirm or Cancel a proposed AI write action)
   */
  async decideAction(req, res, next) {
    try {
      const caller = getCallerContext(req);
      const { actionId, decision, editedParams } = req.body;
      const resolved = await aiToolRegistry.decideAction(actionId, caller, {
        decision,
        editedParams,
      });
      return res.status(200).json({ success: true, action: resolved });
    } catch (err) {
      if (err.statusCode) {
        return res
          .status(err.statusCode)
          .json({ error: { code: 'AI_ACTION_ERROR', message: err.message } });
      }
      return next(err);
    }
  }

  /**
   * POST /api/v1/ai/knowledge/ingest (Ingest custom FAQ/Rule or refresh property knowledge)
   */
  async ingestKnowledge(req, res, next) {
    try {
      const caller = getCallerContext(req);
      const propId = req.body.propertyId || caller.propertyId;
      if (req.body.title && req.body.content) {
        const chunk = await ragService.ingestChunk({
          propertyId: propId,
          sourceType: req.body.sourceType,
          sourceId: req.body.sourceId,
          title: req.body.title,
          content: req.body.content,
          metadata: req.body.metadata || {},
        });
        return res.status(201).json({ chunk });
      }
      const summary = await ragService.ingestPropertyKnowledge(propId);
      return res.status(200).json(summary);
    } catch (err) {
      return next(err);
    }
  }

  /**
   * POST /api/v1/ai/triage-complaint
   */
  async triageComplaint(req, res, next) {
    try {
      if (!enforceAiRateLimit(req, res)) return;
      const { propertyId, title, description } = req.body;
      const triage = await aiService.triageComplaint(propertyId, { title, description });
      return res.status(200).json(triage);
    } catch (err) {
      return next(err);
    }
  }

  /**
   * POST /api/v1/ai/listing-assistant
   */
  async listingAssistant(req, res, next) {
    try {
      if (!enforceAiRateLimit(req, res)) return;
      const result = await aiService.listingAssistant(req.body);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }

  /**
   * GET /api/v1/ai/listings/:propertyId/review-summary (Public PII-free review pros/cons)
   */
  async getReviewSummary(req, res, next) {
    try {
      const { propertyId } = req.params;
      const result = await aiService.getReviewSummary(propertyId);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }

  /**
   * POST /api/v1/ai/feedback
   */
  async submitFeedback(req, res, next) {
    try {
      const feedback = await aiService.submitFeedback(req.user.id, req.body);
      return res.status(200).json({ success: true, feedback });
    } catch (err) {
      return next(err);
    }
  }

  /**
   * GET /api/v1/ai/audit
   */
  async getAuditLogs(req, res, next) {
    try {
      const propertyId = req.query.propertyId || req.scope?.propertyId || null;
      const logs = await aiService.getAuditLogs({ propertyId });
      return res.status(200).json({ actions: logs });
    } catch (err) {
      return next(err);
    }
  }
}

export const aiController = new AiController();
