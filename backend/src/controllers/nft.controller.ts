import { Request, Response, NextFunction } from 'express';
import { NFT } from '../models/NFT.model';
import { BlockchainService } from '../services/BlockchainService';

const blockchainService = new BlockchainService();

export const mintNFT = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { metadata, carbonOffset } = req.body;
    const userId = req.user?.id;
    
    const tokenId = await blockchainService.mintNFT(userId, metadata);
    
    const nft = await NFT.create({
      tokenId,
      owner: userId,
      metadata,
      carbonOffset,
      mintedAt: new Date()
    });
    
    res.status(201).json(nft);
  } catch (error) {
    next(error);
  }
};

export const getNFTs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { owner, limit, offset } = req.query;
    const nfts = await NFT.find({
      ...(owner && { owner })
    })
      .limit(parseInt(limit as string) || 20)
      .skip(parseInt(offset as string) || 0);
    res.json(nfts);
  } catch (error) {
    next(error);
  }
};

export const getNFTById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const nft = await NFT.findById(id);
    if (!nft) {
      return res.status(404).json({ message: 'NFT not found' });
    }
    res.json(nft);
  } catch (error) {
    next(error);
  }
};

export const transferNFT = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { to } = req.body;
    const userId = req.user?.id;
    
    const nft = await NFT.findById(id);
    if (!nft) {
      return res.status(404).json({ message: 'NFT not found' });
    }
    
    if (nft.owner !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    await blockchainService.transferNFT(nft.tokenId, userId, to);
    
    nft.owner = to;
    await nft.save();
    
    res.json(nft);
  } catch (error) {
    next(error);
  }
};

export const burnNFT = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    const nft = await NFT.findById(id);
    if (!nft) {
      return res.status(404).json({ message: 'NFT not found' });
    }
    
    if (nft.owner !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    await blockchainService.burnNFT(nft.tokenId);
    await NFT.findByIdAndDelete(id);
    
    res.json({ message: 'NFT burned successfully' });
  } catch (error) {
    next(error);
  }
};

export const getUserNFTs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const nfts = await NFT.find({ owner: userId });
    res.json(nfts);
  } catch (error) {
    next(error);
  }
};
