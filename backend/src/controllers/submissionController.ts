import { Response } from 'express';
import { AIReport } from '../models/AIReport';
import { AIInsight } from '../models/AIInsight';
import { Submission } from '../models/Submission';
import { AuthRequest } from '../middleware/auth';

export async function listSubmissions(req: AuthRequest, res: Response): Promise<void> {
  const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
  const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit)) || 20));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { userId: req.userId };
  if (req.query.questionSlug) filter.questionSlug = String(req.query.questionSlug);
  if (req.query.classification) filter.classification = String(req.query.classification);
  if (req.query.language) filter.language = String(req.query.language);

  if (req.query.date) {
    const dayStart = new Date(String(req.query.date));
    if (!Number.isNaN(dayStart.getTime())) {
      dayStart.setUTCHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
      filter.submittedAt = { $gte: dayStart, $lt: dayEnd };
      filter.timestampSource={$in:['leetcode','observed']};
    }
  }

  const [items, total] = await Promise.all([
    Submission.find(filter).sort({ submittedAt: -1 }).skip(skip).limit(limit),
    Submission.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function getSubmissionById(req: AuthRequest, res: Response): Promise<void> {
  const submission = await Submission.findOne({
    _id: req.params.id,
    userId: req.userId,
  });

  if (!submission) {
    res.status(404).json({ error: 'Submission not found' });
    return;
  }

  res.json({ submission });
}

export async function getHeatmapData(req: AuthRequest, res: Response): Promise<void> {
  const days = Math.min(365, Math.max(7, Number(req.query.days) || 365));
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - days + 1);

  const submissions = await Submission.find({
    userId: req.userId,
    submittedAt: { $gte: startDate },
    timestampSource: { $in: ['leetcode','observed'] },
  }).select('submittedAt classification questionSlug codeAvailable');

  const dayMap = new Map<
    string,
    {
      date: string;
      total: number;
      unique: number;
      unavailable: number;
      exactDuplicates: number;
      similar: number;
      modified: number;
      questions: Set<string>;
    }
  >();

  for (const sub of submissions) {
    const dateKey = sub.submittedAt.toISOString().slice(0, 10);
    let entry = dayMap.get(dateKey);
    if (!entry) {
      entry = {
        date: dateKey,
        total: 0,
        unique: 0,
        unavailable: 0,
        exactDuplicates: 0,
        similar: 0,
        modified: 0,
        questions: new Set<string>(),
      };
      dayMap.set(dateKey, entry);
    }

    entry.total += 1;
    entry.questions.add(sub.questionSlug);

    if(!sub.codeAvailable || sub.classification==='UNAVAILABLE')entry.unavailable++;
    else if (sub.classification === 'EXACT_DUPLICATE') {
      entry.exactDuplicates += 1;
    } else if (sub.classification === 'HIGHLY_SIMILAR') {
      entry.similar += 1;
    } else if (sub.classification === 'MODIFIED_SOLUTION') {
      entry.modified += 1;
      entry.unique += 1;
    } else {
      entry.unique += 1;
    }
  }

  const heatmap = Array.from(dayMap.values())
    .map((entry) => {
      const duplicateCount = entry.exactDuplicates + entry.similar;
      return {
        date: entry.date,
        total: entry.total,
        unique: entry.unique,
        unavailable: entry.unavailable,
        duplicates: duplicateCount,
        exactDuplicates: entry.exactDuplicates,
        similar: entry.similar,
        modified: entry.modified,
        questionsAttempted: entry.questions.size,
        duplicateRatio: entry.total > 0 ? duplicateCount / Math.max(1,entry.total-entry.unavailable) : 0,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  res.json({ heatmap });
}

export async function deleteAllSubmissions(req: AuthRequest, res: Response): Promise<void> {
  await Promise.all([Submission.deleteMany({ userId: req.userId }),AIReport.deleteMany({userId:req.userId}),AIInsight.deleteMany({userId:req.userId})]);
  res.json({ message: 'All submission data deleted' });
}
