import { searchService } from './service.js';

export class SearchController {
  async search(req, res, next) {
    try {
      const results = await searchService.search(req.query);
      res.json(results);
    } catch (err) {
      next(err);
    }
  }

  async autocomplete(req, res, next) {
    try {
      const { q } = req.query;
      const suggestions = await searchService.autocomplete(q);
      res.json({ suggestions });
    } catch (err) {
      next(err);
    }
  }

  async getListingDetail(req, res, next) {
    try {
      const { slug } = req.params;
      const isAuthenticated = Boolean(req.user);
      const detail = await searchService.getBySlug(slug, isAuthenticated);

      if (!detail) {
        return res.status(404).json({ error: 'Listing not found or not published' });
      }

      res.json({ listing: detail });
    } catch (err) {
      next(err);
    }
  }
}

export const searchController = new SearchController();
