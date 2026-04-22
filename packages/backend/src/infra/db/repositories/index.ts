import { Database } from 'better-sqlite3';
import { IUserRepository, IItemRepository, IInventoryRepository, IPointTransactionRepository, IOrderRepository, ITradeRepository, IListingRepository, IEscrowRepository, IDeliveryRepository } from '../interfaces';
import { User, Item, Inventory, PointTransaction, Order, Trade, Listing, Escrow, Delivery } from '../types';

function rowToUser(row: Record<string, unknown>): User {
  return {
    id: row.id as string,
    email: row.email as string,
    username: row.username as string,
    passwordHash: row.password_hash as string | null,
    oauthProvider: row.oauth_provider as string | null,
    oauthId: row.oauth_id as string | null,
    displayName: row.display_name as string | null,
    role: row.role as 'user' | 'admin',
    pointBalance: row.point_balance as number,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class SqliteUserRepository implements IUserRepository {
  constructor(private db: Database) {}

  create(data: { id: string; email: string; username: string; displayName?: string; passwordHash?: string; oauthProvider?: string; oauthId?: string; role?: string }): User {
    const stmt = this.db.prepare(
      `INSERT INTO users (id, email, username, password_hash, oauth_provider, oauth_id, display_name, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    stmt.run(data.id, data.email, data.username, data.passwordHash || null, data.oauthProvider || null, data.oauthId || null, data.displayName || null, data.role || 'user');
    return this.findById(data.id)!;
  }

  findById(id: string): User | null {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToUser(row) : null;
  }

  findByEmail(email: string): User | null {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as Record<string, unknown> | undefined;
    return row ? rowToUser(row) : null;
  }

  findByOAuth(provider: string, oauthId: string): User | null {
    const row = this.db.prepare('SELECT * FROM users WHERE oauth_provider = ? AND oauth_id = ?').get(provider, oauthId) as Record<string, unknown> | undefined;
    return row ? rowToUser(row) : null;
  }

  update(id: string, data: Partial<Pick<User, 'displayName' | 'username' | 'pointBalance'>>): User {
    const sets: string[] = [];
    const values: unknown[] = [];
    if (data.displayName !== undefined) { sets.push('display_name = ?'); values.push(data.displayName); }
    if (data.username !== undefined) { sets.push('username = ?'); values.push(data.username); }
    if (sets.length === 0) return this.findById(id)!;
    sets.push("updated_at = datetime('now')");
    values.push(id);
    this.db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id)!;
  }

  updatePointBalance(id: string, amount: number): User {
    this.db.prepare("UPDATE users SET point_balance = point_balance + ?, updated_at = datetime('now') WHERE id = ?").run(amount, id);
    return this.findById(id)!;
  }
}

function rowToItem(row: Record<string, unknown>): Item {
  return {
    id: row.id as string,
    name: row.name as string,
    description: row.description as string | null,
    type: row.type as 'physical' | 'digital',
    imageUrl: row.image_url as string | null,
    metadata: row.metadata ? JSON.parse(row.metadata as string) : null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class SqliteItemRepository implements IItemRepository {
  constructor(private db: Database) {}

  create(data: { id: string; name: string; description?: string; type: 'physical' | 'digital'; imageUrl?: string; metadata?: Record<string, unknown> }): Item {
    const stmt = this.db.prepare(
      `INSERT INTO items (id, name, description, type, image_url, metadata)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    stmt.run(data.id, data.name, data.description || null, data.type, data.imageUrl || null, data.metadata ? JSON.stringify(data.metadata) : null);
    return this.findById(data.id)!;
  }

  findById(id: string): Item | null {
    const row = this.db.prepare('SELECT * FROM items WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToItem(row) : null;
  }

  findAll(options?: { limit?: number; offset?: number }): Item[] {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    const rows = this.db.prepare('SELECT * FROM items ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset) as Record<string, unknown>[];
    return rows.map(rowToItem);
  }

  update(id: string, data: Partial<Pick<Item, 'name' | 'description' | 'imageUrl' | 'metadata'>>): Item {
    const sets: string[] = [];
    const values: unknown[] = [];
    if (data.name !== undefined) { sets.push('name = ?'); values.push(data.name); }
    if (data.description !== undefined) { sets.push('description = ?'); values.push(data.description); }
    if (data.imageUrl !== undefined) { sets.push('image_url = ?'); values.push(data.imageUrl); }
    if (data.metadata !== undefined) { sets.push('metadata = ?'); values.push(JSON.stringify(data.metadata)); }
    if (sets.length === 0) return this.findById(id)!;
    sets.push("updated_at = datetime('now')");
    values.push(id);
    this.db.prepare(`UPDATE items SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id)!;
  }

  delete(id: string): void {
    this.db.prepare('DELETE FROM items WHERE id = ?').run(id);
  }
}

function rowToInventory(row: Record<string, unknown>): Inventory {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    itemId: row.item_id as string,
    quantity: row.quantity as number,
    availableQty: row.available_qty as number,
    lockedQty: row.locked_qty as number,
    acquiredAt: row.acquired_at as string,
  };
}

export class SqliteInventoryRepository implements IInventoryRepository {
  constructor(private db: Database) {}

  get(userId: string, itemId: string): Inventory | null {
    const row = this.db.prepare('SELECT * FROM inventory WHERE user_id = ? AND item_id = ?').get(userId, itemId) as Record<string, unknown> | undefined;
    return row ? rowToInventory(row) : null;
  }

  getByUser(userId: string): Inventory[] {
    const rows = this.db.prepare('SELECT * FROM inventory WHERE user_id = ?').all(userId) as Record<string, unknown>[];
    return rows.map(rowToInventory);
  }

  add(userId: string, itemId: string, quantity: number): Inventory {
    const existing = this.get(userId, itemId);
    if (existing) {
      this.db.prepare('UPDATE inventory SET quantity = quantity + ?, available_qty = available_qty + ? WHERE id = ?').run(quantity, quantity, existing.id);
    } else {
      const id = require('uuid').v4();
      this.db.prepare('INSERT INTO inventory (id, user_id, item_id, quantity, available_qty, locked_qty) VALUES (?, ?, ?, ?, ?, 0)').run(id, userId, itemId, quantity, quantity);
    }
    return this.get(userId, itemId)!;
  }

  subtract(userId: string, itemId: string, quantity: number): Inventory {
    this.db.prepare('UPDATE inventory SET quantity = quantity - ?, available_qty = available_qty - ? WHERE user_id = ? AND item_id = ?').run(quantity, quantity, userId, itemId);
    return this.get(userId, itemId)!;
  }

  lock(userId: string, itemId: string, quantity: number): Inventory {
    this.db.prepare('UPDATE inventory SET available_qty = available_qty - ?, locked_qty = locked_qty + ? WHERE user_id = ? AND item_id = ?').run(quantity, quantity, userId, itemId);
    return this.get(userId, itemId)!;
  }

  unlock(userId: string, itemId: string, quantity: number): Inventory {
    this.db.prepare('UPDATE inventory SET available_qty = available_qty + ?, locked_qty = locked_qty - ? WHERE user_id = ? AND item_id = ?').run(quantity, quantity, userId, itemId);
    return this.get(userId, itemId)!;
  }

  getAvailableQty(userId: string, itemId: string): number {
    const inv = this.get(userId, itemId);
    return inv ? inv.availableQty : 0;
  }
}

function rowToPointTransaction(row: Record<string, unknown>): PointTransaction {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    amount: row.amount as number,
    balanceAfter: row.balance_after as number,
    type: row.type as PointTransaction['type'],
    referenceType: row.reference_type as string | null,
    referenceId: row.reference_id as string | null,
    description: row.description as string | null,
    createdAt: row.created_at as string,
  };
}

export class SqlitePointTransactionRepository implements IPointTransactionRepository {
  constructor(private db: Database) {}

  create(data: { id: string; userId: string; amount: number; balanceAfter: number; type: string; referenceType?: string; referenceId?: string; description?: string }): PointTransaction {
    this.db.prepare(
      `INSERT INTO point_transactions (id, user_id, amount, balance_after, type, reference_type, reference_id, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(data.id, data.userId, data.amount, data.balanceAfter, data.type, data.referenceType || null, data.referenceId || null, data.description || null);
    const row = this.db.prepare('SELECT * FROM point_transactions WHERE id = ?').get(data.id) as Record<string, unknown>;
    return rowToPointTransaction(row);
  }

  getByUser(userId: string, options?: { limit?: number; offset?: number }): PointTransaction[] {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    const rows = this.db.prepare('SELECT * FROM point_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(userId, limit, offset) as Record<string, unknown>[];
    return rows.map(rowToPointTransaction);
  }
}

function rowToOrder(row: Record<string, unknown>): Order {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    itemId: row.item_id as string,
    side: row.side as 'bid' | 'ask',
    price: row.price as number,
    quantity: row.quantity as number,
    filledQty: row.filled_qty as number,
    status: row.status as Order['status'],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class SqliteOrderRepository implements IOrderRepository {
  constructor(private db: Database) {}

  create(data: { id: string; userId: string; itemId: string; side: 'bid' | 'ask'; price: number; quantity: number }): Order {
    this.db.prepare(
      `INSERT INTO orders (id, user_id, item_id, side, price, quantity, filled_qty, status)
       VALUES (?, ?, ?, ?, ?, ?, 0, 'open')`
    ).run(data.id, data.userId, data.itemId, data.side, data.price, data.quantity);
    return this.findById(data.id)!;
  }

  findById(id: string): Order | null {
    const row = this.db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToOrder(row) : null;
  }

  findOpenByItem(itemId: string, side?: 'bid' | 'ask'): Order[] {
    let sql = "SELECT * FROM orders WHERE item_id = ? AND status IN ('open', 'partially_filled')";
    const params: unknown[] = [itemId];
    if (side) {
      sql += ' AND side = ?';
      params.push(side);
    }
    if (side === 'bid') {
      sql += ' ORDER BY price DESC, created_at ASC';
    } else if (side === 'ask') {
      sql += ' ORDER BY price ASC, created_at ASC';
    } else {
      sql += ' ORDER BY created_at ASC';
    }
    const rows = this.db.prepare(sql).all(...params) as Record<string, unknown>[];
    return rows.map(rowToOrder);
  }

  findOpenByUser(userId: string): Order[] {
    const rows = this.db.prepare("SELECT * FROM orders WHERE user_id = ? AND status IN ('open', 'partially_filled') ORDER BY created_at DESC").all(userId) as Record<string, unknown>[];
    return rows.map(rowToOrder);
  }

  updateFilledQty(id: string, additionalFilled: number): Order {
    this.db.prepare("UPDATE orders SET filled_qty = filled_qty + ?, status = CASE WHEN filled_qty + ? >= quantity THEN 'filled' WHEN filled_qty + ? > 0 THEN 'partially_filled' ELSE status END, updated_at = datetime('now') WHERE id = ?").run(additionalFilled, additionalFilled, additionalFilled, id);
    return this.findById(id)!;
  }

  updateStatus(id: string, status: 'open' | 'partially_filled' | 'filled' | 'cancelled'): Order {
    this.db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    return this.findById(id)!;
  }

  cancel(id: string): Order {
    return this.updateStatus(id, 'cancelled');
  }
}

function rowToTrade(row: Record<string, unknown>): Trade {
  return {
    id: row.id as string,
    itemId: row.item_id as string,
    buyOrderId: row.buy_order_id as string,
    sellOrderId: row.sell_order_id as string,
    buyerId: row.buyer_id as string,
    sellerId: row.seller_id as string,
    price: row.price as number,
    quantity: row.quantity as number,
    source: row.source as 'orderbook' | 'listing',
    createdAt: row.created_at as string,
  };
}

export class SqliteTradeRepository implements ITradeRepository {
  constructor(private db: Database) {}

  create(data: { id: string; itemId: string; buyOrderId: string; sellOrderId: string; buyerId: string; sellerId: string; price: number; quantity: number; source: 'orderbook' | 'listing' }): Trade {
    this.db.prepare(
      `INSERT INTO trades (id, item_id, buy_order_id, sell_order_id, buyer_id, seller_id, price, quantity, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(data.id, data.itemId, data.buyOrderId, data.sellOrderId, data.buyerId, data.sellerId, data.price, data.quantity, data.source);
    return this.findById(data.id)!;
  }

  findById(id: string): Trade | null {
    const row = this.db.prepare('SELECT * FROM trades WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToTrade(row) : null;
  }

  getByUser(userId: string, options?: { limit?: number; offset?: number }): Trade[] {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    const rows = this.db.prepare('SELECT * FROM trades WHERE buyer_id = ? OR seller_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(userId, userId, limit, offset) as Record<string, unknown>[];
    return rows.map(rowToTrade);
  }

  getByItem(itemId: string, options?: { limit?: number; offset?: number }): Trade[] {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    const rows = this.db.prepare('SELECT * FROM trades WHERE item_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(itemId, limit, offset) as Record<string, unknown>[];
    return rows.map(rowToTrade);
  }

  getRecent(limit = 50): Trade[] {
    const rows = this.db.prepare('SELECT * FROM trades ORDER BY created_at DESC LIMIT ?').all(limit) as Record<string, unknown>[];
    return rows.map(rowToTrade);
  }
}

function rowToListing(row: Record<string, unknown>): Listing {
  return {
    id: row.id as string,
    sellerId: row.seller_id as string,
    itemId: row.item_id as string,
    price: row.price as number,
    quantity: row.quantity as number,
    remainingQty: row.remaining_qty as number,
    status: row.status as Listing['status'],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class SqliteListingRepository implements IListingRepository {
  constructor(private db: Database) {}

  create(data: { id: string; sellerId: string; itemId: string; price: number; quantity: number }): Listing {
    this.db.prepare(
      `INSERT INTO listings (id, seller_id, item_id, price, quantity, remaining_qty, status)
       VALUES (?, ?, ?, ?, ?, ?, 'active')`
    ).run(data.id, data.sellerId, data.itemId, data.price, data.quantity, data.quantity);
    return this.findById(data.id)!;
  }

  findById(id: string): Listing | null {
    const row = this.db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToListing(row) : null;
  }

  findActive(options?: { itemId?: string; limit?: number; offset?: number }): Listing[] {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    let sql = "SELECT * FROM listings WHERE status = 'active'";
    const params: unknown[] = [];
    if (options?.itemId) {
      sql += ' AND item_id = ?';
      params.push(options.itemId);
    }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const rows = this.db.prepare(sql).all(...params) as Record<string, unknown>[];
    return rows.map(rowToListing);
  }

  findBySeller(sellerId: string): Listing[] {
    const rows = this.db.prepare('SELECT * FROM listings WHERE seller_id = ? ORDER BY created_at DESC').all(sellerId) as Record<string, unknown>[];
    return rows.map(rowToListing);
  }

  updateRemainingQty(id: string, quantityChange: number): Listing {
    this.db.prepare("UPDATE listings SET remaining_qty = remaining_qty + ?, updated_at = datetime('now') WHERE id = ?").run(quantityChange, id);
    const listing = this.findById(id)!;
    if (listing.remainingQty <= 0) {
      this.updateStatus(id, 'sold');
      return this.findById(id)!;
    }
    return listing;
  }

  updateStatus(id: string, status: 'active' | 'sold' | 'cancelled'): Listing {
    this.db.prepare("UPDATE listings SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    return this.findById(id)!;
  }
}

function rowToEscrow(row: Record<string, unknown>): Escrow {
  return {
    id: row.id as string,
    tradeId: row.trade_id as string,
    buyerId: row.buyer_id as string,
    sellerId: row.seller_id as string,
    itemId: row.item_id as string,
    itemQty: row.item_qty as number,
    pointsAmount: row.points_amount as number,
    status: row.status as Escrow['status'],
    createdAt: row.created_at as string,
    releasedAt: row.released_at as string | null,
  };
}

export class SqliteEscrowRepository implements IEscrowRepository {
  constructor(private db: Database) {}

  create(data: { id: string; tradeId: string; buyerId: string; sellerId: string; itemId: string; itemQty: number; pointsAmount: number }): Escrow {
    this.db.prepare(
      `INSERT INTO escrow (id, trade_id, buyer_id, seller_id, item_id, item_qty, points_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'held')`
    ).run(data.id, data.tradeId, data.buyerId, data.sellerId, data.itemId, data.itemQty, data.pointsAmount);
    return this.findById(data.id)!;
  }

  findById(id: string): Escrow | null {
    const row = this.db.prepare('SELECT * FROM escrow WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToEscrow(row) : null;
  }

  findByTrade(tradeId: string): Escrow | null {
    const row = this.db.prepare('SELECT * FROM escrow WHERE trade_id = ?').get(tradeId) as Record<string, unknown> | undefined;
    return row ? rowToEscrow(row) : null;
  }

  release(id: string): Escrow {
    this.db.prepare("UPDATE escrow SET status = 'released', released_at = datetime('now') WHERE id = ?").run(id);
    return this.findById(id)!;
  }

  refund(id: string): Escrow {
    this.db.prepare("UPDATE escrow SET status = 'refunded', released_at = datetime('now') WHERE id = ?").run(id);
    return this.findById(id)!;
  }
}

function rowToDelivery(row: Record<string, unknown>): Delivery {
  return {
    id: row.id as string,
    tradeId: row.trade_id as string,
    userId: row.user_id as string,
    itemId: row.item_id as string,
    itemType: row.item_type as 'physical' | 'digital',
    quantity: row.quantity as number,
    status: row.status as Delivery['status'],
    address: row.address as string | null,
    trackingNumber: row.tracking_number as string | null,
    accessKey: row.access_key as string | null,
    shippedAt: row.shipped_at as string | null,
    deliveredAt: row.delivered_at as string | null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class SqliteDeliveryRepository implements IDeliveryRepository {
  constructor(private db: Database) {}

  create(data: { id: string; tradeId: string; userId: string; itemId: string; itemType: 'physical' | 'digital'; quantity: number; address?: string }): Delivery {
    const accessKey = data.itemType === 'digital' ? require('uuid').v4() : null;
    this.db.prepare(
      `INSERT INTO deliveries (id, trade_id, user_id, item_id, item_type, quantity, status, address, access_key)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
    ).run(data.id, data.tradeId, data.userId, data.itemId, data.itemType, data.quantity, data.address || null, accessKey);
    return this.findById(data.id)!;
  }

  findById(id: string): Delivery | null {
    const row = this.db.prepare('SELECT * FROM deliveries WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToDelivery(row) : null;
  }

  findByTrade(tradeId: string): Delivery | null {
    const row = this.db.prepare('SELECT * FROM deliveries WHERE trade_id = ?').get(tradeId) as Record<string, unknown> | undefined;
    return row ? rowToDelivery(row) : null;
  }

  findByUser(userId: string): Delivery[] {
    const rows = this.db.prepare('SELECT * FROM deliveries WHERE user_id = ? ORDER BY created_at DESC').all(userId) as Record<string, unknown>[];
    return rows.map(rowToDelivery);
  }

  updateStatus(id: string, status: Delivery['status'], extra?: { trackingNumber?: string; accessKey?: string }): Delivery {
    const sets: string[] = ['status = ?', "updated_at = datetime('now')"];
    const values: unknown[] = [status];
    if (extra?.trackingNumber) { sets.push('tracking_number = ?', "shipped_at = datetime('now')"); values.push(extra.trackingNumber); }
    if (status === 'delivered' || status === 'claimed') { sets.push("delivered_at = datetime('now')"); }
    values.push(id);
    this.db.prepare(`UPDATE deliveries SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id)!;
  }
}
