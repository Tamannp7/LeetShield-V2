import mongoose, { Document, Schema } from 'mongoose';

export type SimilarityClassification =
  | 'EXACT_DUPLICATE'
  | 'HIGHLY_SIMILAR'
  | 'MODIFIED_SOLUTION'
  | 'NEW_SOLUTION'
  | 'UNAVAILABLE';

export interface ISubmission extends Document {
  userId: mongoose.Types.ObjectId;
  leetcodeSubmissionId: string;
  questionId: string;
  questionTitle: string;
  questionSlug: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard' | 'Unknown';
  language: string;
  sourceCode?: string;
  codeAvailable: boolean;
  submittedAt: Date;
  timestampSource?: 'leetcode' | 'observed' | 'captured';
  capturedAt?: Date;
  verdict: string;
  codeHash?: string;
  normalizedCode?: string;
  classification: SimilarityClassification;
  similarityScore: number;
  referenceSubmissionId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const submissionSchema = new Schema<ISubmission>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    leetcodeSubmissionId: {
      type: String,
      required: true,
      trim: true,
    },
    questionId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    questionTitle: {
      type: String,
      required: true,
      trim: true,
    },
    questionSlug: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard', 'Unknown'],
      default: 'Unknown',
    },
    language: {
      type: String,
      required: true,
      trim: true,
    },
    sourceCode: {
      type: String,
      default: undefined,
    },
    codeAvailable: {
      type: Boolean,
      default: false,
    },
    submittedAt: {
      type: Date,
      required: true,
      index: true,
    },
    timestampSource: { type: String, enum: ['leetcode', 'observed', 'captured'] },
    capturedAt: { type: Date, default: Date.now },
    verdict: {
      type: String,
      default: 'Unknown',
      trim: true,
    },
    codeHash: {
      type: String,
      index: true,
    },
    normalizedCode: {
      type: String,
    },
    classification: {
      type: String,
      enum: ['EXACT_DUPLICATE', 'HIGHLY_SIMILAR', 'MODIFIED_SOLUTION', 'NEW_SOLUTION', 'UNAVAILABLE'],
      default: 'NEW_SOLUTION',
    },
    similarityScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    referenceSubmissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      default: undefined,
    },
  },
  { timestamps: true }
);

// Prevent duplicate insertion of the same LeetCode submission for a user
submissionSchema.index({ userId: 1, leetcodeSubmissionId: 1 }, { unique: true });
submissionSchema.index({ userId: 1, questionSlug: 1, submittedAt: -1 });
submissionSchema.index({ userId: 1, submittedAt: -1 });

export const Submission = mongoose.model<ISubmission>('Submission', submissionSchema);
