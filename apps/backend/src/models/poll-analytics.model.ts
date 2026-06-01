import mongoose from 'mongoose';

const PollAnalyticsSchema = new mongoose.Schema(
  {
    pollId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Poll'
    },

    question: {
      type: String,
      required: true
    },

    totalParticipants: {
      type: Number,
      default: 0
    },

    totalVotes: {
      type: Number,
      default: 0
    },

    engagementRate: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model(
  'PollAnalytics',
  PollAnalyticsSchema
);