export interface EscrowResponse {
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
