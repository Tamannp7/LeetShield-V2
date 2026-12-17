import mongoose, { Document, Schema } from 'mongoose';

export interface IAIReport extends Document {
  userId: mongoose.Types.ObjectId;
  previousSubmissionId: mongoose.Types.ObjectId;
  currentSubmissionId: mongoose.Types.ObjectId;
  overallSimilarity: number;
  algorithmicSimilarity: number;
  structuralSimilarity: number;
  matchingBlocks: string[];
  changedBlocks: string[];
  variableChanges: string[];
  logicalDifferences: string[];
  performanceDifferences: string;
  explanation: string;
  createdAt: Date;
}

const aiReportSchema = new Schema<IAIReport>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    previousSubmissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    currentSubmissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    overallSimilarity: { type: Number, required: true },
    algorithmicSimilarity: { type: Number, required: true },
    structuralSimilarity: { type: Number, required: true },
    matchingBlocks: [{ type: String }],
    changedBlocks: [{ type: String }],
    variableChanges: [{ type: String }],
    logicalDifferences: [{ type: String }],
    performanceDifferences: { type: String, default: '' },
    explanation: { type: String, required: true },
  },
  { timestamps: true }
);

aiReportSchema.index(
  { userId: 1, previousSubmissionId: 1, currentSubmissionId: 1 },
  { unique: true }
);

export const AIReport = mongoose.model<IAIReport>('AIReport', aiReportSchema);
