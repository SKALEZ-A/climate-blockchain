import { Router } from 'express';
import { Request, Response, NextFunction } from 'express';
import { MarketOrder } from '../models/MarketOrder.model';
import { NFT } from '../models/NFT.model';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.get('/orders', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nftId, status, limit = 50, skip = 0 } = req.query;

    const query: any = {};
    if (nftId) query.nftId = nftId;
    if (status) query.status = status;

    const orders = await MarketOrder.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip(Number(skip));

    const total = await MarketOrder.countDocuments(query);

    res.json({ orders, total, limit: Number(limit), skip: Number(skip) });
  } catch (error) {
    next(error);
  }
});

router.post('/orders', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nftId, orderType, price, quantity, expiresAt } = req.body;
    const seller = req.user?.walletAddress;

    if (!nftId || !orderType || !price || !quantity) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const nft = await NFT.findOne({ tokenId: nftId });
    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    if (nft.owner.toLowerCase() !== seller?.toLowerCase()) {
      return res.status(403).json({ error: 'Not the owner' });
    }

    const order = await MarketOrder.create({
      nftId,
      orderType,
      price,
      quantity,
      seller,
      remainingQuantity: quantity,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined
    });

    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
});

router.post('/orders/:orderId/fill', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.params;
    const { quantity, transactionHash } = req.body;
    const buyer = req.user?.walletAddress;

    const order = await MarketOrder.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'open') {
      return res.status(400).json({ error: 'Order is not open' });
    }

    await order.fill(buyer!, quantity, transactionHash);

    // Update NFT ownership
    const nft = await NFT.findOne({ tokenId: order.nftId });
    if (nft) {
      await nft.transferOwnership(buyer!, order.price * quantity, 'ETH');
    }

    res.json({ message: 'Order filled successfully', order });
  } catch (error) {
    next(error);
  }
});

router.post('/orders/:orderId/cancel', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.params;
    const walletAddress = req.user?.walletAddress;

    const order = await MarketOrder.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.seller.toLowerCase() !== walletAddress?.toLowerCase()) {
      return res.status(403).json({ error: 'Not the order creator' });
    }

    await order.cancel();

    res.json({ message: 'Order cancelled successfully', order });
  } catch (error) {
    next(error);
  }
});

router.get('/orderbook/:nftId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nftId } = req.params;

    const orderBook = await MarketOrder.getOrderBook(nftId);

    res.json(orderBook);
  } catch (error) {
    next(error);
  }
});

router.get('/stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const totalVolume = await MarketOrder.aggregate([
      { $match: { status: 'filled' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const totalOrders = await MarketOrder.countDocuments({ status: 'filled' });

    const recentSales = await MarketOrder.find({ status: 'filled' })
      .sort({ filledAt: -1 })
      .limit(10);

    res.json({
      totalVolume: totalVolume[0]?.total || 0,
      totalOrders,
      recentSales
    });
  } catch (error) {
    next(error);
  }
});

export default router;
