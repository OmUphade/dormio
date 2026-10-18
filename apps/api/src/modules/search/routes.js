import { Router } from 'express';
import { searchController } from './controller.js';

const router = Router();

// Public routes (accessible by guests and logged-in users)
router.get('/', (req, res, next) => searchController.search(req, res, next));
router.get('/autocomplete', (req, res, next) => searchController.autocomplete(req, res, next));
router.get('/listings/:slug', (req, res, next) =>
  searchController.getListingDetail(req, res, next)
);

export default router;
