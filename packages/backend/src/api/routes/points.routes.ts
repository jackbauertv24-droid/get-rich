import { Router, Request, Response } from 'express';
import { pointsService, pointTransactionService } from '../../core/points/points.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { adminMiddleware } from '../middleware/admin.middleware';

export const pointsRouter = Router();

pointsRouter.get('/balance', authMiddleware, (req: Request, res: Response) => {
  const balance = pointsService.getBalance(req.user!.id);
  res.json(balance);
});

pointsRouter.get('/transactions', authMiddleware, (req: Request, res: Response) => {
  const { limit, offset } = req.query;
  const transactions = pointsService.getTransactionHistory(req.user!.id, {
    limit: limit ? parseInt(limit as string, 10) : undefined,
    offset: offset ? parseInt(offset as string, 10) : undefined,
  });
  res.json(transactions);
});

pointsRouter.post('/credit', authMiddleware, adminMiddleware, (req: Request, res: Response) => {
  const { userId, amount, description } = req.body;
  const result = pointTransactionService.adminCredit({ userId, amount, description });
  res.json(result);
});
