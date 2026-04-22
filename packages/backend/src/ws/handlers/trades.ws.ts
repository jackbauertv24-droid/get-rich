import { broadcast, sendToUser } from '../websocket';
import { createLogger } from '../../utils/logger';

const logger = createLogger('TradesWS');

export function broadcastListingUpdate(listingId: string, data: { event: string; itemId: string; price: number; remainingQty: number }): void {
  broadcast('listings', data);
  logger.debug(`Broadcast listing update for ${listingId}`);
}
