import { asyncHandler } from '../middleware/asyncHandler';
import { Router } from 'express';
import { z } from 'zod';
import {
  compareSubmissions,
  getAIReport,
  getOrGenerateInsights,
} from '../controllers/aiController';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

router.use(requireAuth);

const compareSchema = z.object({
  currentSubmissionId: z.string().min(1),
  previousSubmissionId: z.string().optional(),
});

router.post('/compare', validateBody(compareSchema), asyncHandler(compareSubmissions));
router.get('/reports/:id', asyncHandler(getAIReport));
router.post('/insights', asyncHandler(getOrGenerateInsights));

export default router;
