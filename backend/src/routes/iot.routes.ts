import { Router } from 'express';
import { Request, Response, NextFunction } from 'express';
import { IoTIntegrationService } from '../services/IoTIntegrationService';
import { authenticate } from '../middleware/authenticate';

const router = Router();
const iotService = new IoTIntegrationService();

router.post('/connect', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { deviceType, credentials } = req.body;
    const userId = req.user?.userId;

    if (!deviceType || !credentials) {
      return res.status(400).json({ error: 'Device type and credentials required' });
    }

    const result = await iotService.connectDevice(deviceType, credentials, userId!);

    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/devices/:deviceId/data', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { deviceId } = req.params;
    const { startDate, endDate } = req.query;

    const data = await iotService.fetchDeviceData(
      deviceId,
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined
    );

    res.json(data);
  } catch (error) {
    next(error);
  }
});

router.post('/sync/:deviceId', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { deviceId } = req.params;

    const result = await iotService.syncDevice(deviceId);

    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/supported-devices', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const devices = iotService.getSupportedDevices();
    res.json(devices);
  } catch (error) {
    next(error);
  }
});

export default router;
