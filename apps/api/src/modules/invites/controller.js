import { InvitesService } from './service.js';

export class InvitesController {
  static async createInvite(req, res, next) {
    try {
      const data = await InvitesService.createInvite(req.user, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async getInvite(req, res, next) {
    try {
      const data = await InvitesService.getInvite(req.params.token);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async acceptInvite(req, res, next) {
    try {
      const data = await InvitesService.acceptInvite(req.params.token, req.user);
      res.status(200).json({ success: true, ...data });
    } catch (err) {
      next(err);
    }
  }

  static async revokeInvite(req, res, next) {
    try {
      const data = await InvitesService.revokeInvite(req.params.id, req.user);
      res.status(200).json({ success: true, ...data });
    } catch (err) {
      next(err);
    }
  }
}
