import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import * as actionController from '../controllers/action.controller';

const router = Router();

router.post('/', authenticate, actionController.createAction);
router.get('/', authenticate, actionController.getActions);
router.get('/:id', authenticate, actionController.getActionById);
router.put('/:id', authenticate, actionController.updateAction);
router.delete('/:id', authenticate, actionController.deleteAction);
router.post('/:id/complete', authenticate, actionController.completeAction);
router.get('/user/:userId', authenticate, actionController.getUserActions);
router.get('/category/:category', authenticate, actionController.getActionsByCategory);

export default router;
