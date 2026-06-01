import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const SessionSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, index: true },

    title: { type: String, required: true },

    isActive: { type: Boolean, default: true },

    createdAt: { type: Date, default: () => new Date() },

    activePollId: { type: Schema.Types.ObjectId, default: null },

    participants: [
      {
        participantId: { type: String, required: true },
        name: { type: String, required: true },
        joinedAt: { type: Date, default: () => new Date() }
      }
    ]
  },
  { versionKey: false }
);

export type Session = InferSchemaType<typeof SessionSchema>;

export const SessionModel = mongoose.model('Session', SessionSchema);