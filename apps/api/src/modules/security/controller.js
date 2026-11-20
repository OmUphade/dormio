import { securityService } from './service.js';

export const securityController = {
  async generateResidentPass(req, res, next) {
    try {
      const result = await securityService.generateResidentPassToken(req.user.id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async scanPass(req, res, next) {
    try {
      const propertyId = req.propertyId || req.body.propertyId || req.headers['x-property-id'];
      if (!propertyId) {
        return res.status(400).json({ error: 'Property ID required' });
      }
      const result = await securityService.scanPass(req.user.id, propertyId, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async manualScan(req, res, next) {
    try {
      const propertyId = req.propertyId || req.body.propertyId || req.headers['x-property-id'];
      if (!propertyId) {
        return res.status(400).json({ error: 'Property ID required' });
      }
      const result = await securityService.manualScan(req.user.id, propertyId, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getCurfewConfig(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await securityService.getCurfewConfig(propertyId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async updateCurfewConfig(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await securityService.updateCurfewConfig(propertyId, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async verifyVisitorPass(req, res, next) {
    try {
      const propertyId = req.propertyId || req.body.propertyId || req.headers['x-property-id'];
      const result = await securityService.verifyVisitorPass(req.user.id, propertyId, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async registerWalkInVisitor(req, res, next) {
    try {
      const propertyId = req.propertyId || req.body.propertyId || req.headers['x-property-id'];
      const result = await securityService.registerWalkInVisitor(req.user.id, propertyId, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async checkoutWalkInVisitor(req, res, next) {
    try {
      const propertyId = req.propertyId || req.headers['x-property-id'];
      const result = await securityService.checkoutWalkInVisitor(
        req.params.id,
        req.user.id,
        propertyId
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getActiveVisitors(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await securityService.getActiveVisitors(propertyId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getGateEvents(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await securityService.getGateEvents(propertyId, req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async createIncident(req, res, next) {
    try {
      const propertyId = req.body.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await securityService.createIncident(propertyId, req.user.id, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getIncidents(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await securityService.getIncidents(propertyId, req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getIncidentById(req, res, next) {
    try {
      const result = await securityService.getIncidentById(req.params.id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async updateIncidentStatus(req, res, next) {
    try {
      const result = await securityService.updateIncidentStatus(
        req.params.id,
        req.user.id,
        req.body
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};
