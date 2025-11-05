import { Router } from 'express';
import { Request, Response, NextFunction } from 'express';
import { Challenge } from '../models/Challenge.model';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, type, limit = 50, skip = 0 } = req.query;

    const query: any = {};
    if (status) query.status = status;
    if (type) query.type = type;

    const challenges = await Challenge.find(query)
      .populate('createdBy', 'username profileImage')
      .sort({ 'duration.startDate': -1 })
      .limit(Number(limit))
      .skip(Number(skip));

    const total = await Challenge.countDocuments(query);

    res.json({ challenges, total, limit: Number(limit), skip: Number(skip) });
  } catch (error) {
    next(error);
  }
});

router.get('/active', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const challenges = await Challenge.getActiveChallenges();
    res.json(challenges);
  } catch (error) {
    next(error);
  }
});

router.get('/upcoming', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const challenges = await Challenge.getUpcomingChallenges();
    res.json(challenges);
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      name,
      description,
      type,
      goal,
      goalUnit,
      duration,
      bonusReward,
      entryFee,
      maxParticipants,
      rules,
      tags,
      imageUrl
    } = req.body;

    const createdBy = req.user?.userId;

    const challenge = await Challenge.create({
      name,
      description,
      type,
      goal,
      goalUnit,
      duration,
      bonusReward: bonusReward || 0,
      entryFee: entryFee || 0,
      maxParticipants,
      rules: rules || [],
      tags: tags || [],
      imageUrl,
      createdBy,
      status: 'upcoming'
    });

    res.status(201).json(challenge);
  } catch (error) {
    next(error);
  }
});

router.get('/:challengeId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { challengeId } = req.params;

    const challenge = await Challenge.findById(challengeId)
      .populate('createdBy', 'username profileImage')
      .populate('participants', 'username profileImage walletAddress');

    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    res.json(challenge);
  } catch (error) {
    next(error);
  }
});

router.post('/:challengeId/join', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { challengeId } = req.params;
    const userId = req.user?.userId;

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    await challenge.addParticipant(userId!);

    res.json({ message: 'Joined challenge successfully', challenge });
  } catch (error) {
    next(error);
  }
});

router.get('/:challengeId/leaderboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { challengeId } = req.params;

    const challenge = await Challenge.findById(challengeId).select('leaderboard name type');

    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    res.json(challenge.leaderboard);
  } catch (error) {
    next(error);
  }
});

router.post('/:challengeId/update-score', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { challengeId } = req.params;
    const { score } = req.body;
    const userId = req.user?.userId;
    const walletAddress = req.user?.walletAddress;
    const username = req.user?.username || 'Anonymous';

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    await challenge.updateLeaderboard(userId!, walletAddress!, username, score);

    res.json({ message: 'Score updated successfully', challenge });
  } catch (error) {
    next(error);
  }
});

router.post('/:challengeId/complete', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { challengeId } = req.params;
    const userId = req.user?.userId;

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    if (challenge.createdBy.toString() !== userId?.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await challenge.complete();

    res.json({ message: 'Challenge completed successfully', challenge });
  } catch (error) {
    next(error);
  }
});

export default router;
