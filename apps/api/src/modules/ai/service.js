/**
 * @file service.js - Core AI Orchestration, Assistant, Triage, Listing Helper & Review Summaries
 */

import { eq, desc, and, isNull } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { aiConversations, aiMessages, aiActions, aiReviewSummaries } from '../../db/schema/ai.js';
import { properties } from '../../db/schema/properties.js';
import { listings } from '../../db/schema/listings.js';
import { reviews } from '../../db/schema/reviews.js';
import { complaints } from '../../db/schema/communication.js';
import { searchService } from '../search/service.js';
import { aiGateway } from './gateway/ai-gateway.js';
import { ragService } from './rag/rag-service.js';
import { aiToolRegistry } from './tools/tool-registry.js';
import { buildResidentAssistantPrompt } from './prompts/resident-assistant.v1.js';
import {
  buildComplaintTriagePrompt,
  buildListingAssistantPrompt,
  buildReviewSummaryPrompt,
} from './prompts/operational-prompts.v1.js';
import { checkPromptInjection } from './guardrails/index.js';
import {
  AiConversationMode,
  AiMessageRole,
  AiProvider,
  ComplaintCategory,
  ComplaintPriority,
} from '@dormio/shared';

/**
 * Rule-based complaint triage fallback
 */
export function triageComplaintFallback({ title = '', description = '', existingTickets = [] }) {
  const text = `${title} ${description}`.toLowerCase();

  let category = ComplaintCategory.OTHER;
  let assigneeRole = 'MAINTENANCE';

  if (/\b(leak|leaking|pipe|tap|water|drain|flush|washroom|bathroom|clog)\b/.test(text)) {
    category = ComplaintCategory.PLUMBING;
  } else if (
    /\b(power|short\s*circuit|spark\w*|burning|fire|fan|ac|light|switch|geyser|socket|electric\w*)\b/.test(
      text
    )
  ) {
    category = ComplaintCategory.ELECTRICAL;
  } else if (/\b(wifi|internet|router|slow\s*net|network|lan)\b/.test(text)) {
    category = ComplaintCategory.INTERNET_WIFI;
  } else if (/\b(food|mess|roti|dal|paneer|stale|hygiene|kitchen|lunch|dinner)\b/.test(text)) {
    category = ComplaintCategory.MESS_FOOD;
    assigneeRole = 'MESS_MANAGER';
  } else if (/\b(clean|dust|sweep|mop|garbage|pest|cockroach|housekeeping)\b/.test(text)) {
    category = ComplaintCategory.CLEANLINESS;
  } else if (/\b(door|lock|cupboard|bed|chair|table|hinge|carpenter|window)\b/.test(text)) {
    category = ComplaintCategory.CARPENTRY;
  } else if (/\b(noise|loud|fight|curfew|intruder|theft|security|guard)\b/.test(text)) {
    category = ComplaintCategory.NOISE_SECURITY;
    assigneeRole = 'WARDEN';
  }

  let priority = ComplaintPriority.MEDIUM;
  if (
    /\b(spark\w*|fire|burning|short\s*circuit|flood|burst|no\s*water|emergency|unsafe|theft|broken\s*lock)\b/.test(
      text
    )
  ) {
    priority = ComplaintPriority.URGENT;
  } else if (/\b(not\s*working|urgent|broken|leaking|outage|down)\b/.test(text)) {
    priority = ComplaintPriority.HIGH;
  } else if (/\b(minor|slight|request|suggestion)\b/.test(text)) {
    priority = ComplaintPriority.LOW;
  }

  const titleWords = new Set(
    title
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3)
  );
  let duplicateOfId = null;
  for (const t of existingTickets) {
    if (t.category === category && (t.status === 'OPEN' || t.status === 'IN_PROGRESS')) {
      const existingWords = (t.title || '').toLowerCase().split(/\s+/);
      const overlap = existingWords.filter((w) => titleWords.has(w)).length;
      if (overlap >= 2) {
        duplicateOfId = t.id;
        break;
      }
    }
  }

  return {
    category,
    priority,
    suggestedAssigneeRole: assigneeRole,
    isPossibleDuplicate: !!duplicateOfId,
    duplicateOfId,
    rationale: `Classified as ${category} (${priority}) routed to ${assigneeRole}${duplicateOfId ? `; possible duplicate of ticket ${duplicateOfId}` : ''}.`,
  };
}

export class AiService {
  /**
   * 13.3 & 13.5 Resident Assistant Chat Turn
   * Retrieves property-scoped RAG context, checks tool intents, proposes writes with explicit confirmation
   */
  async chat(
    caller,
    {
      conversationId = null,
      propertyId = null,
      mode = AiConversationMode.RESIDENT_ASSISTANT,
      message,
    }
  ) {
    const start = Date.now();
    const effectivePropertyId = propertyId || caller.propertyId || null;

    // 1. Prompt Injection / SQL Injection Defense
    const guard = checkPromptInjection(message);
    if (!guard.safe) {
      return {
        blocked: true,
        conversationId,
        answer: guard.reason,
        sources: [],
        pendingAction: null,
        provider: AiProvider.FALLBACK_RULE,
        modelUsed: 'guardrail-v1',
        latencyMs: Date.now() - start,
        aiLabel: 'AI Assistant',
        disclaimer: 'Blocked by Dormio safety guardrails.',
      };
    }

    // 2. Ensure conversation record
    let convId = conversationId;
    if (!convId) {
      const [createdConv] = await db
        .insert(aiConversations)
        .values({
          userId: caller.userId || null,
          propertyId: effectivePropertyId,
          mode,
          title: message.slice(0, 60),
        })
        .returning();
      convId = createdConv.id;
    }

    // Persist user message
    await db.insert(aiMessages).values({
      conversationId: convId,
      role: AiMessageRole.USER,
      content: message,
      provider: AiProvider.FALLBACK_RULE,
    });

    // 3. Property-filtered RAG Retrieval (filtered BEFORE reaching the LLM)
    let ragChunks = [];
    if (effectivePropertyId) {
      ragChunks = await ragService.retrieveRelevantChunks(effectivePropertyId, message, {
        limit: 4,
      });
    }

    const lowerMsg = message.toLowerCase();
    let toolDataSummary = '';
    let pendingAction = null;

    // 4. Intent routing to RBAC-checked Typed Tools
    const isComplaintIntent =
      /\b(raise|create|log|report|file|submit)\b.*\b(complaint|issue|broken|leak|repair|problem)\b/.test(
        lowerMsg
      );
    const isOutpassIntent = /\b(apply|request|need|want)\b.*\b(outpass|leave|go\s*home)\b/.test(
      lowerMsg
    );
    const isSkipMealIntent = /\b(skip|cancel)\b.*\b(meal|breakfast|lunch|dinner|mess)\b/.test(
      lowerMsg
    );
    const isDuesIntent = /\b(dues|rent|invoice|bill|owe|balance|pending\s*payment)\b/.test(
      lowerMsg
    );
    const isMenuIntent =
      /\b(menu|today|lunch|dinner|breakfast|food)\b/.test(lowerMsg) && !isSkipMealIntent;
    const isMyComplaintsIntent = /\b(my\s*complaints?|ticket\s*status|open\s*tickets?)\b/.test(
      lowerMsg
    );

    const toolCaller = { ...caller, conversationId: convId, propertyId: effectivePropertyId };

    if (isComplaintIntent && effectivePropertyId) {
      const triaged = triageComplaintFallback({ title: message, description: message });
      pendingAction = await aiToolRegistry.proposeWriteAction(
        'createComplaint',
        {
          title: message.slice(0, 120),
          description: message,
          category: triaged.category,
          priority: triaged.priority,
        },
        toolCaller
      );
    } else if (isOutpassIntent && effectivePropertyId) {
      pendingAction = await aiToolRegistry.proposeWriteAction(
        'requestOutpass',
        {
          destination: 'Home Visit',
          reason: message.slice(0, 200),
          departureTime: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
          expectedReturnTime: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
        },
        toolCaller
      );
    } else if (isSkipMealIntent && effectivePropertyId) {
      const mealType = lowerMsg.includes('breakfast')
        ? 'BREAKFAST'
        : lowerMsg.includes('dinner')
          ? 'DINNER'
          : 'LUNCH';
      pendingAction = await aiToolRegistry.proposeWriteAction(
        'skipMeal',
        {
          mealType,
          skipDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10),
        },
        toolCaller
      );
    } else if (isDuesIntent) {
      const duesRes = await aiToolRegistry.getMyDues(toolCaller);
      const pendingRupees = Math.round((duesRes.dues?.totalPendingPaise || 0) / 100);
      toolDataSummary = `Resident Dues Tool Result: Total pending dues = ₹${pendingRupees.toLocaleString('en-IN')} across ${duesRes.dues?.invoices?.length || 0} invoices.`;
    } else if (isMenuIntent && effectivePropertyId) {
      const menuRes = await aiToolRegistry.getTodayMenu(toolCaller);
      toolDataSummary = `Today's Menu (${menuRes.day}): ${
        menuRes.meals?.length
          ? menuRes.meals.map((m) => `${m.mealType}: ${(m.items || []).join(', ')}`).join(' | ')
          : 'No menu uploaded yet for today.'
      }`;
    } else if (isMyComplaintsIntent) {
      const compRes = await aiToolRegistry.getMyComplaints(toolCaller);
      toolDataSummary = `My Complaints Tool Result: ${compRes.complaints.length} complaints on file.`;
    }

    // 5. Generate response through AI Gateway (local Ollama first, NEVER routes personal context to cloud)
    const prompt = buildResidentAssistantPrompt({
      propertyName: effectivePropertyId ? 'your Dormio property' : 'Dormio',
      userRole: caller.role || 'RESIDENT',
      contextChunks: ragChunks,
      userMessage: toolDataSummary
        ? `${message}\n\n[VERIFIED TOOL DATA]: ${toolDataSummary}`
        : message,
    });

    let answer = '';
    let providerUsed = AiProvider.FALLBACK_RULE;
    let modelUsed = 'deterministic-fallback-v1';
    let aiLatencyMs = 0;

    if (pendingAction) {
      answer = `I prepared a proposal to ${pendingAction.proposalSummary}. Please tap Confirm to submit this action, or Edit / Cancel below.`;
    } else {
      const aiRes = await aiGateway.complete({
        system: prompt.system,
        user: prompt.user,
        isPersonal: true,
        json: false,
        traceName: 'ai.resident_assistant',
        fallback: () => {
          if (toolDataSummary) return toolDataSummary;
          if (ragChunks.length > 0) {
            return `Based on ${ragChunks[0].title}: ${ragChunks[0].content}`;
          }
          return 'I checked your property knowledge base and tools, and could not find a matching record. Please check Notices or contact your warden.';
        },
      });
      answer = aiRes.text;
      providerUsed = aiRes.provider;
      modelUsed = aiRes.model;
      aiLatencyMs = aiRes.latencyMs;
    }

    const sources = ragChunks.map((c) => ({
      id: c.id,
      title: c.title,
      sourceType: c.sourceType,
      score: c.score,
    }));

    const [savedMsg] = await db
      .insert(aiMessages)
      .values({
        conversationId: convId,
        role: AiMessageRole.ASSISTANT,
        content: answer,
        sources,
        provider: providerUsed,
        modelUsed,
        latencyMs: aiLatencyMs || Date.now() - start,
      })
      .returning();

    return {
      blocked: false,
      conversationId: convId,
      messageId: savedMsg.id,
      answer,
      sources,
      pendingAction,
      provider: providerUsed,
      modelUsed,
      latencyMs: savedMsg.latencyMs,
      aiLabel: 'Dormio AI Assistant (Verify important details)',
      disclaimer:
        'AI responses are grounded in your property rules and tools. Consequential actions require confirmation.',
    };
  }

  /**
   * 13.6 Complaint Auto-Triage
   */
  async triageComplaint(propertyId, { title, description }) {
    const existing = await db
      .select({
        id: complaints.id,
        title: complaints.title,
        category: complaints.category,
        status: complaints.status,
      })
      .from(complaints)
      .where(eq(complaints.propertyId, propertyId))
      .orderBy(desc(complaints.createdAt))
      .limit(10);

    const prompt = buildComplaintTriagePrompt({ title, description, existingTickets: existing });

    const aiRes = await aiGateway.complete({
      system: prompt.system,
      user: prompt.user,
      isPersonal: true,
      json: true,
      traceName: 'ai.complaint_triage',
      fallback: () => triageComplaintFallback({ title, description, existingTickets: existing }),
    });

    const fb = triageComplaintFallback({ title, description, existingTickets: existing });
    return {
      ...fb,
      ...(aiRes.parsed || {}),
      provider: aiRes.provider,
      modelUsed: aiRes.model,
      latencyMs: aiRes.latencyMs,
    };
  }

  /**
   * 13.7 Owner Listing Assistant (description draft, missing-info flags, nearby rent benchmark)
   */
  async listingAssistant(input) {
    const nearby = await searchService.search({
      city: input.city,
      kind: input.kind,
      limit: 10,
    });

    const rents = (nearby.listings || [])
      .map((l) => l.minRentPaise)
      .filter((r) => typeof r === 'number' && r > 0);
    const avgRentPaise =
      rents.length > 0 ? Math.round(rents.reduce((a, b) => a + b, 0) / rents.length) : 850000;

    const missingInfoFlags = [];
    if (!input.amenities || input.amenities.length < 3) {
      missingInfoFlags.push(
        'Add at least 3 key amenities (WiFi, RO water, laundry) to boost seeker trust.'
      );
    }
    if (!input.rules || input.rules.length === 0) {
      missingInfoFlags.push(
        'Specify house rules (curfew, visitor timings, notice period) upfront.'
      );
    }
    if (!input.currentMinRentPaise) {
      missingInfoFlags.push('Set monthly rent per sharing tier so seekers can compare.');
    }

    const fallbackDraft = {
      suggestedDescription: `${input.name} offers clean, verified ${input.kind.toLowerCase()} accommodation in ${input.locality}, ${input.city} (${input.genderPolicy} policy). Conveniently located for students and working professionals with ${input.sharingTypes.join('/')} rooms, transparent UPI rent payments, and ${(input.amenities || []).slice(0, 4).join(', ') || 'essential daily amenities'}.`,
      missingInfoFlags,
      suggestedMinRentPaise: avgRentPaise,
      rentRationale:
        rents.length > 0
          ? `Average rent across ${rents.length} verified ${input.kind} listings in ${input.city} is ₹${Math.round(avgRentPaise / 100).toLocaleString('en-IN')}/month.`
          : `Suggested starting market benchmark for ${input.locality}, ${input.city} is ₹${Math.round(avgRentPaise / 100).toLocaleString('en-IN')}/month.`,
    };

    const prompt = buildListingAssistantPrompt(input, { sampleSize: rents.length, avgRentPaise });
    const aiRes = await aiGateway.complete({
      system: prompt.system,
      user: prompt.user,
      isPersonal: false,
      json: true,
      traceName: 'ai.listing_assistant',
      fallback: () => fallbackDraft,
    });

    return {
      ...fallbackDraft,
      ...(aiRes.parsed || {}),
      missingInfoFlags,
      provider: aiRes.provider,
      modelUsed: aiRes.model,
      aiLabel: 'AI-Assisted Listing Suggestion',
    };
  }

  /**
   * 13.8 Review Summaries (Pros & Cons per property listing, PII-free)
   */
  async getReviewSummary(propertyId) {
    const propReviews = await db
      .select({
        id: reviews.id,
        overallRating: reviews.overallRating,
        cleanliness: reviews.cleanliness,
        safety: reviews.safety,
        food: reviews.food,
        value: reviews.value,
        title: reviews.title,
        comment: reviews.comment,
      })
      .from(reviews)
      .where(and(eq(reviews.propertyId, propertyId), eq(reviews.status, 'PUBLISHED')))
      .orderBy(desc(reviews.createdAt))
      .limit(20);

    if (propReviews.length === 0) {
      return {
        propertyId,
        pros: [],
        cons: [],
        summaryText: 'No verified resident reviews yet to summarize.',
        reviewCount: 0,
        provider: AiProvider.FALLBACK_RULE,
        aiLabel: 'Verified Review Summary',
      };
    }

    const fallbackSummary = () => {
      const pros = [];
      const cons = [];
      const avgClean =
        propReviews.reduce((a, r) => a + (r.cleanliness || 4), 0) / propReviews.length;
      const avgSafety = propReviews.reduce((a, r) => a + (r.safety || 4), 0) / propReviews.length;
      const avgFood = propReviews.reduce((a, r) => a + (r.food || 3.5), 0) / propReviews.length;
      const avgValue = propReviews.reduce((a, r) => a + (r.value || 4), 0) / propReviews.length;

      if (avgClean >= 4) pros.push('Clean rooms and well-maintained common areas');
      else cons.push('Room and bathroom cleaning frequency could improve');

      if (avgSafety >= 4) pros.push('Safe premises with reliable gate security');
      else cons.push('Entry security and curfew communication need tightening');

      if (avgFood >= 3.8) pros.push('Consistent mess food quality and hygiene');
      else cons.push('Mixed feedback on dining menu variety');

      if (avgValue >= 4) pros.push('Fair monthly rent and transparent UPI billing');

      return {
        pros,
        cons,
        summaryText: `Based on ${propReviews.length} verified resident reviews, guests highlight ${pros[0] || 'overall convenience'}${cons.length ? ` while noting ${cons[0].toLowerCase()}` : ''}.`,
      };
    };

    const [listingRow] = await db
      .select({ id: listings.id, title: listings.title })
      .from(listings)
      .where(eq(listings.propertyId, propertyId))
      .limit(1);

    const prompt = buildReviewSummaryPrompt({
      title: listingRow?.title || 'this property',
      reviews: propReviews,
    });

    const aiRes = await aiGateway.complete({
      system: prompt.system,
      user: prompt.user,
      isPersonal: false,
      json: true,
      traceName: 'ai.review_summary',
      fallback: fallbackSummary,
    });

    const summary = {
      ...fallbackSummary(),
      ...(aiRes.parsed || {}),
    };

    // Persist/update snapshot when DB record exists
    await db
      .insert(aiReviewSummaries)
      .values({
        propertyId,
        listingId: listingRow?.id || null,
        pros: summary.pros || [],
        cons: summary.cons || [],
        summaryText: summary.summaryText,
        reviewCountSnapshot: propReviews.length,
        generatedBy: aiRes.model,
      })
      .onConflictDoUpdate({
        target: aiReviewSummaries.propertyId,
        set: {
          pros: summary.pros || [],
          cons: summary.cons || [],
          summaryText: summary.summaryText,
          reviewCountSnapshot: propReviews.length,
          generatedBy: aiRes.model,
          updatedAt: new Date(),
        },
      })
      .catch(() => null);

    return {
      propertyId,
      pros: summary.pros || [],
      cons: summary.cons || [],
      summaryText: summary.summaryText,
      reviewCount: propReviews.length,
      provider: aiRes.provider,
      modelUsed: aiRes.model,
      aiLabel: 'AI-Generated Summary from Verified Reviews',
    };
  }

  /**
   * 13.12 Feedback on AI Response
   */
  async submitFeedback(userId, { messageId, rating, reason = '' }) {
    const [updated] = await db
      .update(aiMessages)
      .set({
        feedbackRating: rating,
        feedbackReason: reason,
      })
      .where(eq(aiMessages.id, messageId))
      .returning();

    return updated || { id: messageId, feedbackRating: rating, feedbackReason: reason };
  }

  /**
   * 13.12 AI Audit Log viewer (property-scoped or admin)
   */
  async getAuditLogs({ propertyId = null, userId = null, limit = 50 } = {}) {
    const conditions = [];
    if (propertyId) conditions.push(eq(aiActions.propertyId, propertyId));
    if (userId) conditions.push(eq(aiActions.userId, userId));

    const logs = await db
      .select()
      .from(aiActions)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(aiActions.createdAt))
      .limit(limit);

    return logs;
  }
}

export const aiService = new AiService();
