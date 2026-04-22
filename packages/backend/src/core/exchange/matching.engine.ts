import { getDb } from '../../infra/db/connection';
import { SqliteOrderRepository, SqliteInventoryRepository, SqliteUserRepository } from '../../infra/db/repositories';
import { ValidationError, NotFoundError, InsufficientFundsError, InsufficientInventoryError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { OrderBookService, orderBookService } from './orderbook.service';
import { CreateOrderData, OrderResponse, OrderBookLevel } from './types';
import { Order } from '../../infra/db/types';
import { inventoryService } from '../items/item.service';
import { PointsService, pointsService } from '../points/points.service';

const logger = createLogger('MatchingEngine');

export interface MatchResult {
  matches: Array<{
    bidOrderId: string;
    askOrderId: string;
    price: number;
    quantity: number;
  }>;
}

export class MatchingEngine {
  private orderRepo = new SqliteOrderRepository(getDb());
  private userRepo = new SqliteUserRepository(getDb());
  private inventoryRepo = new SqliteInventoryRepository(getDb());

  match(newOrder: Order): MatchResult {
    const oppositeSide = newOrder.side === 'bid' ? 'ask' : 'bid';
    const oppositeOrders = this.orderRepo.findOpenByItem(newOrder.itemId, oppositeSide);

    const matches: MatchResult['matches'] = [];
    let remainingQty = newOrder.quantity - newOrder.filledQty;

    for (const oppositeOrder of oppositeOrders) {
      if (remainingQty <= 0) break;

      const oppositeRemaining = oppositeOrder.quantity - oppositeOrder.filledQty;
      if (oppositeRemaining <= 0) continue;

      if (newOrder.side === 'bid' && newOrder.price < oppositeOrder.price) continue;
      if (newOrder.side === 'ask' && newOrder.price > oppositeOrder.price) continue;

      const matchPrice = oppositeOrder.price;
      const matchQty = Math.min(remainingQty, oppositeRemaining);

      matches.push({
        bidOrderId: newOrder.side === 'bid' ? newOrder.id : oppositeOrder.id,
        askOrderId: newOrder.side === 'ask' ? newOrder.id : oppositeOrder.id,
        price: matchPrice,
        quantity: matchQty,
      });

      remainingQty -= matchQty;
    }

    logger.debug(`Matching engine found ${matches.length} matches for order ${newOrder.id}`);
    return { matches };
  }

  validateBid(userId: string, price: number, quantity: number): void {
    const totalCost = price * quantity;
    const balance = pointsService.getBalance(userId).balance;

    if (balance < totalCost) {
      throw new InsufficientFundsError(totalCost, balance);
    }
  }

  validateAsk(userId: string, itemId: string, quantity: number): void {
    const available = inventoryService.getAvailableQty(userId, itemId);

    if (available < quantity) {
      throw new InsufficientInventoryError(itemId, quantity, available);
    }
  }
}

export const matchingEngine = new MatchingEngine();