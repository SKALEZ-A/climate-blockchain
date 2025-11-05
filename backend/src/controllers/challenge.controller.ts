import { Request, Response, NextFunction } from 'express';
import { Challenge } from '../models/Challenge.model';

export const createChallenge = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const challengeData = req.body;
    const challenge = await Challenge.create(challengeData);
    res.status(201).json(challenge);
  } catch (error) {
    next(error);
  }
};

export const getChallenges = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, category, limit, offset } = req.query;
    const challenges = await Challenge.find({
      ...(status && { status }),
      ...(category && { category })
    })
      .limit(parseInt(limit as string) || 20)
      .skip(parseInt(offset as string) || 0);
    res.json(challenges);
  } catch (error) {
    next(error);
  }
};

export const getChallengeById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const challenge = await Challenge.findById(id);
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }
    res.json(challenge);
  } catch (error) {
    next(error);
  }
};

export const updateChallenge = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const challenge = await Challenge.findByIdAndUpdate(id, updates, { new: true });
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }
    res.json(challenge);
  } catch (error) {
    next(error);
  }
};

export const deleteChallenge = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const challenge = await Challenge.findByIdAndDelete(id);
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }
    res.json({ message: 'Challenge deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const joinChallenge = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const challenge = await Challenge.findById(id);
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }
    // Add user to participants
    if (!challenge.participants.includes(userId)) {
      challenge.participants.push(userId);
      await challenge.save();
    }
    res.json(challenge);
  } catch (error) {
    next(error);
  }
};

export const leaveChallenge = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const challenge = await Challenge.findById(id);
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }
    challenge.participants = challenge.participants.filter(p => p !== userId);
    await challenge.save();
    res.json(challenge);
  } catch (error) {
    next(error);
  }
};

export const getChallengeLeaderboard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const challenge = await Challenge.findById(id).populate('participants');
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }
    // Sort participants by progress
    const leaderboard = challenge.participants.sort((a: any, b: any) => b.progress - a.progress);
    res.json(leaderboard);
  } catch (error) {
    next(error);
  }
};
