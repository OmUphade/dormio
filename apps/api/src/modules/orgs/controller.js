import { orgService } from './service.js';

export class OrgController {
  async create(req, res, next) {
    try {
      const org = await orgService.createOrg(req.user.id, req.body);
      res.status(201).json({ organization: org });
    } catch (err) {
      next(err);
    }
  }

  async listMine(req, res, next) {
    try {
      const orgs = await orgService.getMyOrgs(req.user.id);
      res.json({ organizations: orgs });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const { orgId } = req.params;
      const updated = await orgService.updateOrg(orgId, req.body);
      res.json({ organization: updated });
    } catch (err) {
      next(err);
    }
  }

  async submitKyc(req, res, next) {
    try {
      const { orgId } = req.params;
      const doc = await orgService.submitKyc(orgId, req.user.id, req.body);
      res.status(201).json({ document: doc });
    } catch (err) {
      next(err);
    }
  }
}

export const orgController = new OrgController();
