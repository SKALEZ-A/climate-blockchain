import mongoose, { Schema, Document } from 'mongoose';

export interface IDevice {
  deviceId: string;
  deviceType: 'smart_meter' | 'ev_charger' | 'solar_panel' | 'smart_thermostat' | 'fitness_tracker';
  connected: boolean;
  lastSync: Date;
  credentials?: any;
}

export interface ICarbonAction {
  actionId: string;
  type: string;
  timestamp: Date;
  carbonReduced: number;
  verified: boolean;
  rewardAmount: number;
  transactionHash?: string;
}

export interface IUser extends Document {
  walletAddress: string;
  email?: string;
  username: string;
  profileImage?: string;
  connectedDevices: IDevice[];
  carbonActions: ICarbonAction[];
  ownedNFTs: string[];
  challenges: string[];
  totalCarbonReduced: number;
  tokenBalance: number;
  level: number;
  experience: number;
  badges: string[];
  preferences: {
    notifications: boolean;
    publicProfile: boolean;
    dataSharing: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
  lastActive: Date;
}

const DeviceSchema = new Schema<IDevice>({
  deviceId: { type: String, required: true },
  deviceType: {
    type: String,
    enum: ['smart_meter', 'ev_charger', 'solar_panel', 'smart_thermostat', 'fitness_tracker'],
    required: true
  },
  connected: { type: Boolean, default: true },
  lastSync: { type: Date, default: Date.now },
  credentials: { type: Schema.Types.Mixed }
});

const CarbonActionSchema = new Schema<ICarbonAction>({
  actionId: { type: String, required: true },
  type: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  carbonReduced: { type: Number, required: true },
  verified: { type: Boolean, default: false },
  rewardAmount: { type: Number, default: 0 },
  transactionHash: { type: String }
});

const UserSchema = new Schema<IUser>(
  {
    walletAddress: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true
    },
    email: {
      type: String,
      sparse: true,
      lowercase: true
    },
    username: {
      type: String,
      required: true,
      unique: true,
      minlength: 3,
      maxlength: 30
    },
    profileImage: { type: String },
    connectedDevices: [DeviceSchema],
    carbonActions: [CarbonActionSchema],
    ownedNFTs: [{ type: String }],
    challenges: [{ type: Schema.Types.ObjectId, ref: 'Challenge' }],
    totalCarbonReduced: { type: Number, default: 0, min: 0 },
    tokenBalance: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    experience: { type: Number, default: 0, min: 0 },
    badges: [{ type: String }],
    preferences: {
      notifications: { type: Boolean, default: true },
      publicProfile: { type: Boolean, default: true },
      dataSharing: { type: Boolean, default: false }
    },
    lastActive: { type: Date, default: Date.now }
  },
  {
    timestamps: true
  }
);

// Indexes for performance
UserSchema.index({ totalCarbonReduced: -1 });
UserSchema.index({ tokenBalance: -1 });
UserSchema.index({ level: -1 });
UserSchema.index({ createdAt: -1 });

// Methods
UserSchema.methods.addCarbonAction = function(action: ICarbonAction) {
  this.carbonActions.push(action);
  this.totalCarbonReduced += action.carbonReduced;
  this.experience += Math.floor(action.carbonReduced * 10);
  
  // Level up logic
  const requiredExp = this.level * 1000;
  if (this.experience >= requiredExp) {
    this.level += 1;
    this.experience -= requiredExp;
  }
  
  return this.save();
};

UserSchema.methods.connectDevice = function(device: IDevice) {
  const existingDevice = this.connectedDevices.find(
    (d: IDevice) => d.deviceId === device.deviceId
  );
  
  if (existingDevice) {
    existingDevice.connected = true;
    existingDevice.lastSync = new Date();
  } else {
    this.connectedDevices.push(device);
  }
  
  return this.save();
};

UserSchema.methods.addNFT = function(tokenId: string) {
  if (!this.ownedNFTs.includes(tokenId)) {
    this.ownedNFTs.push(tokenId);
  }
  return this.save();
};

UserSchema.methods.removeNFT = function(tokenId: string) {
  this.ownedNFTs = this.ownedNFTs.filter((id: string) => id !== tokenId);
  return this.save();
};

export const User = mongoose.model<IUser>('User', UserSchema);
