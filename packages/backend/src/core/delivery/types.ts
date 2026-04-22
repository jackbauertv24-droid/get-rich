export interface CreateDeliveryRequest {
  tradeId: string;
  address?: string;
}

export interface DeliveryResponse {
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
}

export interface UpdateDeliveryStatusRequest {
  status: 'processing' | 'shipped' | 'delivered' | 'claimed' | 'failed';
  trackingNumber?: string;
}
