import { asyncHandler } from '../middleware/asyncHandler';
import { Router } from 'express';
import { z } from 'zod';
import {
  connectExtension,
  getExtensionStatus,
  disconnectExtension,
  ingestSubmission,
} from '../controllers/extensionController';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const connectSchema = z.object({
  leetcodeUsername: z.string().min(1).max(60).optional(),
});

const ingestSchema = z.object({
  leetcodeSubmissionId: z.string().min(1),
  questionId: z.string().min(1),
  questionTitle: z.string().trim().min(1).max(300),
  questionSlug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).max(200),
  difficulty: z.enum(['Easy', 'Medium', 'Hard', 'Unknown']).optional(),
  language: z.string().trim().min(1).max(40),
  sourceCode: z.string().max(500000).optional(),
  submittedAt: z.string().datetime({offset:true}).optional(),
  timestampSource: z.enum(['leetcode','observed','captured']).optional(),
  verdict: z.string().optional(),
});

router.post('/connect', requireAuth, validateBody(connectSchema), asyncHandler(connectExtension));
router.get('/status', requireAuth, asyncHandler(getExtensionStatus));
router.post('/disconnect', requireAuth, asyncHandler(disconnectExtension));
router.post('/submissions', requireAuth, validateBody(ingestSchema), asyncHandler(ingestSubmission));

export default router;
