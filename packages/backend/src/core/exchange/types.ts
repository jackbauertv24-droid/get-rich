export type OrderSide = 'bid' | 'ask';
export type OrderStatus = 'open' | 'partially_filled' | 'filled' | 'cancelled';

export interface CreateOrderData {
  itemId: string;
  side: OrderSide;
  price: number;
  quantity: number;
}

export interface OrderResponse {
  id: string;
  userId: string;
  itemId: string;
  side: OrderSide;
  price: number;
  quantity: number;
  filledQty: number;
  remainingQty: number;
  status: OrderStatus;
  createdAt: string;
}

export interface OrderBookLevel {
  price: number;
  quantity: number;
  orders: number;
}

export interface OrderBookSnapshot {
  itemId: string;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  lastPrice: number | null;
  bestBid: number | null;
  bestAsk: number | null;
}

export interface TradeMatch {
  bidOrder: OrderResponse;
  askOrder: OrderResponse;
  price: number;
  quantity: number;
}