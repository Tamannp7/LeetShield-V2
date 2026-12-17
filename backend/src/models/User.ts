import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  name: string;
  leetcodeUsername?: string;
  extensionConnected: boolean;
  extensionLastSync?: Date;
  aiPreferences: {
    autoAnalyze: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    leetcodeUsername: {
      type: String,
      trim: true,
      default: undefined,
    },
    extensionConnected: {
      type: Boolean,
      default: false,
    },
    extensionLastSync: {
      type: Date,
      default: undefined,
    },
    aiPreferences: {
      autoAnalyze: {
        type: Boolean,
        default: true,
      },
    },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
