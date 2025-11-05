import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import actionRoutes from './action.routes';
import challengeRoutes from './challenge.routes';
import nftRoutes from './nft.routes';
import marketplaceRoutes from './marketplace.routes';
import analyticsRoutes from './analytics.routes';
import verificationRoutes from './verification.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/actions', actionRoutes);
router.use('/challenges', challengeRoutes);
router.use('/nfts', nftRoutes);
router.use('/marketplace', marketplaceRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/verification', verificationRoutes);

router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
