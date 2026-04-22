import { v4 as uuidv4 } from 'uuid';
import { Database } from 'better-sqlite3';
import { getDb } from '../../infra/db/connection';
import { SqliteListingRepository, SqliteItemRepository, SqliteTradeRepository, SqliteEscrowRepository } from '../../infra/db/repositories';
import { NotFoundError, ValidationError, ForbiddenError, InsufficientFundsError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { CreateListingData, ListingResponse, BuyFromListingData } from './types';
import { Listing } from '../../infra/db/types';
import { inventoryService } from '../items/item.service';
import { itemService } from '../items/item.service';
import { pointTransactionService } from '../points/points.service';
import { pointsService } from '../points/points.service';

const logger = createLogger('ListingService');

function toListingResponse(listing: Listing, itemName?: string): ListingResponse {
  return {
    id: listing.id,
    sellerId: listing.sellerId,
    itemId: listing.itemId,
    itemName: itemName || 'Unknown',
    price: listing.price,
    quantity: listing.quantity,
    remainingQty: listing.remainingQty,
    status: listing.status,
    createdAt: listing.createdAt,
  };
}

export class ListingService {
  private db: Database = getDb();
  private listingRepo = new SqliteListingRepository(this.db);
  private itemRepo = new SqliteItemRepository(this.db);
  private tradeRepo = new SqliteTradeRepository(this.db);
  private escrowRepo = new SqliteEscrowRepository(this.db);

  createListing(sellerId: string, data: CreateListingData): ListingResponse {
    const { itemId, price, quantity } = data;

    if (price <= 0) throw new ValidationError('Price must be positive');
    if (quantity <= 0) throw new ValidationError('Quantity must be positive');

    const item = itemService.getById(itemId);
    const available = inventoryService.getAvailableQty(sellerId, itemId);
    if (available < quantity) {
      throw new ValidationError(`Insufficient inventory: have ${available}, need ${quantity}`);
    }

    inventoryService.lockInventory(sellerId, itemId, quantity);

    const listing = this.listingRepo.create({
      id: uuidv4(),
      sellerId,
      itemId,
      price,
      quantity,
    });

    logger.info(`Created listing ${listing.id} for ${quantity}x ${itemId} at ${price} points each`);

    return toListingResponse(listing, item.name);
  }

  buyFromListing(buyerId: string, listingId: string, data: BuyFromListingData): ListingResponse {
    const { quantity } = data;
    const listing = this.listingRepo.findById(listingId);

    if (!listing) throw new NotFoundError('Listing', listingId);
    if (listing.status !== 'active') throw new ValidationError('Listing is no longer active');
    if (listing.remainingQty < quantity) throw new ValidationError(`Only ${listing.remainingQty} available`);
    if (listing.sellerId === buyerId) throw new ValidationError('Cannot buy your own listing');

    const totalCost = listing.price * quantity;
    const balance = pointsService.getBalance(buyerId).balance;
    if (balance < totalCost) {
      throw new InsufficientFundsError(totalCost, balance);
    }

    const item = itemService.getById(listing.itemId);

    this.db.prepare('BEGIN').run();

    try {
      pointTransactionService.debitPoints(
        buyerId,
        totalCost,
        'purchase',
        'listing',
        listingId,
        `Purchased ${quantity}x ${item.name} from listing`
      );

      pointTransactionService.creditPoints(
        listing.sellerId,
        totalCost,
        'sale',
        'listing',
        listingId,
        `Sold ${quantity}x ${item.name} via listing`
      );

      inventoryService.unlockInventory(listing.sellerId, listing.itemId, quantity);
      inventoryService.removeItemFromInventory(listing.sellerId, listing.itemId, quantity);
      inventoryService.addItemToInventory(buyerId, listing.itemId, quantity);

      this.listingRepo.updateRemainingQty(listingId, -quantity);

      const trade = this.tradeRepo.create({
        id: uuidv4(),
        itemId: listing.itemId,
        buyOrderId: 'listing-' + uuidv4(),
        sellOrderId: 'listing-' + uuidv4(),
        buyerId,
        sellerId: listing.sellerId,
        price: listing.price,
        quantity,
        source: 'listing',
      });

      this.escrowRepo.create({
        id: uuidv4(),
        tradeId: trade.id,
        buyerId,
        sellerId: listing.sellerId,
        itemId: listing.itemId,
        itemQty: quantity,
        pointsAmount: totalCost,
      });

      logger.info(`Buyer ${buyerId} purchased ${quantity}x ${listing.itemId} from listing ${listingId}`);

      this.db.prepare('COMMIT').run();
    } catch (err) {
      this.db.prepare('ROLLBACK').run();
      logger.error(`Listing purchase failed, rolled back`, err);
      throw err;
    }

    const updatedListing = this.listingRepo.findById(listingId)!;
    return toListingResponse(updatedListing, item.name);
  }

  getActiveListings(options?: { itemId?: string; limit?: number; offset?: number }): ListingResponse[] {
    const listings = this.listingRepo.findActive(options);
    return listings.map(l => {
      const item = this.itemRepo.findById(l.itemId);
      return toListingResponse(l, item?.name);
    });
  }

  getSellerListings(sellerId: string): ListingResponse[] {
    const listings = this.listingRepo.findBySeller(sellerId);
    return listings.map(l => {
      const item = this.itemRepo.findById(l.itemId);
      return toListingResponse(l, item?.name);
    });
  }

  cancelListing(sellerId: string, listingId: string): ListingResponse {
    const listing = this.listingRepo.findById(listingId);
    if (!listing) throw new NotFoundError('Listing', listingId);
    if (listing.sellerId !== sellerId) throw new ForbiddenError('Not your listing');
    if (listing.status !== 'active') throw new ValidationError('Listing is not active');

    inventoryService.unlockInventory(sellerId, listing.itemId, listing.remainingQty);

    this.listingRepo.updateStatus(listingId, 'cancelled');
    logger.info(`Cancelled listing ${listingId}`);

    const item = this.itemRepo.findById(listing.itemId);
    return toListingResponse(this.listingRepo.findById(listingId)!, item?.name);
  }
}

export const listingService = new ListingService();