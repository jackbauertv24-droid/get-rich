import { createApp } from './app';
import { initDb, closeDb } from './infra/db/connection';
import { initWebSocket } from './ws/websocket';
import { config } from './config';
import { createLogger } from './utils/logger';
import { createServer } from 'http';

const logger = createLogger('Server');

function main() {
  const db = initDb();

  if (config.nodeEnv !== 'test') {
    const adminEmails = config.adminEmails;
    if (adminEmails.length > 0) {
      const { SqliteUserRepository } = require('./infra/db/repositories');
      const userRepo = new SqliteUserRepository(db);
      for (const email of adminEmails) {
        const existing = userRepo.findByEmail(email);
        if (!existing) {
          logger.info(`Creating admin user for ${email}`);
          const bcrypt = require('bcryptjs');
          const uuid = require('uuid').v4();
          userRepo.create({
            id: uuid,
            email,
            username: email.split('@')[0],
            displayName: 'Admin',
            passwordHash: null,
            oauthProvider: undefined,
            oauthId: undefined,
            role: 'admin',
          });
        }
      }
    }
  }

  const app = createApp();
  const server = createServer(app);

  initWebSocket(server);

  server.listen(config.port, () => {
    logger.info(`get-rich server running on port ${config.port}`);
    logger.info(`Environment: ${config.nodeEnv}`);
    logger.info(`Database: ${config.db.path}`);
  });

  process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down...');
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    logger.info('SIGINT received, shutting down...');
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  });
}

main();
