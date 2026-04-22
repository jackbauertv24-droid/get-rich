export interface User {
  id: string;
  email: string;
  username: string;
  passwordHash: string | null;
  oauthProvider: string | null;
  oauthId: string | null;
  displayName: string | null;
  role: 'user' | 'admin';
  pointBalance: number;
  createdAt: string;
  updatedAt: string;
}

export interface Item {
  id: string;
  name: string;
  description: string | null;
  type: 'physical' | 'digital';
  imageUrl: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface Inventory {
  id: string;
  userId: string;
  itemId: string;
  quantity: number;
  availableQty: number;
  lockedQty: number;
  acquiredAt: string;
}

export interface PointTransaction {
  id: string;
  userId: string;
  amount: number;
  balanceAfter: number;
  type: 'credit' | 'debit' | 'trade_credit' | 'trade_debit' | 'purchase' | 'sale' | 'refund';
  referenceType: string | null;
  referenceId: string | null;
  description: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  userId: string;
  itemId: string;
  side: 'bid' | 'ask';
  price: number;
  quantity: number;
  filledQty: number;
  status: 'open' | 'partially_filled' | 'filled' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface Trade {
  id: string;
  itemId: string;
  buyOrderId: string;
  sellOrderId: string;
  buyerId: string;
  sellerId: string;
  price: number;
  quantity: number;
  source: 'orderbook' | 'listing';
  createdAt: string;
}

export interface Listing {
  id: string;
  sellerId: string;
  itemId: string;
  price: number;
  quantity: number;
  remainingQty: number;
  status: 'active' | 'sold' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface Escrow {
  id: string;
  tradeId: string;
  buyerId: string;
  sellerId: string;
  itemId: string;
  itemQty: number;
  pointsAmount: number;
  status: 'held' | 'released' | 'refunded';
  createdAt: string;
  releasedAt: string | null;
}

export interface Delivery {
  id: string;
  tradeId: string;
  userId: string;
  itemId: string;
  itemType: 'physical' | 'digital';
  quantity: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'claimed' | 'failed';
  address: string | null;
  trackingNumber: string | null;
  accessKey: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}
