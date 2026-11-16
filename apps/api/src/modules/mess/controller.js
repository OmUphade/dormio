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

  // --- Phase 6.9: Billing & Invoices ---
  async generateInvoice(req, res, next) {
    try {
      const propertyId = req.params.propertyId;
      const { subscriptionId, billingMonth } = req.body;
      const invoice = await messService.generateMonthlyInvoice(
        propertyId,
        subscriptionId,
        billingMonth
      );
      res.status(201).json({ message: 'Monthly mess invoice generated', invoice });
    } catch (err) {
      next(err);
    }
  }

  async getBillingSummary(req, res, next) {
    try {
      const summary = await messService.getMessBillingSummary(
        req.params.propertyId,
        req.query.billingMonth
      );
      res.json({ summary });
    } catch (err) {
      next(err);
    }
  }

  async getMyInvoices(req, res, next) {
    try {
      const invoices = await messService.getMyInvoices(req.user.id);
      res.json({ invoices });
    } catch (err) {
      next(err);
    }
  }

  async payInvoice(req, res, next) {
    try {
      const { invoiceId } = req.params;
      const { upiUtr } = req.body;
      const invoice = await messService.payInvoice(invoiceId, req.user.id, upiUtr);
      res.json({ message: 'Mess invoice marked as paid', invoice });
    } catch (err) {
      next(err);
    }
  }

  // --- Phase 6.10: Feedback & Announcements ---
  async recordFeedback(req, res, next) {
    try {
      const feedback = await messService.recordFeedback(req.user.id, req.body);
      res.status(201).json({ message: 'Meal feedback submitted', feedback });
    } catch (err) {
      next(err);
    }
  }

  async getPropertyFeedback(req, res, next) {
    try {
      const result = await messService.getPropertyFeedback(req.params.propertyId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async createAnnouncement(req, res, next) {
    try {
      const announcement = await messService.createAnnouncement(req.params.propertyId, req.body);
      res.status(201).json({ message: 'Mess announcement published', announcement });
    } catch (err) {
      next(err);
    }
  }

  async getAnnouncements(req, res, next) {
    try {
      const announcements = await messService.getAnnouncements(req.params.propertyId);
      res.json({ announcements });
    } catch (err) {
      next(err);
    }
  }

  // --- Phase 6.11: Wastage & Dashboard ---
  async recordWastageLog(req, res, next) {
    try {
      const log = await messService.recordWastageLog(req.params.propertyId, req.body);
      res.status(201).json({ message: 'Wastage entry recorded', log });
    } catch (err) {
      next(err);
    }
  }

  async getWastageLogs(req, res, next) {
    try {
      const logs = await messService.getWastageLogs(req.params.propertyId);
      res.json({ logs });
    } catch (err) {
      next(err);
    }
  }

  async getDashboardMetrics(req, res, next) {
    try {
      const metrics = await messService.getMessDashboardMetrics(req.params.propertyId);
      res.json(metrics);
    } catch (err) {
      next(err);
    }
  }
}

export const messController = new MessController();
