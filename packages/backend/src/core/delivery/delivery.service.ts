import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../../infra/db/connection';
import { SqliteDeliveryRepository, SqliteTradeRepository, SqliteItemRepository } from '../../infra/db/repositories';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { CreateDeliveryRequest, DeliveryResponse, UpdateDeliveryStatusRequest } from './types';
import { Delivery } from '../../infra/db/types';

const logger = createLogger('DeliveryService');

function toDeliveryResponse(delivery: Delivery): DeliveryResponse {
  return {
    id: delivery.id,
    tradeId: delivery.tradeId,
    userId: delivery.userId,
    itemId: delivery.itemId,
    itemType: delivery.itemType,
    quantity: delivery.quantity,
    status: delivery.status,
    address: delivery.address,
    trackingNumber: delivery.trackingNumber,
    accessKey: delivery.accessKey,
    shippedAt: delivery.shippedAt,
    deliveredAt: delivery.deliveredAt,
    createdAt: delivery.createdAt,
  };
}

export class DeliveryService {
  private deliveryRepo = new SqliteDeliveryRepository(getDb());
  private tradeRepo = new SqliteTradeRepository(getDb());
  private itemRepo = new SqliteItemRepository(getDb());

  requestDelivery(userId: string, data: CreateDeliveryRequest): DeliveryResponse {
    const trade = this.tradeRepo.findById(data.tradeId);
    if (!trade) throw new NotFoundError('Trade', data.tradeId);
    if (trade.buyerId !== userId) throw new ValidationError('Only the buyer can request delivery');

    const existingDelivery = this.deliveryRepo.findByTrade(data.tradeId);
    if (existingDelivery) throw new ValidationError('Delivery already requested for this trade');

    const item = this.itemRepo.findById(trade.itemId);
    if (!item) throw new NotFoundError('Item', trade.itemId);

    if (item.type === 'physical' && !data.address) {
      throw new ValidationError('Shipping address required for physical items');
    }

    const delivery = this.deliveryRepo.create({
      id: uuidv4(),
      tradeId: data.tradeId,
      userId,
      itemId: trade.itemId,
      itemType: item.type,
      quantity: trade.quantity,
      address: data.address,
    });

    logger.info(`Created delivery ${delivery.id} for trade ${data.tradeId} (${item.type})`);
    return toDeliveryResponse(delivery);
  }

  getDelivery(id: string): DeliveryResponse {
    const delivery = this.deliveryRepo.findById(id);
    if (!delivery) throw new NotFoundError('Delivery', id);
    return toDeliveryResponse(delivery);
  }

  getUserDeliveries(userId: string): DeliveryResponse[] {
    const deliveries = this.deliveryRepo.findByUser(userId);
    return deliveries.map(toDeliveryResponse);
  }

  claimDigitalDelivery(userId: string, deliveryId: string): DeliveryResponse {
    const delivery = this.deliveryRepo.findById(deliveryId);
    if (!delivery) throw new NotFoundError('Delivery', deliveryId);
    if (delivery.userId !== userId) throw new ValidationError('Not your delivery');
    if (delivery.itemType !== 'digital') throw new ValidationError('Not a digital delivery');
    if (delivery.status !== 'pending') throw new ValidationError('Delivery not in pending status');

    const updated = this.deliveryRepo.updateStatus(deliveryId, 'claimed');
    logger.info(`Digital delivery ${deliveryId} claimed by user ${userId}`);
    return toDeliveryResponse(updated);
  }

  updateDeliveryStatus(id: string, data: UpdateDeliveryStatusRequest): DeliveryResponse {
    const delivery = this.deliveryRepo.findById(id);
    if (!delivery) throw new NotFoundError('Delivery', id);

    const updated = this.deliveryRepo.updateStatus(id, data.status, {
      trackingNumber: data.trackingNumber,
    });

    logger.info(`Updated delivery ${id} status to ${data.status}`);
    return toDeliveryResponse(updated);
  }
}

export const deliveryService = new DeliveryService();