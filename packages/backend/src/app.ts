import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import { config } from './config';
import { createLogger } from './utils/logger';
import { AppError } from './utils/errors';
import { authRouter } from './api/routes/auth.routes';
import { usersRouter } from './api/routes/users.routes';
import { itemsRouter } from './api/routes/items.routes';
import { pointsRouter } from './api/routes/points.routes';
import { ordersRouter } from './api/routes/orders.routes';
import { listingsRouter } from './api/routes/listings.routes';
import { tradesRouter } from './api/routes/trades.routes';
import { adminRouter } from './api/routes/admin.routes';
import { deliveriesRouter } from './api/routes/deliveries.routes';
import { setupGoogleStrategy } from './core/auth/google.strategy';

const logger = createLogger('App');

export function createApp(): express.Application {
  const app = express();

  app.use(cors({
    origin: process.env.WEB_URL || 'http://localhost:5173',
    credentials: true,
  }));
  app.use(express.json());
  app.use(cookieParser());

  setupGoogleStrategy();
  app.use(passport.initialize());

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/items', itemsRouter);
  app.use('/api/points', pointsRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/listings', listingsRouter);
  app.use('/api/trades', tradesRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/deliveries', deliveriesRouter);

  app.get('/api/health', (_req, _res) => {
    _res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.code,
        message: err.message,
      });
    } else {
      logger.error('Unhandled error', err);
      res.status(500).json({
        error: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      });
    }
  });

  logger.info('Express app created');
  return app;
}
