import { getDb } from '../../infra/db/connection';
import { SqliteOrderRepository, SqliteTradeRepository } from '../../infra/db/repositories';
import { createLogger } from '../../utils/logger';
import { OrderBookSnapshot, OrderBookLevel, OrderResponse } from './types';
import { Order, Trade } from '../../infra/db/types';

const logger = createLogger('OrderBookService');

function toOrderResponse(order: Order): OrderResponse {
  return {
    id: order.id,
    userId: order.userId,
    itemId: order.itemId,
    side: order.side,
    price: order.price,
    quantity: order.quantity,
    filledQty: order.filledQty,
    remainingQty: order.quantity - order.filledQty,
    status: order.status,
    createdAt: order.createdAt,
  };
}

export class OrderBookService {
  private orderRepo = new SqliteOrderRepository(getDb());
  private tradeRepo = new SqliteTradeRepository(getDb());

  getOrderBook(itemId: string): OrderBookSnapshot {
    const bids = this.orderRepo.findOpenByItem(itemId, 'bid');
    const asks = this.orderRepo.findOpenByItem(itemId, 'ask');

    const bidLevels = this.aggregateLevels(bids);
    const askLevels = this.aggregateLevels(asks);

    const recentTrades = this.tradeRepo.getByItem(itemId, { limit: 1 });
    const lastPrice = recentTrades.length > 0 ? recentTrades[0].price : null;

    return {
      itemId,
      bids: bidLevels,
      asks: askLevels,
      lastPrice,
      bestBid: bidLevels.length > 0 ? bidLevels[0].price : null,
      bestAsk: askLevels.length > 0 ? askLevels[0].price : null,
    };
  }

  private aggregateLevels(orders: Order[]): OrderBookLevel[] {
    const levelMap = new Map<number, { quantity: number; orders: number }>();

    for (const order of orders) {
      const remainingQty = order.quantity - order.filledQty;
      if (remainingQty <= 0) continue;

      const existing = levelMap.get(order.price) || { quantity: 0, orders: 0 };
      existing.quantity += remainingQty;
      existing.orders += 1;
      levelMap.set(order.price, existing);
    }

    return Array.from(levelMap.entries())
      .map(([price, data]) => ({ price, quantity: data.quantity, orders: data.orders }))
      .sort((a, b) => b.price - a.price);
  }

  getUserOrders(userId: string): OrderResponse[] {
    const orders = this.orderRepo.findOpenByUser(userId);
    return orders.map(toOrderResponse);
  }

  getOrderById(id: string): OrderResponse | null {
    const order = this.orderRepo.findById(id);
    return order ? toOrderResponse(order) : null;
  }
}

export const orderBookService = new OrderBookService();