import { cctvService } from './service.js';

export const cctvController = {
  async createCamera(req, res, next) {
    try {
      const propertyId = req.body.propertyId || req.propertyId || req.headers['x-property-id'];
      if (!propertyId) return res.status(400).json({ error: 'Property ID required' });
      const result = await cctvService.createCamera(propertyId, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getCameras(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await cctvService.getCameras(propertyId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getCameraById(req, res, next) {
    try {
      const result = await cctvService.getCameraById(req.params.id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async updateCamera(req, res, next) {
    try {
      const result = await cctvService.updateCamera(req.params.id, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async deleteCamera(req, res, next) {
    try {
      const result = await cctvService.deleteCamera(req.params.id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async generatePairingToken(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await cctvService.generatePairingToken(propertyId);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async pairEdgeConnector(req, res, next) {
    try {
      const result = await cctvService.pairEdgeConnector({
        ...req.body,
        connectorIp: req.ip,
      });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getSignedStreamToken(req, res, next) {
    try {
      const cameraId = req.params.cameraId;
      const userRole = req.user.role;
      const clientIp = req.ip || req.headers['x-forwarded-for'];
      const userAgent = req.headers['user-agent'];

      const result = await cctvService.generateSignedStreamUrl(
        cameraId,
        req.user.id,
        userRole,
        clientIp,
        userAgent
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getViewAuditLogs(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.propertyId || req.headers['x-property-id'];
      const result = await cctvService.getViewAuditLogs(propertyId, req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};
