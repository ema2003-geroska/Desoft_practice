import mongoose from 'mongoose';

export async function connectDb(mongoUrl: string) {
  await mongoose.connect(mongoUrl);
  console.log('✅ Mongo connected');
}
