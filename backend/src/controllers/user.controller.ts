import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User.model';
import { CarbonAction } from '../models/CarbonAction.model';
import { logger } from '../utils/logger';

export class UserController {
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;

      const user = await User.findById(userId)
        .populate('challenges', 'name type status duration')
        .select('-__v');

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      const { username, email, profileImage, preferences } = req.body;

      const updateData: any = {};
      if (username) updateData.username = username;
      if (email) updateData.email = email;
      if (profileImage) updateData.profileImage = profileImage;
      if (preferences) updateData.preferences = preferences;

      const user = await User.findByIdAndUpdate(
        userId,
        { $set: updateData },
        { new: true, runValidators: true }
      );

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      next(error);
    }
  }

  async getUserStats(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const totalActions = await CarbonAction.countDocuments({
        userId,
        verified: true
      });

      const actionsByType = await CarbonAction.aggregate([
        { $match: { userId: user._id, verified: true } },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 },
            totalReduction: { $sum: '$carbonReduced' }
          }
        },
        { $sort: { totalReduction: -1 } }
      ]);

      const recentActions = await CarbonAction.find({
        userId,
        verified: true
      })
        .sort({ timestamp: -1 })
        .limit(10)
        .select('type carbonReduced timestamp rewardAmount');

      const monthlyReduction = await CarbonAction.aggregate([
        {
          $match: {
            userId: user._id,
            verified: true,
            timestamp: {
              $gte: new Date(new Date().setMonth(new Date().getMonth() - 6))
            }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$timestamp' },
              month: { $month: '$timestamp' }
            },
            total: { $sum: '$carbonReduced' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]);

      res.json({
        totalCarbonReduced: user.totalCarbonReduced,
        totalActions,
        tokenBalance: user.tokenBalance,
        level: user.level,
        experience: user.experience,
        badges: user.badges,
        actionsByType,
        recentActions,
        monthlyReduction,
        connectedDevices: user.connectedDevices.length,
        ownedNFTs: user.ownedNFTs.length
      });
    } catch (error) {
      next(error);
    }
  }

  async getLeaderboard(req: Request, res: Response, next: NextFunction) {
    try {
      const { timeframe = 'all', limit = 100 } = req.query;

      let dateFilter = {};
      if (timeframe === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        dateFilter = { lastActive: { $gte: weekAgo } };
      } else if (timeframe === 'month') {
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        dateFilter = { lastActive: { $gte: monthAgo } };
      }

      const leaderboard = await User.find(dateFilter)
        .sort({ totalCarbonReduced: -1 })
        .limit(Number(limit))
        .select('username profileImage totalCarbonReduced level badges walletAddress');

      const leaderboardWithRank = leaderboard.map((user, index) => ({
        rank: index + 1,
        ...user.toObject()
      }));

      res.json(leaderboardWithRank);
    } catch (error) {
      next(error);
    }
  }

  async getUserByAddress(req: Request, res: Response, next: NextFunction) {
    try {
      const { walletAddress } = req.params;

      const user = await User.findOne({
        walletAddress: walletAddress.toLowerCase()
      })
        .select('-__v')
        .populate('challenges', 'name type status');

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Only return public information if not the requesting user
      if (req.user?.walletAddress !== walletAddress.toLowerCase()) {
        if (!user.preferences.publicProfile) {
          return res.status(403).json({ error: 'Profile is private' });
        }
      }

      res.json(user);
    } catch (error) {
      next(error);
    }
  }

  async connectDevice(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      const { deviceId, deviceType, credentials } = req.body;

      if (!deviceId || !deviceType) {
        return res.status(400).json({ error: 'Device ID and type required' });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      await user.connectDevice({
        deviceId,
        deviceType,
        connected: true,
        lastSync: new Date(),
        credentials
      });

      res.json({
        message: 'Device connected successfully',
        devices: user.connectedDevices
      });
    } catch (error) {
      next(error);
    }
  }

  async disconnectDevice(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      const { deviceId } = req.params;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const device = user.connectedDevices.find(d => d.deviceId === deviceId);
      if (device) {
        device.connected = false;
      }

      await user.save();

      res.json({
        message: 'Device disconnected successfully',
        devices: user.connectedDevices
      });
    } catch (error) {
      next(error);
    }
  }

  async getDevices(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;

      const user = await User.findById(userId).select('connectedDevices');
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user.connectedDevices);
    } catch (error) {
      next(error);
    }
  }

  async getBadges(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;

      const user = await User.findById(userId).select('badges level totalCarbonReduced');
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Badge definitions
      const badgeDefinitions = [
        { id: 'first_action', name: 'First Step', description: 'Complete your first carbon action' },
        { id: 'eco_warrior', name: 'Eco Warrior', description: 'Reduce 100kg of CO2' },
        { id: 'climate_champion', name: 'Climate Champion', description: 'Reduce 1 ton of CO2' },
        { id: 'level_10', name: 'Rising Star', description: 'Reach level 10' },
        { id: 'level_25', name: 'Climate Hero', description: 'Reach level 25' },
        { id: 'device_master', name: 'Device Master', description: 'Connect 3 IoT devices' },
        { id: 'nft_collector', name: 'NFT Collector', description: 'Own 5 carbon credit NFTs' },
        { id: 'challenge_winner', name: 'Challenge Winner', description: 'Win a challenge' }
      ];

      const earnedBadges = badgeDefinitions.filter(badge =>
        user.badges.includes(badge.id)
      );

      const availableBadges = badgeDefinitions.filter(badge =>
        !user.badges.includes(badge.id)
      );

      res.json({
        earned: earnedBadges,
        available: availableBadges,
        total: earnedBadges.length
      });
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();
