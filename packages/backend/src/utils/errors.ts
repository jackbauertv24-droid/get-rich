export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    super(404, 'NOT_FOUND', `${resource}${id ? ` with id ${id}` : ''} not found`);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(401, 'UNAUTHORIZED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(403, 'FORBIDDEN', message);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, 'VALIDATION_ERROR', message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, 'CONFLICT', message);
  }
}

export class InsufficientFundsError extends AppError {
  constructor(needed: number, available: number) {
    super(400, 'INSUFFICIENT_FUNDS', `Insufficient points: need ${needed}, have ${available}`);
  }
}

export class InsufficientInventoryError extends AppError {
  constructor(itemId: string, needed: number, available: number) {
    super(400, 'INSUFFICIENT_INVENTORY', `Insufficient inventory for item ${itemId}: need ${needed}, have ${available}`);
  }
}
