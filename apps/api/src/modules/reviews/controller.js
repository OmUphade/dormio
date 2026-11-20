import { reviewsService } from './service.js';

export const reviewsController = {
  async createStayReview(req, res, next) {
    try {
      const result = await reviewsService.createStayReview(req.user.id, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async createMessReview(req, res, next) {
    try {
      const result = await reviewsService.createMessReview(req.user.id, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async createReply(req, res, next) {
    try {
      const propertyId = req.headers['x-property-id'] || req.propertyId;
      const result = await reviewsService.createReply(
        req.params.reviewId,
        req.user.id,
        propertyId,
        req.body
      );
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getPropertyReviews(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.query.propertyId;
      const result = await reviewsService.getPropertyReviews(propertyId, req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getTrustScore(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const result = await reviewsService.calculateTrustScore(propertyId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async voteHelpful(req, res, next) {
    try {
      const result = await reviewsService.voteHelpful(req.params.reviewId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};
