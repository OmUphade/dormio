import { leadsService } from './service.js';

export class LeadsController {
  async createEnquiry(req, res, next) {
    try {
      const { propertyId, listingId } = req.body;
      const userId = req.user?.id || null;
      const enquiry = await leadsService.createEnquiry(propertyId, listingId, userId, req.body);
      res.status(201).json({ enquiry });
    } catch (err) {
      next(err);
    }
  }

  async scheduleVisit(req, res, next) {
    try {
      const { propertyId, listingId } = req.body;
      const userId = req.user?.id || null;
      const visit = await leadsService.scheduleVisit(propertyId, listingId, userId, req.body);
      res.status(201).json({ visitRequest: visit });
    } catch (err) {
      next(err);
    }
  }

  async getOwnerLeads(req, res, next) {
    try {
      const { propertyId } = req.params;
      const leads = await leadsService.getOwnerLeads(propertyId);
      res.json(leads);
    } catch (err) {
      next(err);
    }
  }

  async updateEnquiryStatus(req, res, next) {
    try {
      const { enquiryId } = req.params;
      const { status } = req.body;
      const updated = await leadsService.updateEnquiryStatus(enquiryId, status);
      res.json({ enquiry: updated });
    } catch (err) {
      next(err);
    }
  }

  async toggleSave(req, res, next) {
    try {
      const { listingId } = req.params;
      const result = await leadsService.toggleSaveListing(req.user.id, listingId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getSaved(req, res, next) {
    try {
      const listings = await leadsService.getSavedListings(req.user.id);
      res.json({ savedListings: listings });
    } catch (err) {
      next(err);
    }
  }
}

export const leadsController = new LeadsController();
