/**
 * @file routes.js - AI Layer API Router
 */

import { Router } from 'express';
import { aiController } from './controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { checkPolicy } from '../../middleware/policies.js';
import { requireFeature } from '../../middleware/feature.js';
import { validate } from '../../middleware/validate.js';
import {
  Actions,
  Subjects,
  AiChatRequestSchema,
  AiConfirmActionSchema,
  AiConciergeQuerySchema,
  AiKnowledgeIngestSchema,
  AiComplaintTriageSchema,
  AiListingAssistSchema,
  AiFeedbackSchema,
} from '@dormio/shared';

const router = Router();

// 13.4 Public AI Search Concierge (public data only, no login required)
router.post('/concierge', validate(AiConciergeQuerySchema), (req, res, next) =>
  aiController.concierge(req, res, next)
);

// 13.8 Public Review Summaries (verified PII-free reviews pros/cons)
router.get('/listings/:propertyId/review-summary', (req, res, next) =>
  aiController.getReviewSummary(req, res, next)
);

// 13.3 Resident & Stay Assistant (Auth + RBAC + Feature flag)
router.post(
  '/chat',
  requireAuth,
  checkPolicy(Actions.CREATE, Subjects.AI),
  requireFeature('ai_assistant'),
  validate(AiChatRequestSchema),
  (req, res, next) => aiController.chat(req, res, next)
);

// 13.5 Explicit Confirmation for AI Write Proposals
router.post(
  '/actions/decide',
  requireAuth,
  checkPolicy(Actions.UPDATE, Subjects.AI),
  validate(AiConfirmActionSchema),
  (req, res, next) => aiController.decideAction(req, res, next)
);

// 13.2 Property-scoped Knowledge Ingestion (Owner/Manager/Admin only)
router.post(
  '/knowledge/ingest',
  requireAuth,
  checkPolicy(Actions.MANAGE, Subjects.AI),
  validate(AiKnowledgeIngestSchema),
  (req, res, next) => aiController.ingestKnowledge(req, res, next)
);

// 13.6 Complaint Auto-Triage
router.post('/triage-complaint', requireAuth, validate(AiComplaintTriageSchema), (req, res, next) =>
  aiController.triageComplaint(req, res, next)
);

// 13.7 Owner Listing Assistant
router.post(
  '/listing-assistant',
  requireAuth,
  checkPolicy(Actions.CREATE, Subjects.LISTING),
  validate(AiListingAssistSchema),
  (req, res, next) => aiController.listingAssistant(req, res, next)
);

// 13.12 AI Feedback Loop
router.post('/feedback', requireAuth, validate(AiFeedbackSchema), (req, res, next) =>
  aiController.submitFeedback(req, res, next)
);

// 13.12 AI Audit Log Viewer (Owner / Manager / Admin only)
router.get('/audit', requireAuth, checkPolicy(Actions.MANAGE, Subjects.AI), (req, res, next) =>
  aiController.getAuditLogs(req, res, next)
);

export const aiRoutes = router;
