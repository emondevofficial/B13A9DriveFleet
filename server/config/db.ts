import mongoose from 'mongoose';
import { env } from './env.ts';

let isMongoConnected = false;

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongodbUri) {
    isMongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 6000,
    });
    isMongoConnected = true;
    console.log('Connected to MongoDB Atlas.');
    return true;
  } catch (err) {
    isMongoConnected = false;
    console.error('MongoDB connection failed, falling back to local persistent store:', err instanceof Error ? err.message : err);
    return false;
  }
}

export function isUsingMongo(): boolean {
  return isMongoConnected && mongoose.connection.readyState === 1;
}
