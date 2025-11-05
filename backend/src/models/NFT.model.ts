import mongoose, { Schema, Document } from 'mongoose';

export type ProjectType =
  | 'reforestation'
  | 'renewable_energy'
  | 'ocean_cleanup'
  | 'wildlife_conservation'
  | 'sustainable_agriculture'
  | 'carbon_capture'
  | 'wetland_restoration'
  | 'clean_water';

export interface ISatelliteVerification {
  date: Date;
  imageUrl: string;
  confidence: number;
  metrics: {
    treeCount?: number;
    vegetationIndex?: number;
    carbonSequestration?: number;
  };
  verifiedBy: string;
}

export interface IFractionalOwnership {
  ownerAddress: string;
  percentage: number;
  tokenId: string;
  acquiredAt: Date;
}

export interface IDynamicAttributes {
  color: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  visualEffect: string;
  impactScore: number;
}

export interface INFT extends Document {
  tokenId: string;
  projectId: string;
  projectName: string;
  projectType: ProjectType;
  location: {
    type: string;
    coordinates: [number, number];
    country: string;
    region: string;
  };
  metadata: {
    name: string;
    description: string;
    image: string;
    externalUrl: string;
    attributes: Array<{
      trait_type: string;
      value: string | number;
    }>;
  };
  offsetAmount: number;
  offsetUnit: 'tons' | 'kg';
  verificationDate: Date;
  satelliteData: ISatelliteVerification[];
  owner: string;
  fractionalOwners: IFractionalOwnership[];
  isFractional: boolean;
  retired: boolean;
  retiredAt?: Date;
  retiredBy?: string;
  mintedAt: Date;
  mintTransactionHash: string;
  dynamicAttributes: IDynamicAttributes;
  priceHistory: Array<{
    price: number;
    currency: string;
    timestamp: Date;
    buyer: string;
    seller: string;
  }>;
  verificationStatus: 'pending' | 'verified' | 'disputed' | 'expired';
  certificationBody?: string;
  vintage: number;
  createdAt: Date;
  updatedAt: Date;
}

const SatelliteVerificationSchema = new Schema<ISatelliteVerification>({
  date: { type: Date, required: true },
  imageUrl: { type: String, required: true },
  confidence: { type: Number, min: 0, max: 1, required: true },
  metrics: {
    treeCount: { type: Number },
    vegetationIndex: { type: Number },
    carbonSequestration: { type: Number }
  },
  verifiedBy: { type: String, required: true }
});

const FractionalOwnershipSchema = new Schema<IFractionalOwnership>({
  ownerAddress: { type: String, required: true, lowercase: true },
  percentage: { type: Number, required: true, min: 0, max: 100 },
  tokenId: { type: String, required: true },
  acquiredAt: { type: Date, default: Date.now }
});

const NFTSchema = new Schema<INFT>(
  {
    tokenId: { type: String, required: true, unique: true, index: true },
    projectId: { type: String, required: true, index: true },
    projectName: { type: String, required: true },
    projectType: {
      type: String,
      enum: [
        'reforestation',
        'renewable_energy',
        'ocean_cleanup',
        'wildlife_conservation',
        'sustainable_agriculture',
        'carbon_capture',
        'wetland_restoration',
        'clean_water'
      ],
      required: true,
      index: true
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        required: true
      },
      country: { type: String, required: true },
      region: { type: String, required: true }
    },
    metadata: {
      name: { type: String, required: true },
      description: { type: String, required: true },
      image: { type: String, required: true },
      externalUrl: { type: String },
      attributes: [
        {
          trait_type: { type: String, required: true },
          value: { type: Schema.Types.Mixed, required: true }
        }
      ]
    },
    offsetAmount: { type: Number, required: true, min: 0 },
    offsetUnit: { type: String, enum: ['tons', 'kg'], default: 'tons' },
    verificationDate: { type: Date, required: true },
    satelliteData: [SatelliteVerificationSchema],
    owner: { type: String, required: true, lowercase: true, index: true },
    fractionalOwners: [FractionalOwnershipSchema],
    isFractional: { type: Boolean, default: false, index: true },
    retired: { type: Boolean, default: false, index: true },
    retiredAt: { type: Date },
    retiredBy: { type: String, lowercase: true },
    mintedAt: { type: Date, default: Date.now },
    mintTransactionHash: { type: String, required: true },
    dynamicAttributes: {
      color: { type: String, required: true },
      rarity: {
        type: String,
        enum: ['common', 'rare', 'epic', 'legendary'],
        required: true
      },
      visualEffect: { type: String, required: true },
      impactScore: { type: Number, required: true, min: 0, max: 100 }
    },
    priceHistory: [
      {
        price: { type: Number, required: true },
        currency: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        buyer: { type: String, required: true, lowercase: true },
        seller: { type: String, required: true, lowercase: true }
      }
    ],
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'disputed', 'expired'],
      default: 'pending',
      index: true
    },
    certificationBody: { type: String },
    vintage: { type: Number, required: true }
  },
  {
    timestamps: true
  }
);

// Geospatial index
NFTSchema.index({ 'location.coordinates': '2dsphere' });

// Compound indexes
NFTSchema.index({ projectType: 1, verificationStatus: 1 });
NFTSchema.index({ owner: 1, retired: 1 });
NFTSchema.index({ vintage: 1, projectType: 1 });

// Static methods
NFTSchema.statics.getByOwner = async function(ownerAddress: string) {
  return this.find({ owner: ownerAddress.toLowerCase(), retired: false })
    .sort({ mintedAt: -1 });
};

NFTSchema.statics.getByProjectType = async function(projectType: ProjectType) {
  return this.find({ projectType, retired: false, verificationStatus: 'verified' })
    .sort({ mintedAt: -1 });
};

NFTSchema.statics.getMarketplaceListings = async function() {
  return this.find({ retired: false, verificationStatus: 'verified' })
    .sort({ mintedAt: -1 });
};

NFTSchema.statics.getTotalOffset = async function() {
  const result = await this.aggregate([
    { $match: { retired: true } },
    { $group: { _id: null, total: { $sum: '$offsetAmount' } } }
  ]);
  return result[0]?.total || 0;
};

// Instance methods
NFTSchema.methods.retire = async function(retiredBy: string) {
  if (this.retired) {
    throw new Error('NFT already retired');
  }
  
  this.retired = true;
  this.retiredAt = new Date();
  this.retiredBy = retiredBy.toLowerCase();
  
  return this.save();
};

NFTSchema.methods.transferOwnership = async function(newOwner: string, price: number, currency: string) {
  const oldOwner = this.owner;
  this.owner = newOwner.toLowerCase();
  
  this.priceHistory.push({
    price,
    currency,
    timestamp: new Date(),
    buyer: newOwner.toLowerCase(),
    seller: oldOwner
  });
  
  return this.save();
};

NFTSchema.methods.addSatelliteVerification = async function(verification: ISatelliteVerification) {
  this.satelliteData.push(verification);
  
  // Update verification status based on confidence
  if (verification.confidence >= 0.9) {
    this.verificationStatus = 'verified';
  } else if (verification.confidence < 0.5) {
    this.verificationStatus = 'disputed';
  }
  
  return this.save();
};

NFTSchema.methods.fractionalize = async function(owners: IFractionalOwnership[]) {
  const totalPercentage = owners.reduce((sum, owner) => sum + owner.percentage, 0);
  
  if (totalPercentage !== 100) {
    throw new Error('Total ownership percentage must equal 100');
  }
  
  this.isFractional = true;
  this.fractionalOwners = owners;
  
  return this.save();
};

export const NFT = mongoose.model<INFT>('NFT', NFTSchema);
