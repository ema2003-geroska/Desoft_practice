import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const PollOptionSchema = new Schema(
  {
    text: { type: String, required: true },

    votes: {
      type: Number,
      default: 0
    },

    voters: [
      {
        participantId: { type: String },
        name: { type: String }
      }
    ]
  },
  { _id: true, versionKey: false }
);

const PollSchema = new Schema(
  {
    sessionCode: {
      type: String,
      required: true,
      index: true
    },

    question: {
      type: String,
      required: true
    },

    options: {
      type: [PollOptionSchema],
      required: true
    },

    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null
    },

    status: {
      type: String,
      enum: ['draft', 'live', 'ended'],
      default: 'draft',
      index: true
    },

    // presenter-controlled reveal
    resultsShared: {
      type: Boolean,
      default: false,
      index: true
    },

    createdAt: {
      type: Date,
      default: () => new Date()
    },

    startedAt: {
      type: Date,
      default: null
    },

    endedAt: {
      type: Date,
      default: null
    },

    durationSec: {
      type: Number,
      default: 60
    },

    endsAt: {
      type: Date,
      default: null
    }
  },
  { versionKey: false }
);


export type Poll = InferSchemaType<typeof PollSchema>;
export const PollModel = mongoose.model('Poll', PollSchema);