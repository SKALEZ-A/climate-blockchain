import { Request, Response, NextFunction } from 'express';
import { CarbonAction } from '../models/CarbonAction.model';
import { User } from '../models/User.model';
import { VerificationService } from '../services/VerificationService';
import { BlockchainService } from '../services/BlockchainService';
import { logger } from '../utils/logger';

const verificationService = new VerificationService();
const blockchainService = new BlockchainService();

export class ActionController {
  async submitAction(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      const walletAddress = req.user?.walletAddress;
      const {
        type,
        description,
        carbonReduced,
        verificationSource,
        metadata,
        location,
        images
      } = req.body;

      if (!type || !description || !carbonReduced || !verificationSource) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Create verification data
      const verificationData = {
        source: verificationSource,
        confidence: 0.5,
        timestamp: new Date(),
        metadata: metadata || {}
      };

      // Create action
      const action = await CarbonAction.create({
        userId,
        walletAddress,
        type,
        description,
        carbonReduced,
        verificationData,
        location,
        images,
        metadata,
        status: 'pending'
      });

      // Trigger verification process
      verificationService.verifyAction(action._id.toString()).catch(err => {
        logger.error('Verification error:', err);
      });

      res.status(201).json({
        message: 'Action submitted successfully',
        action
      });
    } catch (error) {
      next(error);
    }
  }

  async getActions(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      const { status, type, limit = 50, skip = 0 } = req.query;

      const query: any = { userId };
      if (status) query.status = status;
      if (type) query.type = type;

      const actions = await CarbonAction.find(query)
        .sort({ timestamp: -1 })
        .limit(Number(limit))
        .skip(Number(skip));

      const total = await CarbonAction.countDocuments(query);

      res.json({
        actions,
        total,
        limit: Number(limit),
        skip: Number(skip)
      });
    } catch (error) {
      next(error);
    }
  }

  async getActionById(req: Request, res: Response, next: NextFunction) {
    try {
      const { actionId } = req.params;

      const action = await CarbonAction.findById(actionId).populate(
        'userId',
        'username profileImage walletAddress'
      );

      if (!action) {
        return res.status(404).json({ error: 'Action not found' });
      }

      res.json(action);
    } catch (error) {
      next(error);
    }
  }

  async verifyAction(req: Request, res: Response, next: NextFunction) {
    try {
      const { actionId } = req.params;
      const { approved, rejectionReason } = req.body;

      const action = await CarbonAction.findById(actionId);
      if (!action) {
        return res.status(404).json({ error: 'Action not found' });
      }

      if (approved) {
        // Calculate reward
        const rewardAmount = action.carbonReduced * 10; // 10 tokens per kg

        // Mint tokens on blockchain
        const txHash = await blockchainService.mintRewardTokens(
          action.walletAddress,
          rewardAmount
        );

        // Update action
        await action.verify(txHash, rewardAmount);

        // Update user
        const user = await User.findById(action.userId);
        if (user) {
          await user.addCarbonAction({
            actionId: action._id.toString(),
            type: action.type,
            timestamp: action.timestamp,
            carbonReduced: action.carbonReduced,
            verified: true,
            rewardAmount,
            transactionHash: txHash
          });
        }

        res.json({
          message: 'Action verified successfully',
          action,
          transactionHash: txHash
        });
      } else {
        await action.reject(rejectionReason || 'Verification failed');
        res.json({
          message: 'Action rejected',
          action
        });
      }
    } catch (error) {
      next(error);
    }
  }

  async getPendingActions(req: Request, res: Response, next: NextFunction) {
    try {
      const { limit = 50 } = req.query;

      const actions = await CarbonAction.find({ status: 'pending' })
        .sort({ timestamp: 1 })
        .limit(Number(limit))
        .populate('userId', 'username profileImage walletAddress');

      res.json(actions);
    } catch (error) {
      next(error);
    }
  }

  async getRecentActions(req: Request, res: Response, next: NextFunction) {
    try {
      const { limit = 20 } = req.query;

      const actions = await CarbonAction.find({ verified: true })
        .sort({ timestamp: -1 })
        .limit(Number(limit))
        .populate('userId', 'username profileImage walletAddress');

      res.json(actions);
    } catch (error) {
      next(error);
    }
  }

  async getActionStats(req: Request, res: Response, next: NextFunction) {
    try {
      const totalActions = await CarbonAction.countDocuments({ verified: true });
      const totalCarbonReduced = await CarbonAction.aggregate([
        { $match: { verified: true } },
        { $group: { _id: null, total: { $sum: '$carbonReduced' } } }
      ]);

      const actionsByType = await CarbonAction.aggregate([
        { $match: { verified: true } },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 },
            totalReduction: { $sum: '$carbonReduced' }
          }
        },
        { $sort: { totalReduction: -1 } }
      ]);

      const dailyActions = await CarbonAction.aggregate([
        {
          $match: {
            verified: true,
            timestamp: {
              $gte: new Date(new Date().setDate(new Date().getDate() - 30))
            }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$timestamp' },
              month: { $month: '$timestamp' },
              day: { $dayOfMonth: '$timestamp' }
            },
            count: { $sum: 1 },
            totalReduction: { $sum: '$carbonReduced' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]);

      res.json({
        totalActions,
        totalCarbonReduced: totalCarbonReduced[0]?.total || 0,
        actionsByType,
        dailyActions
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteAction(req: Request, res: Response, next: NextFunction) {
    try {
      const { actionId } = req.params;
      const userId = req.user?.userId;

      const action = await CarbonAction.findOne({
        _id: actionId,
        userId
      });

      if (!action) {
        return res.status(404).json({ error: 'Action not found' });
      }

      if (action.verified) {
        return res.status(400).json({ error: 'Cannot delete verified action' });
      }

      await CarbonAction.findByIdAndDelete(actionId);

      res.json({ message: 'Action deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  async updateAction(req: Request, res: Response, next: NextFunction) {
    try {
      const { actionId } = req.params;
      const userId = req.user?.userId;
      const { description, images, metadata } = req.body;

      const action = await CarbonAction.findOne({
        _id: actionId,
        userId
      });

      if (!action) {
        return res.status(404).json({ error: 'Action not found' });
      }

      if (action.verified) {
        return res.status(400).json({ error: 'Cannot update verified action' });
      }

      if (description) action.description = description;
      if (images) action.images = images;
      if (metadata) action.metadata = { ...action.metadata, ...metadata };

      await action.save();

      res.json({
        message: 'Action updated successfully',
        action
      });
    } catch (error) {
      next(error);
    }
  }
}

export const actionController = new ActionController();
