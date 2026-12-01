import mongoose from 'mongoose';
import env from './env.js';

/**
 * Connect to MongoDB using Mongoose.
 */
export async function connectDB(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  return conn;
}
