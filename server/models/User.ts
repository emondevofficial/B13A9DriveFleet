import mongoose, { Schema, type Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  photoURL: string;
  passwordHash?: string;
  authProvider: 'password' | 'google';
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    photoURL: {
      type: String,
      default: '',
      trim: true,
    },
    passwordHash: {
      type: String,
      default: undefined,
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['password', 'google'],
      default: 'password',
    },
  },
  {
    timestamps: true,
    collection: 'users',
  },
);

export const UserModel = mongoose.models.User || mongoose.model<IUser>('User', userSchema);
