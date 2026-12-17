import { asyncHandler } from '../middleware/asyncHandler';
import { Router } from 'express';
import { listQuestions, getQuestionDetail } from '../controllers/questionController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listQuestions));
router.get('/:slug', asyncHandler(getQuestionDetail));
router.get('/:slug/submissions', asyncHandler(getQuestionDetail));

export default router;
