import { asyncHandler } from '../middleware/asyncHandler';
import { Router } from 'express';
import {
  getOverview,
  getDailyAnalytics,
  getLanguageDistribution,
} from '../controllers/analyticsController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/overview', asyncHandler(getOverview));
router.get('/daily', asyncHandler(getDailyAnalytics));
router.get('/languages', asyncHandler(getLanguageDistribution));

export default router;
