import mongoose from 'mongoose';
import { Submission, SimilarityClassification } from '../models/Submission';
import { normalizeCode, hashNormalizedCode, normalizedTokens, normalizeLanguage } from '../utils/codeNormalizer';

const KEYWORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue',
  'return', 'class', 'struct', 'def', 'function', 'const', 'let', 'var',
  'int', 'long', 'double', 'float', 'bool', 'boolean', 'string', 'void',
  'public', 'private', 'protected', 'static', 'new', 'try', 'catch', 'throw',
  'import', 'from', 'export', 'true', 'false', 'null', 'None', 'in', 'of',
]);

function tokenize(code: string): string[] {
  const names = new Map<string, string>();
  return normalizedTokens(code).map(tok => {
    if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(tok) && !KEYWORDS.has(tok)) {
      if (!names.has(tok)) names.set(tok, 'ID'+names.size);
      return names.get(tok)!;
    }
    return tok;
  });
}

export function compareNormalized(a: string, b: string): number {
  return a === b ? 100 : Math.min(99, Math.round(diceCoefficient(tokenize(a), tokenize(b))*100));
}

function buildBigrams(tokens: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < tokens.length - 1; i++) {
    const key = `${tokens[i]}|${tokens[i + 1]}`;
    map.set(key, (map.get(key) || 0) + 1);
  }
  return map;
}

function diceCoefficient(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length < 2 || tokensB.length < 2) {
    return tokensA.join(' ') === tokensB.join(' ') ? 1 : 0;
  }
  const bigramsA = buildBigrams(tokensA);
  const bigramsB = buildBigrams(tokensB);

  let intersection = 0;
  for (const [key, countA] of bigramsA.entries()) {
    const countB = bigramsB.get(key) || 0;
    intersection += Math.min(countA, countB);
  }

  const total = tokensA.length - 1 + (tokensB.length - 1);
  return total > 0 ? (2 * intersection) / total : 0;
}

export interface DuplicateAnalysisResult {
  codeHash?: string;
  normalizedCode?: string;
  classification: SimilarityClassification;
  similarityScore: number;
  referenceSubmissionId?: mongoose.Types.ObjectId;
}

export async function analyzeSubmissionSimilarity(params: {
  userId: string;
  questionSlug: string;
  language: string;
  sourceCode?: string;
  before?:Date;
  excludeId?:string;
}): Promise<DuplicateAnalysisResult> {
  const { userId, questionSlug, language, sourceCode } = params;

  if (!sourceCode || sourceCode.trim().length === 0 || normalizeLanguage(language)==='unknown') {
    return {
      classification: 'UNAVAILABLE',
      similarityScore: 0,
    };
  }

  const normalizedCode = normalizeCode(sourceCode, language);
  const codeHash = hashNormalizedCode(normalizedCode);

  const allPrevious = await Submission.find({
    userId,
    questionSlug,
    codeAvailable: true,
    ...(params.before?{submittedAt:{$lte:params.before}}:{}),
    ...(params.excludeId?{_id:{$ne:params.excludeId}}:{}),
  })
    .sort({ submittedAt: -1 })
    .select('_id sourceCode normalizedCode codeHash language');

  const previousSubmissions = allPrevious.filter(sub=>normalizeLanguage(sub.language)===normalizeLanguage(language)).map(sub=>({
    _id:sub._id, normalizedCode:sub.sourceCode?normalizeCode(sub.sourceCode,language):sub.normalizedCode,
    codeHash:sub.sourceCode?hashNormalizedCode(normalizeCode(sub.sourceCode,language)):sub.codeHash,
  }));
  if (previousSubmissions.length === 0) {
    return {
      codeHash,
      normalizedCode,
      classification: 'NEW_SOLUTION',
      similarityScore: 0,
    };
  }

  // 1. Check for exact hash match
  const exactMatch = previousSubmissions.find((sub) => sub.codeHash === codeHash);
  if (exactMatch) {
    return {
      codeHash,
      normalizedCode,
      classification: 'EXACT_DUPLICATE',
      similarityScore: 100,
      referenceSubmissionId: exactMatch._id as mongoose.Types.ObjectId,
    };
  }

  // 2. Compute token-based similarity against previous submissions
  const currentTokens = tokenize(normalizedCode);
  let bestScore = 0;
  let bestMatchId: mongoose.Types.ObjectId | undefined;

  for (const prev of previousSubmissions.slice(0,50)) {
    if (!prev.normalizedCode) continue;
    const prevTokens = tokenize(prev.normalizedCode);
    const score = Math.min(99, Math.round(diceCoefficient(currentTokens, prevTokens) * 100));
    if (score > bestScore) {
      bestScore = score;
      bestMatchId = prev._id as mongoose.Types.ObjectId;
    }
  }

  let classification: SimilarityClassification = 'NEW_SOLUTION';
  if (bestScore >= 85) {
    classification = 'HIGHLY_SIMILAR';
  } else if (bestScore >= 55) {
    classification = 'MODIFIED_SOLUTION';
  }

  return {
    codeHash,
    normalizedCode,
    classification,
    similarityScore: bestScore,
    referenceSubmissionId: bestMatchId,
  };
}
