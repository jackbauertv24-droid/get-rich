import { Router, Request, Response } from 'express';
import { tradeService } from '../../core/exchange/trade.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { queryInt, param } from '../utils';

export const tradesRouter = Router();

tradesRouter.get('/me', authMiddleware, (req: Request, res: Response) => {
  const trades = tradeService.getUserTrades(req.user!.id, {
    limit: queryInt(req, 'limit'),
    offset: queryInt(req, 'offset'),
  });
  res.json(trades);
});

tradesRouter.get('/item/:itemId', (req: Request, res: Response) => {
  const trades = tradeService.getItemTrades(param(req, 'itemId'), {
    limit: queryInt(req, 'limit'),
    offset: queryInt(req, 'offset'),
  });
  res.json(trades);
});

tradesRouter.get('/recent', (req: Request, res: Response) => {
  const trades = tradeService.getRecentTrades(queryInt(req, 'limit'));
  res.json(trades);
});

tradesRouter.get('/:id', (req: Request, res: Response) => {
  const trade = tradeService.getTradeById(param(req, 'id'));
  res.json(trade);
});
