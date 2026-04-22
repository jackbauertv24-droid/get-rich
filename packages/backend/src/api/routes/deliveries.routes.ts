import { Router, Request, Response } from 'express';
import { deliveryService } from '../../core/delivery/delivery.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { param } from '../utils';

export const deliveriesRouter = Router();

deliveriesRouter.post('/', authMiddleware, (req: Request, res: Response) => {
  const delivery = deliveryService.requestDelivery(req.user!.id, req.body);
  res.status(201).json(delivery);
});

deliveriesRouter.get('/me', authMiddleware, (req: Request, res: Response) => {
  const deliveries = deliveryService.getUserDeliveries(req.user!.id);
  res.json(deliveries);
});

deliveriesRouter.get('/:id', authMiddleware, (req: Request, res: Response) => {
  const delivery = deliveryService.getDelivery(param(req, 'id'));
  res.json(delivery);
});

deliveriesRouter.post('/:id/claim', authMiddleware, (req: Request, res: Response) => {
  const delivery = deliveryService.claimDigitalDelivery(req.user!.id, param(req, 'id'));
  res.json(delivery);
});
