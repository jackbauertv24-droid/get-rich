import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../../infra/db/connection';
import { SqliteItemRepository, SqliteInventoryRepository } from '../../infra/db/repositories';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { CreateItemData, UpdateItemData, ItemResponse, InventoryResponse } from './types';
import { Item } from '../../infra/db/types';

const logger = createLogger('ItemService');

function toItemResponse(item: Item): ItemResponse {
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    type: item.type,
    imageUrl: item.imageUrl,
    metadata: item.metadata,
    createdAt: item.createdAt,
  };
}

export class ItemService {
  private itemRepo = new SqliteItemRepository(getDb());

  create(data: CreateItemData): ItemResponse {
    logger.info(`Creating item: ${data.name}`);
    const item = this.itemRepo.create({
      id: uuidv4(),
      ...data,
    });
    return toItemResponse(item);
  }

  getById(id: string): ItemResponse {
    const item = this.itemRepo.findById(id);
    if (!item) {
      throw new NotFoundError('Item', id);
    }
    return toItemResponse(item);
  }

  getAll(options?: { limit?: number; offset?: number }): ItemResponse[] {
    const items = this.itemRepo.findAll(options);
    return items.map(toItemResponse);
  }

  update(id: string, data: UpdateItemData): ItemResponse {
    logger.info(`Updating item ${id}`);
    const item = this.itemRepo.findById(id);
    if (!item) {
      throw new NotFoundError('Item', id);
    }
    const updated = this.itemRepo.update(id, data);
    return toItemResponse(updated);
  }

  delete(id: string): void {
    const item = this.itemRepo.findById(id);
    if (!item) {
      throw new NotFoundError('Item', id);
    }
    logger.info(`Deleting item ${id}`);
    this.itemRepo.delete(id);
  }
}

export class InventoryService {
  private inventoryRepo = new SqliteInventoryRepository(getDb());
  private itemRepo = new SqliteItemRepository(getDb());

  getUserInventory(userId: string): InventoryResponse[] {
    const invs = this.inventoryRepo.getByUser(userId);
    return invs.map(inv => {
      const item = this.itemRepo.findById(inv.itemId);
      return {
        itemId: inv.itemId,
        itemName: item?.name || 'Unknown',
        quantity: inv.quantity,
        availableQty: inv.availableQty,
        lockedQty: inv.lockedQty,
      };
    });
  }

  addItemToInventory(userId: string, itemId: string, quantity: number): void {
    if (quantity <= 0) {
      throw new ValidationError('Quantity must be positive');
    }
    const item = this.itemRepo.findById(itemId);
    if (!item) {
      throw new NotFoundError('Item', itemId);
    }
    logger.info(`Adding ${quantity} of item ${itemId} to user ${userId} inventory`);
    this.inventoryRepo.add(userId, itemId, quantity);
  }

  removeItemFromInventory(userId: string, itemId: string, quantity: number): void {
    if (quantity <= 0) {
      throw new ValidationError('Quantity must be positive');
    }
    const available = this.inventoryRepo.getAvailableQty(userId, itemId);
    if (available < quantity) {
      throw new ValidationError(`Insufficient inventory: have ${available}, need ${quantity}`);
    }
    logger.info(`Removing ${quantity} of item ${itemId} from user ${userId} inventory`);
    this.inventoryRepo.subtract(userId, itemId, quantity);
  }

  lockInventory(userId: string, itemId: string, quantity: number): void {
    if (quantity <= 0) {
      throw new ValidationError('Quantity must be positive');
    }
    const available = this.inventoryRepo.getAvailableQty(userId, itemId);
    if (available < quantity) {
      throw new ValidationError(`Insufficient available inventory: have ${available}, need ${quantity}`);
    }
    logger.debug(`Locking ${quantity} of item ${itemId} for user ${userId}`);
    this.inventoryRepo.lock(userId, itemId, quantity);
  }

  unlockInventory(userId: string, itemId: string, quantity: number): void {
    logger.debug(`Unlocking ${quantity} of item ${itemId} for user ${userId}`);
    this.inventoryRepo.unlock(userId, itemId, quantity);
  }

  getAvailableQty(userId: string, itemId: string): number {
    return this.inventoryRepo.getAvailableQty(userId, itemId);
  }
}

export const itemService = new ItemService();
export const inventoryService = new InventoryService();
