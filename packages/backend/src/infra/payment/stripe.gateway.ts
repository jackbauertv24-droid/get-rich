import { v4 as uuidv4 } from 'uuid';
import { PaymentGateway, PaymentIntent, POINTS_PER_DOLLAR } from './types';
import { createLogger } from '../../utils/logger';

const logger = createLogger('StripeGateway');

export class StripeGateway implements PaymentGateway {
  async createPaymentIntent(userId: string, amount: number, currency: string, pointsToCredit: number): Promise<PaymentIntent> {
    logger.info(`Creating Stripe payment intent for user ${userId}: $${amount} -> ${pointsToCredit} points`);

    return {
      id: `stripe_${uuidv4()}`,
      userId,
      amount,
      currency,
      pointsToCredit,
      status: 'pending',
      provider: 'stripe',
      createdAt: new Date().toISOString(),
    };
  }

  async confirmPayment(paymentId: string): Promise<PaymentIntent> {
    logger.info(`Confirming Stripe payment ${paymentId}`);
    return {
      id: paymentId,
      userId: 'mock',
      amount: 0,
      currency: 'usd',
      pointsToCredit: 0,
      status: 'completed',
      provider: 'stripe',
      createdAt: new Date().toISOString(),
    };
  }

  async getPaymentStatus(paymentId: string): Promise<PaymentIntent> {
    logger.info(`Checking Stripe payment status ${paymentId}`);
    return {
      id: paymentId,
      userId: 'mock',
      amount: 0,
      currency: 'usd',
      pointsToCredit: 0,
      status: 'completed',
      provider: 'stripe',
      createdAt: new Date().toISOString(),
    };
  }
}

export const stripeGateway = new StripeGateway();