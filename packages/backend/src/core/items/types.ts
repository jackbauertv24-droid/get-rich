export type ItemType = 'physical' | 'digital';

export interface CreateItemData {
  name: string;
  description?: string;
  type: ItemType;
  imageUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateItemData {
  name?: string;
  description?: string;
  imageUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface ItemResponse {
  id: string;
  name: string;
  description: string | null;
  type: ItemType;
  imageUrl: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface InventoryResponse {
  itemId: string;
  itemName: string;
  quantity: number;
  availableQty: number;
  lockedQty: number;
}
