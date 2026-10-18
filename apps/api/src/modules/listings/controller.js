import { listingService } from './service.js';

export class ListingController {
  async create(req, res, next) {
    try {
      const { propertyId } = req.params;
      const listing = await listingService.createDraft(propertyId, req.body);
      res.status(201).json({ listing });
    } catch (err) {
      next(err);
    }
  }

  async getDetails(req, res, next) {
    try {
      const details = await listingService.getListingDetails(req.params.listingId);
      if (!details) {
        return res.status(404).json({ error: 'Listing not found' });
      }
      res.json({ listing: details });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const updated = await listingService.updateListing(req.params.listingId, req.body);
      res.json({ listing: updated });
    } catch (err) {
      next(err);
    }
  }

  async submitForReview(req, res, next) {
    try {
      const updated = await listingService.submitForReview(req.params.listingId);
      res.json({ message: 'Listing submitted for platform review', listing: updated });
    } catch (err) {
      next(err);
    }
  }

  async addAmenity(req, res, next) {
    try {
      const { propertyId, listingId } = req.params;
      const item = await listingService.addAmenity(listingId, propertyId, req.body);
      res.status(201).json({ amenity: item });
    } catch (err) {
      next(err);
    }
  }

  async addRule(req, res, next) {
    try {
      const { propertyId, listingId } = req.params;
      const item = await listingService.addRule(listingId, propertyId, req.body);
      res.status(201).json({ rule: item });
    } catch (err) {
      next(err);
    }
  }

  async setCurfew(req, res, next) {
    try {
      const { propertyId, listingId } = req.params;
      const item = await listingService.setCurfewRule(listingId, propertyId, req.body);
      res.json({ curfewRule: item });
    } catch (err) {
      next(err);
    }
  }

  async addNearbyPlace(req, res, next) {
    try {
      const { propertyId, listingId } = req.params;
      const item = await listingService.addNearbyPlace(listingId, propertyId, req.body);
      res.status(201).json({ nearbyPlace: item });
    } catch (err) {
      next(err);
    }
  }
}

export const listingController = new ListingController();
