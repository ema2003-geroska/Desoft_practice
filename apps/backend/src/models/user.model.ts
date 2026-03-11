import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const UserSchema = new Schema(
{
  email: {
    type: String,
    required: true,
    unique: true
  },

  password: {
    type: String,
    required: true
  },

  createdAt: {
    type: Date,
    default: () => new Date()
  }
},
{ versionKey:false }
);

export type User = InferSchemaType<typeof UserSchema>;

export const UserModel = mongoose.model('User', UserSchema);