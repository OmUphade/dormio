import { UsersService } from './service.js';

export class UsersController {
  static async getProfile(req, res, next) {
    try {
      const data = await UsersService.getProfile(req.user.id);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const data = await UsersService.updateProfile(req.user.id, req.body);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async presignKycUpload(req, res, next) {
    try {
      const data = await UsersService.presignKycUpload(req.user.id, req.body);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async submitKyc(req, res, next) {
    try {
      const data = await UsersService.submitKyc(req.user.id, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async getPendingKyc(req, res, next) {
    try {
      const data = await UsersService.getPendingKyc();
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async reviewKyc(req, res, next) {
    try {
      const data = await UsersService.reviewKyc(req.user.id, req.params.id, req.body);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async getKycDownloadUrl(req, res, next) {
    try {
      const data = await UsersService.getKycDownloadUrl(req.params.id, req.user);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}
