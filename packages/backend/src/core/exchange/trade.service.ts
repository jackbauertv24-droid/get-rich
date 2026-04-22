import { getDb } from '../../infra/db/connection';
import { SqliteTradeRepository, SqliteItemRepository } from '../../infra/db/repositories';
import { createLogger } from '../../utils/logger';
import { Trade } from '../../infra/db/types';

const logger = createLogger('TradeService');

export interface TradeResponse {
  id: string;
  itemId: string;
  itemName: string;
  buyOrderId: string;
  sellOrderId: string;
  buyerId: string;
  sellerId: string;
  price: number;
  quantity: number;
  source: 'orderbook' | 'listing';
  createdAt: string;
}

export class TradeService {
  private tradeRepo = new SqliteTradeRepository(getDb());
  private itemRepo = new SqliteItemRepository(getDb());

  private toResponse(trade: Trade): TradeResponse {
    const item = this.itemRepo.findById(trade.itemId);
    return {
      id: trade.id,
      itemId: trade.itemId,
      itemName: item?.name || 'Unknown',
      buyOrderId: trade.buyOrderId,
      sellOrderId: trade.sellOrderId,
      buyerId: trade.buyerId,
      sellerId: trade.sellerId,
      price: trade.price,
      quantity: trade.quantity,
      source: trade.source,
      createdAt: trade.createdAt,
    };
  }

  getUserTrades(userId: string, options?: { limit?: number; offset?: number }): TradeResponse[] {
    const trades = this.tradeRepo.getByUser(userId, options);
    return trades.map(this.toResponse.bind(this));
  }

  getItemTrades(itemId: string, options?: { limit?: number; offset?: number }): TradeResponse[] {
    const trades = this.tradeRepo.getByItem(itemId, options);
    return trades.map(this.toResponse.bind(this));
  }

  getRecentTrades(limit = 50): TradeResponse[] {
    const trades = this.tradeRepo.getRecent(limit);
    return trades.map(this.toResponse.bind(this));
  }

  getTradeById(id: string): TradeResponse | null {
    const trade = this.tradeRepo.findById(id);
    return trade ? this.toResponse(trade) : null;
  }
}

export const tradeService = new TradeService();