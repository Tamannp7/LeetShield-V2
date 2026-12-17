import { asyncHandler } from '../middleware/asyncHandler';
import { Router } from 'express';
import {
  listSubmissions,
  getSubmissionById,
  getHeatmapData,
  deleteAllSubmissions,
} from '../controllers/submissionController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listSubmissions));
router.get('/history', asyncHandler(listSubmissions));
router.get('/heatmap', asyncHandler(getHeatmapData));
router.get('/:id', asyncHandler(getSubmissionById));
router.delete('/', asyncHandler(deleteAllSubmissions));

export default router;
