export interface PaymentIntent {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  pointsToCredit: number;
  status: 'pending' | 'completed' | 'failed';
  provider: 'stripe' | 'paypal';
  createdAt: string;
}

export interface PaymentGateway {
  createPaymentIntent(userId: string, amount: number, currency: string, pointsToCredit: number): Promise<PaymentIntent>;
  confirmPayment(paymentId: string): Promise<PaymentIntent>;
  getPaymentStatus(paymentId: string): Promise<PaymentIntent>;
}

export const POINTS_PER_DOLLAR = 100;
