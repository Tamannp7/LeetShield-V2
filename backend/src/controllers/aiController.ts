import { Response } from 'express';
import { Submission } from '../models/Submission';
import { AIReport } from '../models/AIReport';
import { AIInsight } from '../models/AIInsight';
import { AuthRequest } from '../middleware/auth';
import { normalizeCode, normalizeLanguage } from '../utils/codeNormalizer';
import { compareNormalized } from '../services/similarityService';
import { env } from '../config/env';
import { compareCodeWithAI, generateCodingInsights } from '../services/aiService';

export async function compareSubmissions(req: AuthRequest, res: Response): Promise<void> {
  const { currentSubmissionId, previousSubmissionId } = req.body;

  const current = await Submission.findOne({
    _id: currentSubmissionId,
    userId: req.userId,
  });

  if (!current) {
    res.status(404).json({ error: 'Current submission not found' });
    return;
  }

  let previous = previousSubmissionId
    ? await Submission.findOne({ _id: previousSubmissionId, userId: req.userId })
    : await Submission.findOne({
        userId: req.userId,
        questionSlug: current.questionSlug,
        submittedAt: { $lt: current.submittedAt },
      }).sort({ submittedAt: -1 });

  if (!previous) {
    res.status(404).json({ error: 'No previous submission found to compare against' });
    return;
  }

  if (!current.sourceCode || !previous.sourceCode) {
    res.status(400).json({
      error: 'Source code is unavailable for one or both submissions',
    });
    return;
  }

  if(String(current._id)===String(previous._id)||current.questionSlug!==previous.questionSlug||normalizeLanguage(current.language)!==normalizeLanguage(previous.language)){
    res.status(400).json({error:'Choose different submissions of the same question and language'});return;
  }
  // Return cached report if it exists
  const cached = await AIReport.findOne({
    userId: req.userId,
    previousSubmissionId: previous._id,
    currentSubmissionId: current._id,
  });

  if (cached && env.geminiApiKey) {
    res.json({ report: cached, cached: true, source:'gemini' });
    return;
  }

  const aiResult = await compareCodeWithAI({
    questionTitle: current.questionTitle,
    language: current.language,
    previousCode: previous.sourceCode,
    currentCode: current.sourceCode,
    deterministicScore: compareNormalized(normalizeCode(previous.sourceCode,previous.language),normalizeCode(current.sourceCode,current.language)),
  });

  if (!env.geminiApiKey||aiResult.algorithmicSimilarity===null||aiResult.structuralSimilarity===null){res.json({report:aiResult,cached:false,source:'deterministic'});return;}
  const report = await AIReport.create({
    userId: req.userId,
    previousSubmissionId: previous._id,
    currentSubmissionId: current._id,
    ...aiResult,
  });

  res.status(201).json({ report, cached: false, source:'gemini' });
}

export async function getAIReport(req: AuthRequest, res: Response): Promise<void> {
  const report = await AIReport.findOne({
    _id: req.params.id,
    userId: req.userId,
  });

  if (!report) {
    res.status(404).json({ error: 'AI report not found' });
    return;
  }

  res.json({ report });
}

export async function getOrGenerateInsights(req: AuthRequest, res: Response): Promise<void> {
  const { refresh } = req.body || {};

  if (!refresh && env.geminiApiKey) {
    const latest = await AIInsight.findOne({ userId: req.userId }).sort({ generatedAt: -1 });
    if (latest) {
      res.json({ insights: latest.insights, generatedAt: latest.generatedAt, cached: true, source:'gemini' });
      return;
    }
  }

  const submissions = await Submission.find({ userId: req.userId });
  const totalSubmissions = submissions.length;
  const duplicateSubmissions = submissions.filter(
    (s) => s.classification === 'EXACT_DUPLICATE' || s.classification === 'HIGHLY_SIMILAR'
  ).length;

  const unavailableSubmissions=submissions.filter(s=>!s.codeAvailable || s.classification==='UNAVAILABLE').length;
  const langCounts: Record<string, number> = {};
  const qCounts: Record<string, { title: string; count: number }> = {};

  for (const s of submissions) {
    langCounts[s.language] = (langCounts[s.language] || 0) + 1;
    const q = qCounts[s.questionSlug] || { title: s.questionTitle, count: 0 };
    q.count += 1;
    qCounts[s.questionSlug] = q;
  }

  const insights = await generateCodingInsights({
    summaryStats: {
      totalSubmissions,
      uniqueSubmissions: totalSubmissions - duplicateSubmissions - unavailableSubmissions,
      unavailableSubmissions,
      duplicateSubmissions,
      topLanguages: Object.entries(langCounts)
        .map(([language, count]) => ({ language, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      topRepeatedQuestions: Object.values(qCounts)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    },
  });

  if(!env.geminiApiKey){res.json({insights,generatedAt:new Date(),cached:false,source:'deterministic'});return;}
  const saved = await AIInsight.create({
    userId: req.userId,
    dateRange: 'all',
    insights,
    generatedAt: new Date(),
  });

  res.json({ insights: saved.insights, generatedAt: saved.generatedAt, cached: false, source:'gemini' });
}
