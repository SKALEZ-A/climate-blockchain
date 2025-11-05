import { Request, Response, NextFunction } from 'express';
import { MarketOrder } from '../models/MarketOrder.model';
import { NFT } from '../models/NFT.model';

export const createListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nftId, price, currency } = req.body;
    const userId = req.user?.id;
    
    const nft = await NFT.findById(nftId);
    if (!nft) {
      return res.status(404).json({ message: 'NFT not found' });
    }
    
    if (nft.owner !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    const listing = await MarketOrder.create({
      nftId,
      seller: userId,
      price,
      currency,
      status: 'active',
      createdAt: new Date()
    });
    
    res.status(201).json(listing);
  } catch (error) {
    next(error);
  }
};

export const getListings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, minPrice, maxPrice, limit, offset } = req.query;
    const query: any = {};
    
    if (status) query.status = status;
    if (minPrice) query.price = { $gte: parseFloat(minPrice as string) };
    if (maxPrice) query.price = { ...query.price, $lte: parseFloat(maxPrice as string) };
    
    const listings = await MarketOrder.find(query)
      .populate('nftId')
      .limit(parseInt(limit as string) || 20)
      .skip(parseInt(offset as string) || 0);
    
    res.json(listings);
  } catch (error) {
    next(error);
  }
};

export const getListingById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const listing = await MarketOrder.findById(id).populate('nftId');
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    res.json(listing);
  } catch (error) {
    next(error);
  }
};

export const purchaseListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    const listing = await MarketOrder.findById(id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    
    if (listing.status !== 'active') {
      return res.status(400).json({ message: 'Listing is not active' });
    }
    
    if (listing.seller === userId) {
      return res.status(400).json({ message: 'Cannot purchase your own listing' });
    }
    
    // Process payment and transfer NFT
    listing.buyer = userId;
    listing.status = 'completed';
    listing.completedAt = new Date();
    await listing.save();
    
    const nft = await NFT.findById(listing.nftId);
    if (nft) {
      nft.owner = userId;
      await nft.save();
    }
    
    res.json(listing);
  } catch (error) {
    next(error);
  }
};

export const cancelListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    const listing = await MarketOrder.findById(id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    
    if (listing.seller !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    listing.status = 'cancelled';
    await listing.save();
    
    res.json(listing);
  } catch (error) {
    next(error);
  }
};

export const getUserListings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const listings = await MarketOrder.find({ seller: userId }).populate('nftId');
    res.json(listings);
  } catch (error) {
    next(error);
  }
};

export const getUserPurchases = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const purchases = await MarketOrder.find({ buyer: userId }).populate('nftId');
    res.json(purchases);
  } catch (error) {
    next(error);
  }
};
