import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import * as userController from '../controllers/user.controller';

const router = Router();

router.get('/profile', authenticate, userController.getProfile);
router.put('/profile', authenticate, userController.updateProfile);
router.get('/:id', authenticate, userController.getUserById);
router.get('/:id/stats', authenticate, userController.getUserStats);
router.post('/:id/follow', authenticate, userController.followUser);
router.delete('/:id/follow', authenticate, userController.unfollowUser);
router.get('/:id/followers', authenticate, userController.getFollowers);
router.get('/:id/following', authenticate, userController.getFollowing);

export default router;
