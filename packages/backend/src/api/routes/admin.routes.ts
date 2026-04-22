import { Router, Request, Response } from 'express';
import { deliveryService } from '../../core/delivery/delivery.service';
import { settlementService } from '../../core/settlement/settlement.service';
import { itemService } from '../../core/items/item.service';
import { pointTransactionService } from '../../core/points/points.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { adminMiddleware } from '../middleware/admin.middleware';
import { queryString, param } from '../utils';

export const adminRouter = Router();

adminRouter.use(authMiddleware, adminMiddleware);

adminRouter.post('/items', (req: Request, res: Response) => {
  const item = itemService.create(req.body);
  res.status(201).json(item);
});

adminRouter.patch('/items/:id', (req: Request, res: Response) => {
  const item = itemService.update(param(req, 'id'), req.body);
  res.json(item);
});

adminRouter.delete('/items/:id', (req: Request, res: Response) => {
  itemService.delete(param(req, 'id'));
  res.status(204).send();
});

adminRouter.post('/points/credit', (req: Request, res: Response) => {
  const { userId, amount, description } = req.body;
  const result = pointTransactionService.adminCredit({ userId, amount, description });
  res.json(result);
});

adminRouter.get('/deliveries', (req: Request, res: Response) => {
  const userId = queryString(req, 'userId');
  if (userId) {
    const deliveries = deliveryService.getUserDeliveries(userId);
    res.json(deliveries);
  } else {
    res.json([]);
  }
});

adminRouter.patch('/deliveries/:id', (req: Request, res: Response) => {
  const delivery = deliveryService.updateDeliveryStatus(param(req, 'id'), req.body);
  res.json(delivery);
});

adminRouter.patch('/escrow/:id/release', (req: Request, res: Response) => {
  const escrow = settlementService.releaseEscrow(param(req, 'id'));
  res.json(escrow);
});

adminRouter.patch('/escrow/:id/refund', (req: Request, res: Response) => {
  const escrow = settlementService.refundEscrow(param(req, 'id'));
  res.json(escrow);
});
