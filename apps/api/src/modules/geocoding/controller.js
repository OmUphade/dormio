import { geocodingService } from './service.js';

export class GeocodingController {
  async geocode(req, res, next) {
    try {
      const { q } = req.query;
      if (!q) {
        return res.status(400).json({ error: 'Query parameter q is required' });
      }

      const results = await geocodingService.geocode(q);
      res.json({ results });
    } catch (err) {
      next(err);
    }
  }

  async autocomplete(req, res, next) {
    try {
      const { q, city } = req.query;
      const suggestions = await geocodingService.searchSeed(q, city);
      res.json({ suggestions });
    } catch (err) {
      next(err);
    }
  }
}

export const geocodingController = new GeocodingController();
