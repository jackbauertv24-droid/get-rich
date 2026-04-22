export interface CreateListingData {
  itemId: string;
  price: number;
  quantity: number;
}

export interface ListingResponse {
  id: string;
  sellerId: string;
  itemId: string;
  itemName: string;
  price: number;
  quantity: number;
  remainingQty: number;
  status: 'active' | 'sold' | 'cancelled';
  createdAt: string;
}

export interface BuyFromListingData {
  quantity: number;
}
