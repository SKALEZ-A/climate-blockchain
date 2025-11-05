import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.model';
import { logger } from '../utils/logger';
import { ethers } from 'ethers';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export class AuthController {
  async getNonce(req: Request, res: Response, next: NextFunction) {
    try {
      const { walletAddress } = req.params;

      if (!ethers.isAddress(walletAddress)) {
        return res.status(400).json({ error: 'Invalid wallet address' });
      }

      const nonce = Math.floor(Math.random() * 1000000).toString();
      
      // Store nonce temporarily (in production, use Redis)
      // For now, we'll return it directly
      
      res.json({ nonce });
    } catch (error) {
      next(error);
    }
  }

  async verifySignature(req: Request, res: Response, next: NextFunction) {
    try {
      const { walletAddress, signature, message } = req.body;

      if (!walletAddress || !signature || !message) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Verify the signature
      const recoveredAddress = ethers.verifyMessage(message, signature);

      if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
        return res.status(401).json({ error: 'Invalid signature' });
      }

      // Find or create user
      let user = await User.findOne({ walletAddress: walletAddress.toLowerCase() });

      if (!user) {
        // Create new user with default username
        const username = `user_${walletAddress.slice(2, 8)}`;
        user = await User.create({
          walletAddress: walletAddress.toLowerCase(),
          username
        });
      }

      // Update last active
      user.lastActive = new Date();
      await user.save();

      // Generate JWT token
      const token = jwt.sign(
        {
          userId: user._id,
          walletAddress: user.walletAddress
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      res.json({
        token,
        user: {
          id: user._id,
          walletAddress: user.walletAddress,
          username: user.username,
          profileImage: user.profileImage,
          level: user.level,
          totalCarbonReduced: user.totalCarbonReduced
        }
      });
    } catch (error) {
      logger.error('Signature verification error:', error);
      next(error);
    }
  }

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ error: 'Token required' });
      }

      // Verify old token
      const decoded: any = jwt.verify(token, JWT_SECRET);

      // Generate new token
      const newToken = jwt.sign(
        {
          userId: decoded.userId,
          walletAddress: decoded.walletAddress
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      res.json({ token: newToken });
    } catch (error) {
      res.status(401).json({ error: 'Invalid token' });
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      // In a production app, you might want to blacklist the token
      res.json({ message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
