import { propertyService } from './service.js';

export class PropertyController {
  async create(req, res, next) {
    try {
      const property = await propertyService.createProperty(req.user.id, req.body);
      res.status(201).json({ property });
    } catch (err) {
      next(err);
    }
  }

  async listMine(req, res, next) {
    try {
      const properties = await propertyService.listUserProperties(req.user.id);
      res.json({ properties });
    } catch (err) {
      next(err);
    }
  }

  async getOne(req, res, next) {
    try {
      const property = await propertyService.getProperty(req.params.propertyId);
      if (!property) {
        return res.status(404).json({ error: 'Property not found' });
      }
      res.json({ property });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const updated = await propertyService.updateProperty(req.params.propertyId, req.body);
      res.json({ property: updated });
    } catch (err) {
      next(err);
    }
  }

  async updateFeatures(req, res, next) {
    try {
      const updated = await propertyService.updateFeatures(
        req.params.propertyId,
        req.body.features
      );
      res.json({ property: updated });
    } catch (err) {
      next(err);
    }
  }

  async confirmFreshness(req, res, next) {
    try {
      const updated = await propertyService.confirmFreshness(req.params.propertyId);
      res.json({ message: 'Inventory freshness confirmed', property: updated });
    } catch (err) {
      next(err);
    }
  }
}

export const propertyController = new PropertyController();
