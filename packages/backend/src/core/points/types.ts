export type TransactionType = 'credit' | 'debit' | 'trade_credit' | 'trade_debit' | 'purchase' | 'sale' | 'refund';

export interface PointBalanceInfo {
  balance: number;
  lastUpdated: string;
}

export interface TransactionRecord {
  id: string;
  amount: number;
  balanceAfter: number;
  type: TransactionType;
  referenceType: string | null;
  referenceId: string | null;
  description: string | null;
  createdAt: string;
}

export interface AdminCreditRequest {
  userId: string;
  amount: number;
  description?: string;
}
