import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const CommentSchema = new Schema(
  {
    pollId: { type: Schema.Types.ObjectId, required: true, index: true },
    sessionCode: { type: String, required: true, index: true },
    participantId: { type: String, required: true },

    // ✅ store display name (recommended)
    participantName: { type: String, required: false, default: '' },

    text: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date() }
  },
  { versionKey: false }
);

// Optional: prevent spam (1 comment per participant per poll)
CommentSchema.index({ pollId: 1, participantId: 1 }, { unique: true });

export type Comment = InferSchemaType<typeof CommentSchema>;
export const CommentModel = mongoose.model('Comment', CommentSchema);