import { Response } from 'express';
import { Submission } from '../models/Submission';
import { AuthRequest } from '../middleware/auth';

export async function listQuestions(req: AuthRequest, res: Response): Promise<void> {
  const submissions = await Submission.find({ userId: req.userId }).sort({ submittedAt: -1 });

  const questionMap = new Map<
    string,
    {
      questionId: string;
      questionTitle: string;
      questionSlug: string;
      difficulty: string;
      totalSubmissions: number;
      uniqueSubmissions: number;
      unavailableSubmissions: number;
      duplicateSubmissions: number;
      modifiedSolutions: number;
      languages: Set<string>;
      firstSubmittedAt: Date;
      latestSubmittedAt: Date;
    }
  >();

  for (const sub of submissions) {
    let q = questionMap.get(sub.questionSlug);
    if (!q) {
      q = {
        questionId: sub.questionId,
        questionTitle: sub.questionTitle,
        questionSlug: sub.questionSlug,
        difficulty: sub.difficulty || 'Unknown',
        totalSubmissions: 0,
        uniqueSubmissions: 0,
        unavailableSubmissions: 0,
        duplicateSubmissions: 0,
        modifiedSolutions: 0,
        languages: new Set<string>(),
        firstSubmittedAt: sub.submittedAt,
        latestSubmittedAt: sub.submittedAt,
      };
      questionMap.set(sub.questionSlug, q);
    }

    q.totalSubmissions += 1;
    q.languages.add(sub.language);

    if (sub.submittedAt < q.firstSubmittedAt) q.firstSubmittedAt = sub.submittedAt;
    if (sub.submittedAt > q.latestSubmittedAt) q.latestSubmittedAt = sub.submittedAt;

    if(!sub.codeAvailable || sub.classification==='UNAVAILABLE')q.unavailableSubmissions++;
    else if (sub.classification === 'EXACT_DUPLICATE' || sub.classification === 'HIGHLY_SIMILAR') {
      q.duplicateSubmissions += 1;
    } else if (sub.classification === 'MODIFIED_SOLUTION') {
      q.modifiedSolutions += 1;
      q.uniqueSubmissions += 1;
    } else {
      q.uniqueSubmissions += 1;
    }
  }

  const questions = Array.from(questionMap.values()).map((q) => ({
    ...q,
    languages: Array.from(q.languages),
  }));

  res.json({ questions });
}

export async function getQuestionDetail(req: AuthRequest, res: Response): Promise<void> {
  const { slug } = req.params;
  const submissions = await Submission.find({
    userId: req.userId,
    questionSlug: slug,
  }).sort({ submittedAt: 1 });

  if (submissions.length === 0) {
    res.status(404).json({ error: 'Question not found in your submission history' });
    return;
  }

  const first = submissions[0];
  const latest = submissions[submissions.length - 1];
  const languageCounts: Record<string, number> = {};
  let duplicates = 0;
  let modified = 0;
  let unique = 0;
  let unavailable=0;

  for (const sub of submissions) {
    languageCounts[sub.language] = (languageCounts[sub.language] || 0) + 1;
    if(!sub.codeAvailable || sub.classification==='UNAVAILABLE')unavailable++;
    else if (sub.classification === 'EXACT_DUPLICATE' || sub.classification === 'HIGHLY_SIMILAR') {
      duplicates += 1;
    } else if (sub.classification === 'MODIFIED_SOLUTION') {
      modified += 1;
      unique += 1;
    } else {
      unique += 1;
    }
  }

  res.json({
    question: {
      questionId: first.questionId,
      questionTitle: first.questionTitle,
      questionSlug: first.questionSlug,
      difficulty: first.difficulty || 'Unknown',
      totalSubmissions: submissions.length,
      uniqueSubmissions: unique,
      unavailableSubmissions: unavailable,
      duplicateSubmissions: duplicates,
      modifiedSolutions: modified,
      firstSubmittedAt: first.submittedAt,
      latestSubmittedAt: latest.submittedAt,
      languageDistribution: Object.entries(languageCounts).map(([language, count]) => ({
        language,
        count,
      })),
    },
    submissions,
  });
}
