import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { VerificationService } from '../services/VerificationService';

const router = Router();
const verificationService = new VerificationService();

router.post('/action/:actionId/verify', authenticate, async (req, res, next) => {
  try {
    const { actionId } = req.params;
    const { evidence } = req.body;
    const result = await verificationService.verifyAction(actionId, evidence);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/satellite/verify', authenticate, async (req, res, next) => {
  try {
    const { coordinates, actionType } = req.body;
    const result = await verificationService.verifySatelliteData(coordinates, actionType);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/pending', authenticate, async (req, res, next) => {
  try {
    const pending = await verificationService.getPendingVerifications();
    res.json(pending);
  } catch (error) {
    next(error);
  }
});

export default router;
