import { Router, Request, Response } from 'express';
import { orderService } from '../../core/exchange/order.service';
import { orderBookService } from '../../core/exchange/orderbook.service';
import { tradeService } from '../../core/exchange/trade.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { validatePlaceOrder } from '../validators/order.validators';
import { queryInt, param } from '../utils';

export const ordersRouter = Router();

ordersRouter.get('/book/:itemId', (req: Request, res: Response) => {
  const book = orderBookService.getOrderBook(param(req, 'itemId'));
  res.json(book);
});

ordersRouter.get('/my', authMiddleware, (req: Request, res: Response) => {
  const orders = orderBookService.getUserOrders(req.user!.id);
  res.json(orders);
});

ordersRouter.post('/', authMiddleware, validatePlaceOrder, (req: Request, res: Response) => {
  const order = orderService.placeOrder(req.user!.id, req.body);
  res.status(201).json(order);
});

ordersRouter.delete('/:id', authMiddleware, (req: Request, res: Response) => {
  const order = orderService.cancelOrder(req.user!.id, param(req, 'id'));
  res.json(order);
});

ordersRouter.get('/trades', authMiddleware, (req: Request, res: Response) => {
  const trades = tradeService.getUserTrades(req.user!.id, {
    limit: queryInt(req, 'limit'),
    offset: queryInt(req, 'offset'),
  });
  res.json(trades);
});

ordersRouter.get('/trades/item/:itemId', (req: Request, res: Response) => {
  const trades = tradeService.getItemTrades(param(req, 'itemId'), {
    limit: queryInt(req, 'limit'),
    offset: queryInt(req, 'offset'),
  });
  res.json(trades);
});

ordersRouter.get('/trades/recent', (req: Request, res: Response) => {
  const trades = tradeService.getRecentTrades(queryInt(req, 'limit'));
  res.json(trades);
});
