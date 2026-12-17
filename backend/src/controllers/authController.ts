import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { Submission } from '../models/Submission';
import { AIReport } from '../models/AIReport';
import { AIInsight } from '../models/AIInsight';
import { AuthRequest } from '../middleware/auth';
import { env } from '../config/env';

function signToken(userId: string): string {
  return jwt.sign({ userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function register(req: AuthRequest, res: Response): Promise<void> {
  const { email, password, name, leetcodeUsername } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409).json({ error: 'Email is already registered' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    email: email.toLowerCase(),
    passwordHash,
    name,
    leetcodeUsername,
  });

  const token = signToken(String(user._id));
  res.status(201).json({
    token,
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      leetcodeUsername: user.leetcodeUsername,
      extensionConnected: user.extensionConnected,
    },
  });
}

export async function login(req: AuthRequest, res: Response): Promise<void> {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = signToken(String(user._id));
  res.json({
    token,
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      leetcodeUsername: user.leetcodeUsername,
      extensionConnected: user.extensionConnected,
    },
  });
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  const user = await User.findById(req.userId).select('-passwordHash');
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({ user });
}

export async function updateProfile(req: AuthRequest, res: Response): Promise<void> {
  const { name, leetcodeUsername, aiPreferences } = req.body;
  const updates: Record<string, unknown> = {};

  if (name !== undefined) updates.name = name;
  if (leetcodeUsername !== undefined) updates.leetcodeUsername = leetcodeUsername;
  if (aiPreferences !== undefined) updates.aiPreferences = aiPreferences;

  const user = await User.findByIdAndUpdate(req.userId, updates, { new: true }).select(
    '-passwordHash'
  );
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({ user });
}

export async function deleteAccount(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.userId;
  await User.findByIdAndDelete(userId);
  await Promise.all([
    Submission.deleteMany({ userId }),
    AIReport.deleteMany({ userId }),
    AIInsight.deleteMany({ userId }),
  ]);

  res.json({ message: 'Account and all associated data deleted' });
}
