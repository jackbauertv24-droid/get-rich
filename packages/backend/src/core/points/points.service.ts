import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../../infra/db/connection';
import { SqliteUserRepository, SqlitePointTransactionRepository } from '../../infra/db/repositories';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { PointBalanceInfo, TransactionRecord, TransactionType, AdminCreditRequest } from './types';
import { PointTransaction } from '../../infra/db/types';

const logger = createLogger('PointsService');

export class PointsService {
  private userRepo = new SqliteUserRepository(getDb());
  private txRepo = new SqlitePointTransactionRepository(getDb());

  getBalance(userId: string): PointBalanceInfo {
    const user = this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User', userId);
    }
    return {
      balance: user.pointBalance,
      lastUpdated: user.updatedAt,
    };
  }

  getTransactionHistory(userId: string, options?: { limit?: number; offset?: number }): TransactionRecord[] {
    const txs = this.txRepo.getByUser(userId, options);
    return txs.map(this.toTransactionRecord);
  }

  private toTransactionRecord(tx: PointTransaction): TransactionRecord {
    return {
      id: tx.id,
      amount: tx.amount,
      balanceAfter: tx.balanceAfter,
      type: tx.type,
      referenceType: tx.referenceType,
      referenceId: tx.referenceId,
      description: tx.description,
      createdAt: tx.createdAt,
    };
  }
}

export class PointTransactionService {
  private userRepo = new SqliteUserRepository(getDb());
  private txRepo = new SqlitePointTransactionRepository(getDb());

  creditPoints(
    userId: string,
    amount: number,
    type: TransactionType,
    referenceType?: string,
    referenceId?: string,
    description?: string
  ): TransactionRecord {
    if (amount <= 0) {
      throw new ValidationError('Amount must be positive');
    }

    const user = this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User', userId);
    }

    const updatedUser = this.userRepo.updatePointBalance(userId, amount);
    const balanceAfter = updatedUser.pointBalance;

    const tx = this.txRepo.create({
      id: uuidv4(),
      userId,
      amount,
      balanceAfter,
      type,
      referenceType,
      referenceId,
      description,
    });

    logger.info(`Credited ${amount} points to user ${userId}, balance now ${balanceAfter}`);
    return {
      id: tx.id,
      amount: tx.amount,
      balanceAfter: tx.balanceAfter,
      type: tx.type,
      referenceType: tx.referenceType,
      referenceId: tx.referenceId,
      description: tx.description,
      createdAt: tx.createdAt,
    };
  }

  debitPoints(
    userId: string,
    amount: number,
    type: TransactionType,
    referenceType?: string,
    referenceId?: string,
    description?: string
  ): TransactionRecord {
    if (amount <= 0) {
      throw new ValidationError('Amount must be positive');
    }

    const user = this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User', userId);
    }

    if (user.pointBalance < amount) {
      throw new ValidationError(`Insufficient points: have ${user.pointBalance}, need ${amount}`);
    }

    const updatedUser = this.userRepo.updatePointBalance(userId, -amount);
    const balanceAfter = updatedUser.pointBalance;

    const tx = this.txRepo.create({
      id: uuidv4(),
      userId,
      amount: -amount,
      balanceAfter,
      type,
      referenceType,
      referenceId,
      description,
    });

    logger.info(`Debited ${amount} points from user ${userId}, balance now ${balanceAfter}`);
    return {
      id: tx.id,
      amount: tx.amount,
      balanceAfter: tx.balanceAfter,
      type: tx.type,
      referenceType: tx.referenceType,
      referenceId: tx.referenceId,
      description: tx.description,
      createdAt: tx.createdAt,
    };
  }

  adminCredit(request: AdminCreditRequest): TransactionRecord {
    const user = this.userRepo.findById(request.userId);
    if (!user) {
      throw new NotFoundError('User', request.userId);
    }
    if (request.amount <= 0) {
      throw new ValidationError('Amount must be positive');
    }
    return this.creditPoints(
      request.userId,
      request.amount,
      'credit',
      'admin_credit',
      undefined,
      request.description || 'Admin credit'
    );
  }
}

export const pointsService = new PointsService();
export const pointTransactionService = new PointTransactionService();
