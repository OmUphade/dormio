import { moderationService } from './service.js';

export class ModerationController {
  async getPendingKyc(req, res, next) {
    try {
      const items = await moderationService.getPendingOwnerKyc();
      res.json({ pendingKyc: items });
    } catch (err) {
      next(err);
    }
  }

  async reviewKyc(req, res, next) {
    try {
      const { orgId } = req.params;
      const { approved, notes } = req.body;
      const result = await moderationService.reviewOwnerKyc(orgId, { approved, notes });
      res.json({ organization: result });
    } catch (err) {
      next(err);
    }
  }

  async getPendingListings(req, res, next) {
    try {
      const items = await moderationService.getPendingListings();
      res.json({ pendingListings: items });
    } catch (err) {
      next(err);
    }
  }

  async reviewListing(req, res, next) {
    try {
      const { listingId } = req.params;
      const { approved, reason } = req.body;
      const result = await moderationService.reviewListing(listingId, { approved, reason });
      res.json({ listing: result });
    } catch (err) {
      next(err);
    }
  }

  async createReport(req, res, next) {
    try {
      const result = await moderationService.createReport(req.user.id, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getReports(req, res, next) {
    try {
      const items = await moderationService.getReports(req.query);
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }

  async resolveReport(req, res, next) {
    try {
      const { id } = req.params;
      const result = await moderationService.resolveReport(id, req.user.id, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

export const moderationController = new ModerationController();
