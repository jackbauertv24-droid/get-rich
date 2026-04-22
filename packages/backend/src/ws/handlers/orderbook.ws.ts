import { broadcast, sendToUser } from '../websocket';
import { createLogger } from '../../utils/logger';
import { OrderBookSnapshot } from '../../core/exchange/types';

const logger = createLogger('OrderBookWS');

export function broadcastOrderBookUpdate(itemId: string, snapshot: OrderBookSnapshot): void {
  broadcast(`orderbook:${itemId}`, { event: 'update', snapshot });
  logger.debug(`Broadcast order book update for ${itemId}`);
}

export function broadcastTrade(itemId: string, trade: { id: string; price: number; quantity: number; buyerId: string; sellerId: string }): void {
  broadcast(`orderbook:${itemId}`, { event: 'trade', trade });
  broadcast('trades', { event: 'trade', trade });

  sendToUser(trade.buyerId, { event: 'trade_executed', side: 'buy', trade });
  sendToUser(trade.sellerId, { event: 'trade_executed', side: 'sell', trade });

  logger.debug(`Broadcast trade for ${itemId}`);
}
