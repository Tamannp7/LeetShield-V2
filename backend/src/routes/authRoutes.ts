import { asyncHandler } from '../middleware/asyncHandler';
import { Router } from 'express';
import { z } from 'zod';
import {
  register,
  login,
  getMe,
  updateProfile,
  deleteAccount,
} from '../controllers/authController';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72).refine(value=>Buffer.byteLength(value,'utf8')<=72,'Password must be at most 72 UTF-8 bytes'),
  name: z.string().min(2).max(80),
  leetcodeUsername: z.string().min(1).max(60).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(72).refine(value=>Buffer.byteLength(value,'utf8')<=72,'Invalid password length'),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  leetcodeUsername: z.string().max(60).optional(),
  aiPreferences: z
    .object({
      autoAnalyze: z.boolean(),
    })
    .optional(),
});

router.post('/register', validateBody(registerSchema), asyncHandler(register));
router.post('/login', validateBody(loginSchema), asyncHandler(login));
router.get('/me', requireAuth, asyncHandler(getMe));
router.patch('/me', requireAuth, validateBody(updateProfileSchema), asyncHandler(updateProfile));
router.delete('/me', requireAuth, asyncHandler(deleteAccount));

export default router;
