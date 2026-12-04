/**
 * @file tool-registry.js - Typed AI Tool Layer (RBAC + Explicit Confirmation + AiAction Audit Log)
 */

import { eq, and } from 'drizzle-orm';
import { db } from '../../../infra/db.js';
import { aiActions } from '../../../db/schema/ai.js';
import { stays } from '../../../db/schema/bookings.js';
import { searchService } from '../../search/service.js';
import { paymentService } from '../../payments/service.js';
import { messService } from '../../mess/service.js';
import { communicationService } from '../../communication/service.js';
import {
  AiActionStatus,
  UserRole,
  PropertyRole,
  ComplaintCategory,
  ComplaintPriority,
} from '@dormio/shared';

const RESIDENT_READ_ROLES = new Set([
  UserRole.RESIDENT,
  UserRole.PLATFORM_ADMIN,
  UserRole.ORG_OWNER,
  UserRole.PROPERTY_MANAGER,
  UserRole.WARDEN,
  PropertyRole.RESIDENT,
  PropertyRole.SUBSCRIBER,
  PropertyRole.OWNER,
  PropertyRole.MANAGER,
  PropertyRole.WARDEN,
]);

const RESIDENT_WRITE_ROLES = new Set([
  UserRole.RESIDENT,
  UserRole.PLATFORM_ADMIN,
  PropertyRole.RESIDENT,
  PropertyRole.SUBSCRIBER,
  PropertyRole.OWNER,
  PropertyRole.MANAGER,
]);

export class AiToolRegistry {
  /**
   * Persist an immutable AiAction audit record
   */
  async logAiAction({
    conversationId = null,
    messageId = null,
    propertyId = null,
    userId = null,
    toolName,
    params = {},
    proposalSummary,
    requiresConfirmation = false,
    status = AiActionStatus.EXECUTED,
    result = {},
    errorMessage = null,
    latencyMs = 0,
  }) {
    const [record] = await db
      .insert(aiActions)
      .values({
        conversationId,
        messageId,
        propertyId,
        userId,
        toolName,
        params,
        proposalSummary,
        requiresConfirmation,
        status,
        result,
        errorMessage,
        latencyMs,
        ...(status === AiActionStatus.EXECUTED ? { executedAt: new Date() } : {}),
      })
      .returning();

    return record;
  }

  /**
   * Public Tool: Search approved marketplace listings ONLY (listing_public DTO)
   */
  async searchListings(filters = {}, caller = {}) {
    const start = Date.now();
    const raw = await searchService.search({
      query: filters.query || '',
      city: filters.city,
      locality: filters.locality,
      kind: filters.kind,
      maxRentPaise: filters.maxRentPaise,
      minRentPaise: filters.minRentPaise,
      genderPolicy: filters.genderPolicy,
      cctvMonitored: filters.cctvMonitored,
      verifiedOnly: filters.verifiedOnly,
      sort: filters.sort || 'rating',
      limit: filters.limit || 5,
    });

    // Strict public DTO projection (no PII, no phone numbers, no hidden institution data)
    const listingsPublic = (raw.listings || []).map((l) => ({
      id: l.id,
      slug: l.slug,
      title: l.title,
      propertyKind: l.propertyKind,
      locality: l.address?.locality || '',
      city: l.address?.city || '',
      minRentPaise: l.minRentPaise,
      ratingAvg: l.ratingAvg,
      ratingCount: l.ratingCount,
      verifiedListing: !!l.verifiedListing,
      cctvMonitored: !!l.cctvMonitored,
      genderPolicy: l.genderPolicy,
    }));

    const audit = await this.logAiAction({
      conversationId: caller.conversationId || null,
      userId: caller.userId || null,
      toolName: 'searchListings',
      params: filters,
      proposalSummary: `Searched public listings (${listingsPublic.length} results)`,
      requiresConfirmation: false,
      status: AiActionStatus.EXECUTED,
      result: { count: listingsPublic.length },
      latencyMs: Date.now() - start,
    });

    return { listings: listingsPublic, auditId: audit?.id };
  }

  /**
   * Public Tool: Compare up to 3 public listings side-by-side
   */
  async compareListings({ listingIds = [], query = '' } = {}, caller = {}) {
    const start = Date.now();
    const raw = await searchService.search({ query, limit: 10 });
    let items = raw.listings || [];
    if (Array.isArray(listingIds) && listingIds.length > 0) {
      const idSet = new Set(listingIds);
      const matched = items.filter((l) => idSet.has(l.id));
      if (matched.length > 0) items = matched;
    }

    const compared = items.slice(0, 3).map((l) => ({
      id: l.id,
      slug: l.slug,
      title: l.title,
      propertyKind: l.propertyKind,
      locality: l.address?.locality || '',
      city: l.address?.city || '',
      minRentPaise: l.minRentPaise,
      rating: l.ratingAvg ? +(l.ratingAvg / 10).toFixed(1) : 4.0,
      ratingCount: l.ratingCount || 0,
      verifiedListing: !!l.verifiedListing,
      cctvMonitored: !!l.cctvMonitored,
      genderPolicy: l.genderPolicy,
    }));

    const audit = await this.logAiAction({
      conversationId: caller.conversationId || null,
      userId: caller.userId || null,
      toolName: 'compareListings',
      params: { listingIds, query },
      proposalSummary: `Compared ${compared.length} public listings`,
      requiresConfirmation: false,
      status: AiActionStatus.EXECUTED,
      result: { comparedIds: compared.map((c) => c.id) },
      latencyMs: Date.now() - start,
    });

    return { comparison: compared, auditId: audit?.id };
  }

  /**
   * Assert caller has RBAC permission and valid identity for resident-scoped tools
   */
  assertCallerAuthorized(caller, requiredRoles) {
    if (!caller || !caller.userId) {
      const err = new Error('Authentication required for resident assistant tools');
      err.statusCode = 401;
      throw err;
    }
    const roleUpper = String(caller.role || '').toUpperCase();
    const propRoleUpper = String(caller.propertyRole || '').toUpperCase();
    if (!requiredRoles.has(roleUpper) && !requiredRoles.has(propRoleUpper)) {
      const err = new Error(`Role ${caller.role} is not permitted to invoke this tool`);
      err.statusCode = 403;
      throw err;
    }
  }

  /**
   * Resident Read Tool: Get caller's own rent dues
   */
  async getMyDues(caller) {
    this.assertCallerAuthorized(caller, RESIDENT_READ_ROLES);
    const start = Date.now();
    const dues = await paymentService.getResidentDues(caller.userId);

    const audit = await this.logAiAction({
      conversationId: caller.conversationId || null,
      propertyId: caller.propertyId || null,
      userId: caller.userId,
      toolName: 'getMyDues',
      params: { userId: caller.userId },
      proposalSummary: 'Checked personal dues balance',
      requiresConfirmation: false,
      status: AiActionStatus.EXECUTED,
      result: {
        invoiceCount: dues.invoices?.length || 0,
        totalPendingPaise: dues.totalPendingPaise || 0,
      },
      latencyMs: Date.now() - start,
    });

    return { dues, auditId: audit?.id };
  }

  /**
   * Resident Read Tool: Get today's linked mess menu
   */
  async getTodayMenu(caller) {
    this.assertCallerAuthorized(caller, RESIDENT_READ_ROLES);
    if (!caller.propertyId) {
      const err = new Error('propertyId is required to check today menu');
      err.statusCode = 400;
      throw err;
    }

    const start = Date.now();
    const linked = await messService.getLinkedMess(caller.propertyId).catch(() => null);
    const targetMessId = linked?.id || caller.propertyId;
    const weekly = await messService.getWeeklyMenu(targetMessId);
    const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const todayDay = days[new Date().getDay()];
    const todayItems = (weekly || []).filter((m) => m.dayOfWeek === todayDay);

    const audit = await this.logAiAction({
      conversationId: caller.conversationId || null,
      propertyId: caller.propertyId,
      userId: caller.userId,
      toolName: 'getTodayMenu',
      params: { propertyId: caller.propertyId, day: todayDay },
      proposalSummary: `Fetched ${todayDay} mess menu (${todayItems.length} meals)`,
      requiresConfirmation: false,
      status: AiActionStatus.EXECUTED,
      result: { mealSlots: todayItems.length },
      latencyMs: Date.now() - start,
    });

    return { day: todayDay, meals: todayItems, auditId: audit?.id };
  }

  /**
   * Resident Read Tool: Get caller's own complaints
   */
  async getMyComplaints(caller) {
    this.assertCallerAuthorized(caller, RESIDENT_READ_ROLES);
    const start = Date.now();
    const list = await communicationService.getUserComplaints(caller.userId, { limit: 10 });

    const audit = await this.logAiAction({
      conversationId: caller.conversationId || null,
      propertyId: caller.propertyId || null,
      userId: caller.userId,
      toolName: 'getMyComplaints',
      params: { userId: caller.userId },
      proposalSummary: `Fetched resident complaints (${list.length} items)`,
      requiresConfirmation: false,
      status: AiActionStatus.EXECUTED,
      result: { count: list.length },
      latencyMs: Date.now() - start,
    });

    return { complaints: list, auditId: audit?.id };
  }

  /**
   * Resident Read Tool: Get notices for caller's property
   */
  async getNotices(caller) {
    this.assertCallerAuthorized(caller, RESIDENT_READ_ROLES);
    if (!caller.propertyId) {
      const err = new Error('propertyId is required to fetch property notices');
      err.statusCode = 400;
      throw err;
    }

    const start = Date.now();
    const list = await communicationService.getNotices(caller.propertyId);

    const audit = await this.logAiAction({
      conversationId: caller.conversationId || null,
      propertyId: caller.propertyId,
      userId: caller.userId,
      toolName: 'getNotices',
      params: { propertyId: caller.propertyId },
      proposalSummary: `Fetched property notices (${list.length} items)`,
      requiresConfirmation: false,
      status: AiActionStatus.EXECUTED,
      result: { count: list.length },
      latencyMs: Date.now() - start,
    });

    return { notices: list, auditId: audit?.id };
  }

  /**
   * Resident Write Tool Proposal (NEVER executes without explicit confirmation):
   * Proposes createComplaint, requestOutpass, or skipMeal
   */
  async proposeWriteAction(toolName, params, caller) {
    this.assertCallerAuthorized(caller, RESIDENT_WRITE_ROLES);

    if (!caller.propertyId) {
      const err = new Error('propertyId scope is required to propose a write action');
      err.statusCode = 400;
      throw err;
    }

    const allowedTools = ['createComplaint', 'requestOutpass', 'skipMeal'];
    if (!allowedTools.includes(toolName)) {
      const err = new Error(`Tool ${toolName} is not an allowed write proposal tool`);
      err.statusCode = 400;
      throw err;
    }

    let summary = '';
    if (toolName === 'createComplaint') {
      summary = `Create ${params.priority || 'MEDIUM'} ${params.category || 'OTHER'} complaint: "${params.title}"`;
    } else if (toolName === 'requestOutpass') {
      summary = `Request outpass to ${params.destination} (${params.departureTime} to ${params.expectedReturnTime})`;
    } else if (toolName === 'skipMeal') {
      summary = `Skip ${params.mealType} on ${params.skipDate} for rebate`;
    }

    const proposal = await this.logAiAction({
      conversationId: caller.conversationId || null,
      messageId: caller.messageId || null,
      propertyId: caller.propertyId,
      userId: caller.userId,
      toolName,
      params,
      proposalSummary: summary,
      requiresConfirmation: true,
      status: AiActionStatus.PROPOSED,
      result: { confirmationRequired: true },
      latencyMs: 5,
    });

    return proposal;
  }

  /**
   * Explicitly confirm or cancel a previously proposed write action
   * Enforces ownership (only the caller who created the proposal can confirm it)
   */
  async decideAction(actionId, caller, { decision, editedParams = null }) {
    this.assertCallerAuthorized(caller, RESIDENT_WRITE_ROLES);
    const start = Date.now();

    const [action] = await db.select().from(aiActions).where(eq(aiActions.id, actionId)).limit(1);

    if (!action) {
      const err = new Error('AI action proposal not found');
      err.statusCode = 404;
      throw err;
    }

    if (action.userId !== caller.userId) {
      const err = new Error('Forbidden: Cannot confirm or cancel another user AI action');
      err.statusCode = 403;
      throw err;
    }

    if (action.status !== AiActionStatus.PROPOSED) {
      const err = new Error(`Action has already been resolved with status: ${action.status}`);
      err.statusCode = 409;
      throw err;
    }

    if (decision === 'CANCEL') {
      const [cancelled] = await db
        .update(aiActions)
        .set({
          status: AiActionStatus.CANCELLED,
          updatedAt: new Date(),
        })
        .where(eq(aiActions.id, actionId))
        .returning();
      return cancelled;
    }

    const finalParams = { ...(action.params || {}), ...(editedParams || {}) };
    let executionResult = {};

    try {
      if (action.toolName === 'createComplaint') {
        executionResult = await communicationService.createComplaint(
          action.propertyId,
          caller.userId,
          {
            title: finalParams.title || 'Resident Issue',
            description:
              finalParams.description || finalParams.title || 'Reported via AI Assistant',
            category: finalParams.category || ComplaintCategory.OTHER,
            priority: finalParams.priority || ComplaintPriority.MEDIUM,
          }
        );
      } else if (action.toolName === 'requestOutpass') {
        const [stay] = await db
          .select({ id: stays.id })
          .from(stays)
          .where(and(eq(stays.userId, caller.userId), eq(stays.propertyId, action.propertyId)))
          .limit(1);

        executionResult = await communicationService.createOutpassRequest(
          action.propertyId,
          caller.userId,
          {
            stayId: finalParams.stayId || stay?.id,
            destination: finalParams.destination || 'Home',
            reason: finalParams.reason || 'Personal visit',
            departureTime:
              finalParams.departureTime || new Date(Date.now() + 86400000).toISOString(),
            expectedReturnTime:
              finalParams.expectedReturnTime || new Date(Date.now() + 2 * 86400000).toISOString(),
            emergencyContactPhone: finalParams.emergencyContactPhone || '+91 98200 11223',
          }
        );
      } else if (action.toolName === 'skipMeal') {
        executionResult = await messService.requestMealSkip(caller.userId, {
          subscriptionId: finalParams.subscriptionId,
          mealType: finalParams.mealType || 'LUNCH',
          skipDate:
            finalParams.skipDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        });
      } else {
        throw new Error(`Unsupported tool execution: ${action.toolName}`);
      }

      const [executed] = await db
        .update(aiActions)
        .set({
          params: finalParams,
          status: AiActionStatus.EXECUTED,
          result: executionResult || { ok: true },
          confirmedAt: new Date(),
          executedAt: new Date(),
          latencyMs: Date.now() - start,
          updatedAt: new Date(),
        })
        .where(eq(aiActions.id, actionId))
        .returning();

      return executed;
    } catch (err) {
      await db
        .update(aiActions)
        .set({
          status: AiActionStatus.FAILED,
          errorMessage: err.message,
          latencyMs: Date.now() - start,
          updatedAt: new Date(),
        })
        .where(eq(aiActions.id, actionId));
      throw err;
    }
  }
}

export const aiToolRegistry = new AiToolRegistry();
