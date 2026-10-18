import { Router } from 'express';
import { geocodingController } from './controller.js';

const router = Router();

router.get('/search', (req, res, next) => geocodingController.geocode(req, res, next));
router.get('/autocomplete', (req, res, next) => geocodingController.autocomplete(req, res, next));

export default router;
