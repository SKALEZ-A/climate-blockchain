import mongoose, { Schema, Document } from 'mongoose';

export type ChallengeType =
  | 'carbon_reduction'
  | 'tree_planting'
  | 'renewable_energy'
  | 'public_transport'
  | 'zero_waste'
  | 'water_conservation'
  | 'community_action'
  | 'sustainable_diet'
  | 'energy_efficiency'
  | 'eco_shopping';

export interface ILeaderboardEntry {
  userId: mongoose.Types.ObjectId;
  walletAddress: string;
  username: string;
  score: number;
  rank: number;
  lastUpdate: Date;
}

export interface IChallenge extends Document {
  name: string;
  description: string;
  type: ChallengeType;
  goal: number;
  goalUnit: string;
  duration: {
    startDate: Date;
    endDate: Date;
  };
  participants: mongoose.Types.ObjectId[];
  leaderboard: ILeaderboardEntry[];
  bonusReward: number;
  entryFee: number;
  maxParticipants?: number;
  minParticipants: number;
  status: 'upcoming' | 'active' | 'completed' | 'cancelled';
  createdBy: mongoose.Types.ObjectId;
  prizePool: number;
  rules: string[];
  tags: string[];
  imageUrl?: string;
  sponsorInfo?: {
    name: string;
    logo: string;
    contribution: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const LeaderboardEntrySchema = new Schema<ILeaderboardEntry>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  walletAddress: { type: String, required: true },
  username: { type: String, required: true },
  score: { type: Number, default: 0, min: 0 },
  rank: { type: Number, default: 0 },
  lastUpdate: { type: Date, default: Date.now }
});

const ChallengeSchema = new Schema<IChallenge>(
  {
    name: { type: String, required: true, maxlength: 100 },
    description: { type: String, required: true, maxlength: 1000 },
    type: {
      type: String,
      enum: [
        'carbon_reduction',
        'tree_planting',
        'renewable_energy',
        'public_transport',
        'zero_waste',
        'water_conservation',
        'community_action',
        'sustainable_diet',
        'energy_efficiency',
        'eco_shopping'
      ],
      required: true,
      index: true
    },
    goal: { type: Number, required: true, min: 0 },
    goalUnit: { type: String, required: true },
    duration: {
      startDate: { type: Date, required: true, index: true },
      endDate: { type: Date, required: true, index: true }
    },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    leaderboard: [LeaderboardEntrySchema],
    bonusReward: { type: Number, default: 0, min: 0 },
    entryFee: { type: Number, default: 0, min: 0 },
    maxParticipants: { type: Number, min: 2 },
    minParticipants: { type: Number, default: 2, min: 2 },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed', 'cancelled'],
      default: 'upcoming',
      index: true
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    prizePool: { type: Number, default: 0, min: 0 },
    rules: [{ type: String }],
    tags: [{ type: String }],
    imageUrl: { type: String },
    sponsorInfo: {
      name: { type: String },
      logo: { type: String },
      contribution: { type: Number, min: 0 }
    }
  },
  {
    timestamps: true
  }
);

// Indexes
ChallengeSchema.index({ status: 1, 'duration.startDate': 1 });
ChallengeSchema.index({ type: 1, status: 1 });
ChallengeSchema.index({ participants: 1 });

// Virtual for participant count
ChallengeSchema.virtual('participantCount').get(function() {
  return this.participants.length;
});

// Static methods
ChallengeSchema.statics.getActiveChallenges = async function() {
  const now = new Date();
  return this.find({
    status: 'active',
    'duration.startDate': { $lte: now },
    'duration.endDate': { $gte: now }
  })
    .populate('createdBy', 'username profileImage')
    .sort({ 'duration.endDate': 1 });
};

ChallengeSchema.statics.getUpcomingChallenges = async function() {
  const now = new Date();
  return this.find({
    status: 'upcoming',
    'duration.startDate': { $gt: now }
  })
    .populate('createdBy', 'username profileImage')
    .sort({ 'duration.startDate': 1 });
};

ChallengeSchema.statics.getUserChallenges = async function(userId: string) {
  return this.find({
    participants: userId,
    status: { $in: ['active', 'upcoming'] }
  })
    .sort({ 'duration.startDate': 1 });
};

// Instance methods
ChallengeSchema.methods.addParticipant = async function(userId: mongoose.Types.ObjectId) {
  if (this.maxParticipants && this.participants.length >= this.maxParticipants) {
    throw new Error('Challenge is full');
  }
  
  if (this.participants.includes(userId)) {
    throw new Error('User already participating');
  }
  
  this.participants.push(userId);
  this.prizePool += this.entryFee;
  
  return this.save();
};

ChallengeSchema.methods.updateLeaderboard = async function(
  userId: mongoose.Types.ObjectId,
  walletAddress: string,
  username: string,
  score: number
) {
  const existingEntry = this.leaderboard.find(
    (entry: ILeaderboardEntry) => entry.userId.toString() === userId.toString()
  );
  
  if (existingEntry) {
    existingEntry.score = score;
    existingEntry.lastUpdate = new Date();
  } else {
    this.leaderboard.push({
      userId,
      walletAddress,
      username,
      score,
      rank: 0,
      lastUpdate: new Date()
    });
  }
  
  // Sort and update ranks
  this.leaderboard.sort((a: ILeaderboardEntry, b: ILeaderboardEntry) => b.score - a.score);
  this.leaderboard.forEach((entry: ILeaderboardEntry, index: number) => {
    entry.rank = index + 1;
  });
  
  return this.save();
};

ChallengeSchema.methods.complete = async function() {
  this.status = 'completed';
  return this.save();
};

ChallengeSchema.methods.cancel = async function() {
  this.status = 'cancelled';
  return this.save();
};

ChallengeSchema.methods.activate = async function() {
  const now = new Date();
  if (now >= this.duration.startDate && now <= this.duration.endDate) {
    this.status = 'active';
    return this.save();
  }
  throw new Error('Cannot activate challenge outside of duration');
};

export const Challenge = mongoose.model<IChallenge>('Challenge', ChallengeSchema);
