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
}

export const messController = new MessController();
