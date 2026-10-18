import { institutionService } from './service.js';

export class InstitutionController {
  async setVisibility(req, res, next) {
    try {
      const { propertyId } = req.params;
      const { isInstitutionOnly } = req.body;
      const updated = await institutionService.setInstitutionOnly(propertyId, isInstitutionOnly);
      res.json({ property: updated });
    } catch (err) {
      next(err);
    }
  }

  async bulkImport(req, res, next) {
    try {
      const { propertyId } = req.params;
      const { residents } = req.body;

      if (!Array.isArray(residents) || residents.length === 0) {
        return res.status(400).json({ error: 'residents must be a non-empty array' });
      }

      const result = await institutionService.bulkImportResidents(
        propertyId,
        req.user.id,
        residents
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getAllotments(req, res, next) {
    try {
      const { propertyId } = req.params;
      const allotments = await institutionService.getAllotments(propertyId);
      res.json({ allotments });
    } catch (err) {
      next(err);
    }
  }
}

export const institutionController = new InstitutionController();
