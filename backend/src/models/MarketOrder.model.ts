import mongoose, { Schema, Document } from 'mongoose';

export type OrderType = 'market' | 'limit' | 'bulk';
export type OrderStatus = 'open' | 'filled' | 'partially_filled' | 'cancelled' | 'expired';

export interface IMarketOrder extends Document {
  nftId: string;
  orderType: OrderType;
  price: number;
  quantity: number;
  seller: string;
  buyer?: string;
  status: OrderStatus;
  filledQuantity: number;
  remainingQuantity: number;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  filledAt?: Date;
  cancelledAt?: Date;
  transactionHash?: string;
  platformFee: number;
  totalAmount: number;
}

const MarketOrderSchema = new Schema<IMarketOrder>(
  {
    nftId: { type: String, required: true, index: true },
    orderType: {
      type: String,
      enum: ['market', 'limit', 'bulk'],
      required: true,
      index: true
    },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 0 },
    seller: { type: String, required: true, lowercase: true, index: true },
    buyer: { type: String, lowercase: true, index: true },
    status: {
      type: String,
      enum: ['open', 'filled', 'partially_filled', 'cancelled', 'expired'],
      default: 'open',
      index: true
    },
    filledQuantity: { type: Number, default: 0, min: 0 },
    remainingQuantity: { type: Number, required: true, min: 0 },
    expiresAt: { type: Date, index: true },
    filledAt: { type: Date },
    cancelledAt: { type: Date },
    transactionHash: { type: String },
    platformFee: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 }
  },
  {
    timestamps: true
  }
);

// Compound indexes
MarketOrderSchema.index({ status: 1, createdAt: -1 });
MarketOrderSchema.index({ nftId: 1, status: 1 });
MarketOrderSchema.index({ seller: 1, status: 1 });
MarketOrderSchema.index({ buyer: 1, status: 1 });

// Pre-save middleware to calculate values
MarketOrderSchema.pre('save', function(next) {
  this.remainingQuantity = this.quantity - this.filledQuantity;
  this.platformFee = this.price * this.quantity * 0.025; // 2.5% fee
  this.totalAmount = this.price * this.quantity + this.platformFee;
  next();
});

// Static methods
MarketOrderSchema.statics.getOpenOrders = async function(nftId?: string) {
  const query: any = { status: 'open' };
  if (nftId) {
    query.nftId = nftId;
  }
  return this.find(query).sort({ price: -1, createdAt: 1 });
};

MarketOrderSchema.statics.getUserOrders = async function(userAddress: string) {
  return this.find({
    $or: [{ seller: userAddress.toLowerCase() }, { buyer: userAddress.toLowerCase() }]
  }).sort({ createdAt: -1 });
};

MarketOrderSchema.statics.getOrderBook = async function(nftId: string) {
  const buyOrders = await this.find({
    nftId,
    status: 'open',
    orderType: { $in: ['limit', 'market'] }
  })
    .sort({ price: -1 })
    .limit(50);

  return { buyOrders };
};

MarketOrderSchema.statics.matchOrders = async function(nftId: string) {
  const orders = await this.find({
    nftId,
    status: 'open',
    orderType: 'limit'
  }).sort({ price: -1, createdAt: 1 });

  const matches = [];
  for (let i = 0; i < orders.length - 1; i++) {
    const buyOrder = orders[i];
    for (let j = i + 1; j < orders.length; j++) {
      const sellOrder = orders[j];
      if (buyOrder.price >= sellOrder.price) {
        matches.push({ buyOrder, sellOrder });
      }
    }
  }

  return matches;
};

// Instance methods
MarketOrderSchema.methods.fill = async function(
  buyer: string,
  quantity: number,
  transactionHash: string
) {
  if (quantity > this.remainingQuantity) {
    throw new Error('Quantity exceeds remaining quantity');
  }

  this.filledQuantity += quantity;
  this.buyer = buyer.toLowerCase();
  this.transactionHash = transactionHash;

  if (this.filledQuantity >= this.quantity) {
    this.status = 'filled';
    this.filledAt = new Date();
  } else {
    this.status = 'partially_filled';
  }

  return this.save();
};

MarketOrderSchema.methods.cancel = async function() {
  if (this.status === 'filled') {
    throw new Error('Cannot cancel filled order');
  }

  this.status = 'cancelled';
  this.cancelledAt = new Date();

  return this.save();
};

MarketOrderSchema.methods.expire = async function() {
  if (this.status === 'filled') {
    throw new Error('Cannot expire filled order');
  }

  this.status = 'expired';

  return this.save();
};

export const MarketOrder = mongoose.model<IMarketOrder>('MarketOrder', MarketOrderSchema);
