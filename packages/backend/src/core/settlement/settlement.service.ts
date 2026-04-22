import { getDb } from '../../infra/db/connection';
import { SqliteEscrowRepository } from '../../infra/db/repositories';
import { NotFoundError, ValidationError, ForbiddenError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { EscrowResponse } from './types';
import { Escrow } from '../../infra/db/types';
import { pointTransactionService } from '../points/points.service';

const logger = createLogger('SettlementService');

function toEscrowResponse(escrow: Escrow): EscrowResponse {
  return {
    id: escrow.id,
    tradeId: escrow.tradeId,
    buyerId: escrow.buyerId,
    sellerId: escrow.sellerId,
    itemId: escrow.itemId,
    itemQty: escrow.itemQty,
    pointsAmount: escrow.pointsAmount,
    status: escrow.status,
    createdAt: escrow.createdAt,
    releasedAt: escrow.releasedAt,
  };
}

export class SettlementService {
  private escrowRepo = new SqliteEscrowRepository(getDb());

  getEscrowByTrade(tradeId: string): EscrowResponse | null {
    const escrow = this.escrowRepo.findByTrade(tradeId);
    return escrow ? toEscrowResponse(escrow) : null;
  }

  releaseEscrow(escrowId: string): EscrowResponse {
    const escrow = this.escrowRepo.findById(escrowId);
    if (!escrow) throw new NotFoundError('Escrow', escrowId);
    if (escrow.status !== 'held') throw new ValidationError('Escrow is not in held status');

    this.escrowRepo.release(escrowId);
    logger.info(`Released escrow ${escrowId} for trade ${escrow.tradeId}`);

    return toEscrowResponse(this.escrowRepo.findById(escrowId)!);
  }

  refundEscrow(escrowId: string): EscrowResponse {
    const escrow = this.escrowRepo.findById(escrowId);
    if (!escrow) throw new NotFoundError('Escrow', escrowId);
    if (escrow.status !== 'held') throw new ValidationError('Escrow is not in held status');

    pointTransactionService.creditPoints(
      escrow.buyerId,
      escrow.pointsAmount,
      'refund',
      'escrow_refund',
      escrowId,
      `Refund for trade ${escrow.tradeId}`
    );

    this.escrowRepo.refund(escrowId);
    logger.info(`Refunded escrow ${escrowId} for trade ${escrow.tradeId}`);

    return toEscrowResponse(this.escrowRepo.findById(escrowId)!);
  }
}

export const settlementService = new SettlementService();