import { messService } from './service.js';

export class MessController {
  async getProfile(req, res, next) {
    try {
      const profile = await messService.getMessProfile(req.params.propertyId);
      if (!profile) {
        return res.status(404).json({ error: 'Mess profile not found' });
      }
      res.json({ data: profile });
    } catch (err) {
      next(err);
    }
  }

  async upsertProfile(req, res, next) {
    try {
      const profile = await messService.upsertMessProfile(req.params.propertyId, req.body);
      res.status(200).json({ message: 'Mess profile updated', profile });
    } catch (err) {
      next(err);
    }
  }

  async linkMess(req, res, next) {
    try {
      const { hostelPropertyId, messPropertyId } = req.body;
      const updated = await messService.linkMess(hostelPropertyId, messPropertyId);
      res.json({ message: 'Mess link updated', property: updated });
    } catch (err) {
      next(err);
    }
  }

  async getLinkedMess(req, res, next) {
    try {
      const linked = await messService.getLinkedMess(req.params.propertyId);
      res.json({ linkedMess: linked });
    } catch (err) {
      next(err);
    }
  }

  async listPlans(req, res, next) {
    try {
      const plans = await messService.listPlans(req.params.propertyId);
      res.json({ plans });
    } catch (err) {
      next(err);
    }
  }

  async createPlan(req, res, next) {
    try {
      const plan = await messService.createPlan(req.params.propertyId, req.body);
      res.status(201).json({ message: 'Mess plan created', plan });
    } catch (err) {
      next(err);
    }
  }

  async getMenu(req, res, next) {
    try {
      const menus = await messService.getWeeklyMenu(req.params.propertyId);
      res.json({ menus });
    } catch (err) {
      next(err);
    }
  }

  async saveMenu(req, res, next) {
    try {
      const menus = await messService.saveWeeklyMenu(req.params.propertyId, req.body.menus);
      res.json({ message: 'Weekly menu saved', menus });
    } catch (err) {
      next(err);
    }
  }

  async createSubscription(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const userId = req.user.id;
      const sub = await messService.createSubscription(userId, propertyId, req.body);
      res.status(201).json({ message: 'Mess subscription created', subscription: sub });
    } catch (err) {
      next(err);
    }
  }

  async verifySubscriptionPayment(req, res, next) {
    try {
      const subscriptionId = req.params.subscriptionId || req.body.subscriptionId;
      const verified = await messService.verifySubscriptionPayment(subscriptionId, req.body);
      res.json({ message: 'Mess subscription payment verified', subscription: verified });
    } catch (err) {
      next(err);
    }
  }

  async getMySubscriptions(req, res, next) {
    try {
      const subs = await messService.getMySubscriptions(req.user.id);
      res.json({ subscriptions: subs });
    } catch (err) {
      next(err);
    }
  }

  async listSubscriptions(req, res, next) {
    try {
      const subs = await messService.listPropertySubscriptions(
        req.params.propertyId,
        req.query.status
      );
      res.json({ subscriptions: subs });
    } catch (err) {
      next(err);
    }
  }

  async createCoupons(req, res, next) {
    try {
      const coupons = await messService.createCouponTokens(req.user.id, req.body);
      res.status(201).json({ message: 'Meal coupons generated', coupons });
    } catch (err) {
      next(err);
    }
  }

  async getMyCoupons(req, res, next) {
    try {
      const coupons = await messService.getMyCoupons(req.user.id);
      res.json({ coupons });
    } catch (err) {
      next(err);
    }
  }

  async getCouponByToken(req, res, next) {
    try {
      const token = await messService.getCouponByToken(req.params.tokenCode);
      if (!token) {
        return res.status(404).json({ error: 'Meal coupon token not found' });
      }
      res.json({ token });
    } catch (err) {
      next(err);
    }
  }

  async recordScan(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const staffId = req.user.id;
      const result = await messService.recordMealScan(propertyId, staffId, req.body);
      res.status(201).json({ message: 'Meal scan approved', scan: result });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async getTodayScans(req, res, next) {
    try {
      const scans = await messService.getTodayScans(req.params.propertyId, req.query.date);
      res.json({ scans });
    } catch (err) {
      next(err);
    }
  }

  async requestMealSkip(req, res, next) {
    try {
      const skip = await messService.requestMealSkip(req.user.id, req.body);
      res.status(201).json({ message: 'Meal skip request approved', skip });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async getMySkips(req, res, next) {
    try {
      const skips = await messService.getMySkips(req.user.id);
      res.json({ skips });
    } catch (err) {
      next(err);
    }
  }

  async getPropertySkips(req, res, next) {
    try {
      const skips = await messService.getPropertySkips(req.params.propertyId, req.query.date);
      res.json({ skips });
    } catch (err) {
      next(err);
    }
  }
}

export const messController = new MessController();
