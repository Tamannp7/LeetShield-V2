import { Response } from 'express';
import { Submission } from '../models/Submission';
import { AuthRequest } from '../middleware/auth';

export async function getOverview(req: AuthRequest, res: Response): Promise<void> {
  const submissions = await Submission.find({ userId: req.userId }).sort({ submittedAt: -1 });

  const totalSubmissions = submissions.length;
  const questionCounts = new Map<string, { title: string; slug: string; count: number }>();
  let duplicateSubmissions = 0;
  let similaritySum = 0;
  let unavailableSubmissions = 0;

  for (const sub of submissions) {
    if(!sub.codeAvailable || sub.classification==='UNAVAILABLE')unavailableSubmissions++;
    else similaritySum += sub.similarityScore || 0;
    if (sub.classification === 'EXACT_DUPLICATE' || sub.classification === 'HIGHLY_SIMILAR') {
      duplicateSubmissions += 1;
    }

    const q = questionCounts.get(sub.questionSlug) || {
      title: sub.questionTitle,
      slug: sub.questionSlug,
      count: 0,
    };
    q.count += 1;
    questionCounts.set(sub.questionSlug, q);
  }

  let mostRepeatedQuestion: { title: string; slug: string; count: number } | null = null;
  for (const q of questionCounts.values()) {
    if (!mostRepeatedQuestion || q.count > mostRepeatedQuestion.count) {
      mostRepeatedQuestion = q;
    }
  }

  res.json({
    totalQuestionsAttempted: questionCounts.size,
    totalSubmissions,
    uniqueSubmissions: totalSubmissions - duplicateSubmissions - unavailableSubmissions,
    unavailableSubmissions,
    duplicateSubmissions,
    averageSimilarity: totalSubmissions > unavailableSubmissions ? Math.round(similaritySum / (totalSubmissions-unavailableSubmissions)) : 0,
    mostRepeatedQuestion,
    recentActivity: submissions.slice(0, 10),
  });
}

export async function getDailyAnalytics(req: AuthRequest, res: Response): Promise<void> {
  const days = Math.min(90, Math.max(7, Number(req.query.days) || 30));
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - days + 1);

  const submissions = await Submission.find({
    userId: req.userId,
    submittedAt: { $gte: startDate },
    timestampSource: { $in: ['leetcode','observed'] },
  }).select('submittedAt classification codeAvailable');

  const dailyMap = new Map<string, { date: string; unique: number; duplicate: number; unavailable: number }>();

  for (const sub of submissions) {
    const key = sub.submittedAt.toISOString().slice(0, 10);
    const entry = dailyMap.get(key) || { date: key, unique: 0, duplicate: 0, unavailable: 0 };
    if(!sub.codeAvailable || sub.classification==='UNAVAILABLE')entry.unavailable++;
    else if (sub.classification === 'EXACT_DUPLICATE' || sub.classification === 'HIGHLY_SIMILAR') {
      entry.duplicate += 1;
    } else {
      entry.unique += 1;
    }
    dailyMap.set(key, entry);
  }

  const daily = Array.from({length:Math.floor(days)},(_,i)=>{
    const date=new Date(startDate);date.setUTCDate(date.getUTCDate()+i);
    const key=date.toISOString().slice(0,10);
    return dailyMap.get(key)||{date:key,unique:0,duplicate:0,unavailable:0};
  });
  res.json({ daily });
}

export async function getLanguageDistribution(req: AuthRequest, res: Response): Promise<void> {
  const submissions = await Submission.find({ userId: req.userId }).select('language');
  const counts: Record<string, number> = {};

  for (const sub of submissions) {
    counts[sub.language] = (counts[sub.language] || 0) + 1;
  }

  const languages = Object.entries(counts)
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count);

  res.json({ languages });
}
