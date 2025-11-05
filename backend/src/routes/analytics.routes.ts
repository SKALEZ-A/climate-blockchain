import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { AnalyticsService } from '../services/AnalyticsService';

const router = Router();
const analyticsService = new AnalyticsService();

router.get('/user/:userId/impact', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { startDate, endDate } = req.query;
    const impact = await analyticsService.getUserImpact(userId, startDate as string, endDate as string);
    res.json(impact);
  } catch (error) {
    next(error);
  }
});

router.get('/global/stats', async (req, res, next) => {
  try {
    const stats = await analyticsService.getGlobalStats();
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

router.get('/trends', authenticate, async (req, res, next) => {
  try {
    const { period } = req.query;
    const trends = await analyticsService.getTrends(period as string);
    res.json(trends);
  } catch (error) {
    next(error);
  }
});

router.get('/leaderboard', async (req, res, next) => {
  try {
    const { limit, offset } = req.query;
    const leaderboard = await analyticsService.getLeaderboard(
      parseInt(limit as string) || 10,
      parseInt(offset as string) || 0
    );
    res.json(leaderboard);
  } catch (error) {
    next(error);
  }
});

export default router;
