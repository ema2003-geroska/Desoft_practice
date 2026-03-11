import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const VoteSchema = new Schema(
  {
    pollId: { type: Schema.Types.ObjectId, required: true, index: true },
    sessionCode: { type: String, required: true, index: true },
    participantId: { type: String, required: true, index: true },
    optionId: { type: Schema.Types.ObjectId, required: true, index: true },
    createdAt: { type: Date, default: () => new Date() }
  },
  { versionKey: false }
);

// prevent double-voting per poll per participant
VoteSchema.index({ pollId: 1, participantId: 1 }, { unique: true });

export type Vote = InferSchemaType<typeof VoteSchema>;
export const VoteModel = mongoose.model('Vote', VoteSchema);
