import { User, Item, Order, Trade, PointTransaction, Listing, Escrow, Delivery, Inventory } from './types';

export interface IUserRepository {
  create(data: { id: string; email: string; username: string; displayName?: string; passwordHash?: string; oauthProvider?: string; oauthId?: string; role?: string }): User;
  findById(id: string): User | null;
  findByEmail(email: string): User | null;
  findByOAuth(provider: string, oauthId: string): User | null;
  update(id: string, data: Partial<Pick<User, 'displayName' | 'username' | 'pointBalance'>>): User;
  updatePointBalance(id: string, amount: number): User;
}

export interface IItemRepository {
  create(data: { id: string; name: string; description?: string; type: 'physical' | 'digital'; imageUrl?: string; metadata?: Record<string, unknown> }): Item;
  findById(id: string): Item | null;
  findAll(options?: { limit?: number; offset?: number }): Item[];
  update(id: string, data: Partial<Pick<Item, 'name' | 'description' | 'imageUrl' | 'metadata'>>): Item;
  delete(id: string): void;
}

export interface IInventoryRepository {
  get(userId: string, itemId: string): Inventory | null;
  getByUser(userId: string): Inventory[];
  add(userId: string, itemId: string, quantity: number): Inventory;
  subtract(userId: string, itemId: string, quantity: number): Inventory;
  lock(userId: string, itemId: string, quantity: number): Inventory;
  unlock(userId: string, itemId: string, quantity: number): Inventory;
  getAvailableQty(userId: string, itemId: string): number;
}

export interface IPointTransactionRepository {
  create(data: { id: string; userId: string; amount: number; balanceAfter: number; type: string; referenceType?: string; referenceId?: string; description?: string }): PointTransaction;
  getByUser(userId: string, options?: { limit?: number; offset?: number }): PointTransaction[];
}

export interface IOrderRepository {
  create(data: { id: string; userId: string; itemId: string; side: 'bid' | 'ask'; price: number; quantity: number }): Order;
  findById(id: string): Order | null;
  findOpenByItem(itemId: string, side?: 'bid' | 'ask'): Order[];
  findOpenByUser(userId: string): Order[];
  updateFilledQty(id: string, additionalFilled: number): Order;
  updateStatus(id: string, status: 'open' | 'partially_filled' | 'filled' | 'cancelled'): Order;
  cancel(id: string): Order;
}

export interface ITradeRepository {
  create(data: { id: string; itemId: string; buyOrderId: string; sellOrderId: string; buyerId: string; sellerId: string; price: number; quantity: number; source: 'orderbook' | 'listing' }): Trade;
  findById(id: string): Trade | null;
  getByUser(userId: string, options?: { limit?: number; offset?: number }): Trade[];
  getByItem(itemId: string, options?: { limit?: number; offset?: number }): Trade[];
  getRecent(limit?: number): Trade[];
}

export interface IListingRepository {
  create(data: { id: string; sellerId: string; itemId: string; price: number; quantity: number }): Listing;
  findById(id: string): Listing | null;
  findActive(options?: { itemId?: string; limit?: number; offset?: number }): Listing[];
  findBySeller(sellerId: string): Listing[];
  updateRemainingQty(id: string, quantityChange: number): Listing;
  updateStatus(id: string, status: 'active' | 'sold' | 'cancelled'): Listing;
}

export interface IEscrowRepository {
  create(data: { id: string; tradeId: string; buyerId: string; sellerId: string; itemId: string; itemQty: number; pointsAmount: number }): Escrow;
  findById(id: string): Escrow | null;
  findByTrade(tradeId: string): Escrow | null;
  release(id: string): Escrow;
  refund(id: string): Escrow;
}

export interface IDeliveryRepository {
  create(data: { id: string; tradeId: string; userId: string; itemId: string; itemType: 'physical' | 'digital'; quantity: number; address?: string }): Delivery;
  findById(id: string): Delivery | null;
  findByTrade(tradeId: string): Delivery | null;
  findByUser(userId: string): Delivery[];
  updateStatus(id: string, status: Delivery['status'], extra?: { trackingNumber?: string; accessKey?: string }): Delivery;
}

export interface IDatabaseRepositories {
  users: IUserRepository;
  items: IItemRepository;
  inventory: IInventoryRepository;
  pointTransactions: IPointTransactionRepository;
  orders: IOrderRepository;
  trades: ITradeRepository;
  listings: IListingRepository;
  escrow: IEscrowRepository;
  deliveries: IDeliveryRepository;
}
