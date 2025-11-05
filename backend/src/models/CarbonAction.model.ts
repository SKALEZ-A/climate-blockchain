import mongoose, { Schema, Document } from 'mongoose';

export type ActionType =
  | 'renewable_energy_usage'
  | 'public_transport'
  | 'cycling'
  | 'walking'
  | 'ev_charging'
  | 'tree_planting'
  | 'recycling'
  | 'energy_reduction'
  | 'solar_generation'
  | 'composting'
  | 'water_conservation'
  | 'sustainable_purchase';

export type VerificationSource =
  | 'iot_device'
  | 'satellite_imagery'
  | 'manual_upload'
  | 'third_party_api'
  | 'ai_prediction';

export interface IVerificationData {
  source: VerificationSource;
  confidence: number;
  timestamp: Date;
  metadata: any;
  verifiedBy?: string;
}

export interface ICarbonAction extends Document {
  userId: mongoose.Types.ObjectId;
  walletAddress: string;
  type: ActionType;
  description: string;
  timestamp: Date;
  carbonReduced: number;
  unit: 'kg' | 'tons';
  verificationData: IVerificationData;
  verified: boolean;
  rewardAmount: number;
  transactionHash?: string;
  location?: {
    type: string;
    coordinates: [number, number];
  };
  images?: string[];
  metadata: any;
  status: 'pending' | 'verified' | 'rejected' | 'disputed';
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const VerificationDataSchema = new Schema<IVerificationData>({
  source: {
    type: String,
    enum: ['iot_device', 'satellite_imagery', 'manual_upload', 'third_party_api', 'ai_prediction'],
    required: true
  },
  confidence: { type: Number, min: 0, max: 1, required: true },
  timestamp: { type: Date, default: Date.now },
  metadata: { type: Schema.Types.Mixed },
  verifiedBy: { type: String }
});

const CarbonActionSchema = new Schema<ICarbonAction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    walletAddress: {
      type: String,
      required: true,
      lowercase: true,
      index: true
    },
    type: {
      type: String,
      enum: [
        'renewable_energy_usage',
        'public_transport',
        'cycling',
        'walking',
        'ev_charging',
        'tree_planting',
        'recycling',
        'energy_reduction',
        'solar_generation',
        'composting',
        'water_conservation',
        'sustainable_purchase'
      ],
      required: true,
      index: true
    },
    description: { type: String, required: true, maxlength: 500 },
    timestamp: { type: Date, default: Date.now, index: true },
    carbonReduced: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['kg', 'tons'], default: 'kg' },
    verificationData: { type: VerificationDataSchema, required: true },
    verified: { type: Boolean, default: false, index: true },
    rewardAmount: { type: Number, default: 0, min: 0 },
    transactionHash: { type: String, sparse: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        default: [0, 0]
      }
    },
    images: [{ type: String }],
    metadata: { type: Schema.Types.Mixed },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'disputed'],
      default: 'pending',
      index: true
    },
    rejectionReason: { type: String }
  },
  {
    timestamps: true
  }
);

// Geospatial index
CarbonActionSchema.index({ location: '2dsphere' });

// Compound indexes for common queries
CarbonActionSchema.index({ userId: 1, timestamp: -1 });
CarbonActionSchema.index({ walletAddress: 1, verified: 1 });
CarbonActionSchema.index({ type: 1, verified: 1 });
CarbonActionSchema.index({ status: 1, timestamp: -1 });

// Static methods
CarbonActionSchema.statics.getTotalCarbonReduced = async function(userId: string) {
  const result = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), verified: true } },
    { $group: { _id: null, total: { $sum: '$carbonReduced' } } }
  ]);
  return result[0]?.total || 0;
};

CarbonActionSchema.statics.getActionsByType = async function(userId: string) {
  return this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), verified: true } },
    { $group: { _id: '$type', count: { $sum: 1 }, totalReduction: { $sum: '$carbonReduced' } } },
    { $sort: { totalReduction: -1 } }
  ]);
};

CarbonActionSchema.statics.getRecentActions = async function(limit: number = 10) {
  return this.find({ verified: true })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('userId', 'username profileImage walletAddress');
};

CarbonActionSchema.statics.getPendingVerifications = async function() {
  return this.find({ status: 'pending' })
    .sort({ timestamp: 1 })
    .populate('userId', 'username walletAddress');
};

// Instance methods
CarbonActionSchema.methods.verify = async function(transactionHash: string, rewardAmount: number) {
  this.verified = true;
  this.status = 'verified';
  this.transactionHash = transactionHash;
  this.rewardAmount = rewardAmount;
  return this.save();
};

CarbonActionSchema.methods.reject = async function(reason: string) {
  this.status = 'rejected';
  this.rejectionReason = reason;
  return this.save();
};

export const CarbonAction = mongoose.model<ICarbonAction>('CarbonAction', CarbonActionSchema);
