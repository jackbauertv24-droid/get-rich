import { v4 as uuidv4 } from 'uuid';
import { Database } from 'better-sqlite3';
import { getDb } from '../../infra/db/connection';
import { SqliteOrderRepository, SqliteTradeRepository, SqliteUserRepository, SqliteInventoryRepository, SqliteEscrowRepository } from '../../infra/db/repositories';
import { ValidationError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { CreateOrderData, OrderResponse, OrderBookSnapshot, OrderBookLevel } from './types';
import { Order, Trade } from '../../infra/db/types';
import { matchingEngine, MatchResult } from './matching.engine';
import { orderBookService } from './orderbook.service';
import { inventoryService } from '../items/item.service';
import { pointTransactionService } from '../points/points.service';
import { itemService } from '../items/item.service';

const logger = createLogger('OrderService');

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

export class OrderService {
  private db: Database = getDb();
  private orderRepo = new SqliteOrderRepository(this.db);
  private tradeRepo = new SqliteTradeRepository(this.db);
  private userRepo = new SqliteUserRepository(this.db);
  private inventoryRepo = new SqliteInventoryRepository(this.db);
  private escrowRepo = new SqliteEscrowRepository(this.db);

  placeOrder(userId: string, data: CreateOrderData): OrderResponse {
    const { itemId, side, price, quantity } = data;

    if (price <= 0) throw new ValidationError('Price must be positive');
    if (quantity <= 0) throw new ValidationError('Quantity must be positive');

    const item = itemService.getById(itemId);

    if (side === 'bid') {
      matchingEngine.validateBid(userId, price, quantity);
    } else {
      matchingEngine.validateAsk(userId, itemId, quantity);
      inventoryService.lockInventory(userId, itemId, quantity);
    }

    const order = this.orderRepo.create({
      id: uuidv4(),
      userId,
      itemId,
      side,
      price,
      quantity,
    });

    logger.info(`Placed ${side} order ${order.id} for item ${itemId} at ${price} x ${quantity}`);

    const matchResult = matchingEngine.match(order);

    if (matchResult.matches.length > 0) {
      this.executeMatches(matchResult.matches, order.itemId);
    }

    return toOrderResponse(this.orderRepo.findById(order.id)!);
  }

  private executeMatches(matches: MatchResult['matches'], itemId: string): void {
    for (const match of matches) {
      this.executeMatch(match, itemId);
    }
  }

  private executeMatch(match: { bidOrderId: string; askOrderId: string; price: number; quantity: number }, itemId: string): void {
    const bidOrder = this.orderRepo.findById(match.bidOrderId)!;
    const askOrder = this.orderRepo.findById(match.askOrderId)!;

    const buyer = this.userRepo.findById(bidOrder.userId)!;
    const seller = this.userRepo.findById(askOrder.userId)!;

    const totalPoints = match.price * match.quantity;

    this.db.prepare('BEGIN').run();

    try {
      pointTransactionService.debitPoints(
        buyer.id,
        totalPoints,
        'purchase',
        'trade',
        undefined,
        `Purchased ${match.quantity} of ${itemId} at ${match.price} points`
      );

      pointTransactionService.creditPoints(
        seller.id,
        totalPoints,
        'sale',
        'trade',
        undefined,
        `Sold ${match.quantity} of ${itemId} at ${match.price} points`
      );

      inventoryService.unlockInventory(seller.id, itemId, match.quantity);
      inventoryService.removeItemFromInventory(seller.id, itemId, match.quantity);
      inventoryService.addItemToInventory(buyer.id, itemId, match.quantity);

      this.orderRepo.updateFilledQty(bidOrder.id, match.quantity);
      this.orderRepo.updateFilledQty(askOrder.id, match.quantity);

      const trade = this.tradeRepo.create({
        id: uuidv4(),
        itemId,
        buyOrderId: bidOrder.id,
        sellOrderId: askOrder.id,
        buyerId: buyer.id,
        sellerId: seller.id,
        price: match.price,
        quantity: match.quantity,
        source: 'orderbook',
      });

      this.escrowRepo.create({
        id: uuidv4(),
        tradeId: trade.id,
        buyerId: buyer.id,
        sellerId: seller.id,
        itemId,
        itemQty: match.quantity,
        pointsAmount: totalPoints,
      });

      logger.info(`Executed trade: ${match.quantity} of ${itemId} at ${match.price} between buyer ${buyer.id} and seller ${seller.id}`);

      this.db.prepare('COMMIT').run();
    } catch (err) {
      this.db.prepare('ROLLBACK').run();
      logger.error(`Trade execution failed, rolled back`, err);
      throw err;
    }
  }

  cancelOrder(userId: string, orderId: string): OrderResponse {
    const order = this.orderRepo.findById(orderId);
    if (!order) {
      throw new NotFoundError('Order', orderId);
    }
    if (order.userId !== userId) {
      throw new ForbiddenError('Cannot cancel another user\'s order');
    }
    if (order.status === 'filled' || order.status === 'cancelled') {
      throw new ValidationError('Order already completed');
    }

    if (order.side === 'ask') {
      const remainingQty = order.quantity - order.filledQty;
      inventoryService.unlockInventory(userId, order.itemId, remainingQty);
    }

    this.orderRepo.cancel(orderId);
    logger.info(`Cancelled order ${orderId}`);

    return toOrderResponse(this.orderRepo.findById(orderId)!);
  }
}

export const orderService = new OrderService();