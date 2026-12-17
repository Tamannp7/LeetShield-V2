import mongoose, { Document, Schema } from 'mongoose';

export interface IAIInsight extends Document {
  userId: mongoose.Types.ObjectId;
  dateRange: string;
  insights: Array<{
    title: string;
    description: string;
    category: 'pattern' | 'improvement' | 'language' | 'duplication';
  }>;
  generatedAt: Date;
}

const aiInsightSchema = new Schema<IAIInsight>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dateRange: {
      type: String,
      default: 'all',
    },
    insights: [
      {
        title: { type: String, required: true },
        description: { type: String, required: true },
        category: {
          type: String,
          enum: ['pattern', 'improvement', 'language', 'duplication'],
          default: 'pattern',
        },
      },
    ],
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export const AIInsight = mongoose.model<IAIInsight>('AIInsight', aiInsightSchema);
