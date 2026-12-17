import { Response } from 'express';
import { User } from '../models/User';
import { AIInsight } from '../models/AIInsight';
import { Submission } from '../models/Submission';
import { AuthRequest } from '../middleware/auth';
import { analyzeSubmissionSimilarity } from '../services/similarityService';

export async function connectExtension(req: AuthRequest, res: Response): Promise<void> {
  const { leetcodeUsername } = req.body;

  const user = await User.findByIdAndUpdate(
    req.userId,
    {
      extensionConnected: true,
      extensionLastSync: new Date(),
      ...(leetcodeUsername ? { leetcodeUsername } : {}),
    },
    { new: true }
  ).select('-passwordHash');

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({
    connected: true,
    accountId: String(user._id),
    leetcodeUsername: user.leetcodeUsername,
    lastSync: user.extensionLastSync,
  });
}

export async function getExtensionStatus(req: AuthRequest, res: Response): Promise<void> {
  const user = await User.findById(req.userId).select(
    'extensionConnected extensionLastSync leetcodeUsername'
  );
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const todaySubmissions = await Submission.find({
    userId: req.userId,
    submittedAt: { $gte: startOfDay },
    timestampSource: { $in: ['leetcode','observed'] },
  }).sort({ submittedAt: -1 });

  const todayTotal = todaySubmissions.length;
  const todayDuplicates = todaySubmissions.filter(
    (s) => s.classification === 'EXACT_DUPLICATE' || s.classification === 'HIGHLY_SIMILAR'
  ).length;
  const todayUnavailable=todaySubmissions.filter(s=>!s.codeAvailable || s.classification==='UNAVAILABLE').length;
  const todayUnique = todayTotal - todayDuplicates-todayUnavailable;
  const latestDuplicate = todaySubmissions.find(
    (s) => s.classification === 'EXACT_DUPLICATE' || s.classification === 'HIGHLY_SIMILAR'
  );

  res.json({
    connected: user.extensionConnected,
    accountId: String(user._id),
    leetcodeUsername: user.leetcodeUsername || null,
    lastSync: user.extensionLastSync || null,
    today: {
      total: todayTotal,
      unique: todayUnique,
      duplicates: todayDuplicates,
      unavailable: todayUnavailable,
    },
    latestDuplicate: latestDuplicate
      ? {
          id: latestDuplicate._id,
          questionTitle: latestDuplicate.questionTitle,
          questionSlug: latestDuplicate.questionSlug,
          classification: latestDuplicate.classification,
          similarityScore: latestDuplicate.similarityScore,
          submittedAt: latestDuplicate.submittedAt,
        }
      : null,
  });
}

export async function disconnectExtension(req: AuthRequest, res: Response): Promise<void> {
  await User.findByIdAndUpdate(req.userId, { extensionConnected: false });
  res.json({ connected: false });
}

export async function ingestSubmission(req: AuthRequest, res: Response): Promise<void> {
  const {
    leetcodeSubmissionId,
    questionId,
    questionTitle,
    questionSlug,
    difficulty,
    language,
    sourceCode,
    submittedAt,
    timestampSource,
    verdict,
  } = req.body;

  if(!await User.exists({_id:req.userId,extensionConnected:true})){
    res.status(403).json({error:'Connect your extension before syncing'});return;
  }
  const capturedAt = new Date();
  if(submittedAt && new Date(submittedAt).getTime()>capturedAt.getTime()+300000){
    res.status(400).json({error:'Submission timestamp cannot be in the future'});return;
  }
  // Idempotency check: prevent duplicate insertion of the same LeetCode submission
  const existing = await Submission.findOne({
    userId: req.userId,
    leetcodeSubmissionId,
  });

  if (existing) {
    // Metadata-only captures can be upgraded by a later verified detail capture.
    if((!existing.codeAvailable || existing.classification==='UNAVAILABLE') && sourceCode?.trim() && language.toLowerCase()!=='unknown') {
      const analysis=await analyzeSubmissionSimilarity({userId:String(req.userId),questionSlug:existing.questionSlug,language,sourceCode,before:submittedAt?new Date(submittedAt):existing.submittedAt,excludeId:String(existing._id)});
      Object.assign(existing,analysis,{sourceCode,language,codeAvailable:true});
    }
    if(submittedAt && timestampSource==='leetcode'){existing.submittedAt=new Date(submittedAt);existing.timestampSource='leetcode';}
    if(verdict && verdict!=='Unknown' && verdict!=='Submitted')existing.verdict=verdict;
    await existing.save();
    await AIInsight.deleteMany({userId:req.userId});
    res.status(200).json({
      duplicateEvent: true,
      submission: existing,
    });
    return;
  }

  const analysis = await analyzeSubmissionSimilarity({
    userId: String(req.userId),
    questionSlug,
    language,
    sourceCode,
    before:submittedAt?new Date(submittedAt):capturedAt,
  });

  const submission = await Submission.create({
    userId: req.userId,
    leetcodeSubmissionId,
    questionId,
    questionTitle,
    questionSlug,
    difficulty: difficulty || 'Unknown',
    language,
    sourceCode,
    codeAvailable: Boolean(sourceCode && sourceCode.trim().length > 0),
    submittedAt: submittedAt ? new Date(submittedAt) : capturedAt,
    timestampSource: submittedAt && (timestampSource==='leetcode'||timestampSource==='observed')?timestampSource:'captured',
    capturedAt,
    verdict: verdict || 'Unknown',
    codeHash: analysis.codeHash,
    normalizedCode: analysis.normalizedCode,
    classification: analysis.classification,
    similarityScore: analysis.similarityScore,
    referenceSubmissionId: analysis.referenceSubmissionId,
  });

  if(!await User.exists({_id:req.userId})){await Submission.deleteOne({_id:submission._id});res.status(401).json({error:'Account deleted'});return;}
  await AIInsight.deleteMany({userId:req.userId});
  await User.findByIdAndUpdate(req.userId, {
    extensionConnected: true,
    extensionLastSync: new Date(),
  });

  res.status(201).json({
    duplicateEvent: false,
    submission,
  });
}
