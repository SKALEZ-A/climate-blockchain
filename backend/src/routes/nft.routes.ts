import { Router } from 'express';
import { Request, Response, NextFunction } from 'express';
import { NFT } from '../models/NFT.model';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectType, owner, retired, limit = 50, skip = 0 } = req.query;

    const query: any = {};
    if (projectType) query.projectType = projectType;
    if (owner) query.owner = (owner as string).toLowerCase();
    if (retired !== undefined) query.retired = retired === 'true';

    const nfts = await NFT.find(query)
      .sort({ mintedAt: -1 })
      .limit(Number(limit))
      .skip(Number(skip));

    const total = await NFT.countDocuments(query);

    res.json({ nfts, total, limit: Number(limit), skip: Number(skip) });
  } catch (error) {
    next(error);
  }
});

router.get('/:tokenId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tokenId } = req.params;

    const nft = await NFT.findOne({ tokenId });

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    res.json(nft);
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      tokenId,
      projectId,
      projectName,
      projectType,
      location,
      metadata,
      offsetAmount,
      mintTransactionHash
    } = req.body;

    const owner = req.user?.walletAddress;

    const nft = await NFT.create({
      tokenId,
      projectId,
      projectName,
      projectType,
      location,
      metadata,
      offsetAmount,
      owner,
      mintTransactionHash,
      verificationDate: new Date(),
      dynamicAttributes: {
        color: '#' + Math.floor(Math.random() * 16777215).toString(16),
        rarity: 'common',
        visualEffect: 'glow',
        impactScore: Math.floor(Math.random() * 100)
      },
      vintage: new Date().getFullYear()
    });

    res.status(201).json(nft);
  } catch (error) {
    next(error);
  }
});

router.post('/:tokenId/retire', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tokenId } = req.params;
    const walletAddress = req.user?.walletAddress;

    const nft = await NFT.findOne({ tokenId });

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    if (nft.owner.toLowerCase() !== walletAddress?.toLowerCase()) {
      return res.status(403).json({ error: 'Not the owner' });
    }

    await nft.retire(walletAddress!);

    res.json({ message: 'NFT retired successfully', nft });
  } catch (error) {
    next(error);
  }
});

router.get('/project/:projectId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;

    const nfts = await NFT.find({ projectId }).sort({ mintedAt: -1 });

    res.json(nfts);
  } catch (error) {
    next(error);
  }
});

export default router;
