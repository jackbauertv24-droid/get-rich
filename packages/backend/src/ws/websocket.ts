import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { createLogger } from '../utils/logger';

const logger = createLogger('WebSocket');

interface ClientConnection {
  ws: WebSocket;
  userId?: string;
  subscriptions: Set<string>;
}

const clients = new Map<WebSocket, ClientConnection>();

export function initWebSocket(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    const client: ClientConnection = { ws, subscriptions: new Set() };
    clients.set(ws, client);

    logger.info('WebSocket client connected');

    ws.on('message', (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        handleClientMessage(client, message);
      } catch (err) {
        logger.warn('Invalid WebSocket message', err);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      logger.info('WebSocket client disconnected');
    });

    ws.send(JSON.stringify({ type: 'connected', message: 'Welcome to get-rich WebSocket' }));
  });

  return wss;
}

function handleClientMessage(client: ClientConnection, message: { type: string; channel?: string; token?: string }): void {
  switch (message.type) {
    case 'auth':
      if (message.token) {
        try {
          const { jwtService } = require('../core/auth/jwt.service');
          const payload = jwtService.verifyToken(message.token);
          client.userId = payload.id;
          client.ws.send(JSON.stringify({ type: 'auth_ok' }));
          logger.info(`WebSocket client authenticated as ${payload.id}`);
        } catch {
          client.ws.send(JSON.stringify({ type: 'auth_error', message: 'Invalid token' }));
        }
      }
      break;

    case 'subscribe':
      if (message.channel) {
        client.subscriptions.add(message.channel);
        client.ws.send(JSON.stringify({ type: 'subscribed', channel: message.channel }));
        logger.debug(`Client subscribed to ${message.channel}`);
      }
      break;

    case 'unsubscribe':
      if (message.channel) {
        client.subscriptions.delete(message.channel);
        client.ws.send(JSON.stringify({ type: 'unsubscribed', channel: message.channel }));
      }
      break;
  }
}

export function broadcast(channel: string, data: unknown): void {
  const message = JSON.stringify({ type: 'update', channel, data });

  for (const [, client] of clients) {
    if (client.subscriptions.has(channel) && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
    }
  }
}

export function sendToUser(userId: string, data: unknown): void {
  const message = JSON.stringify({ type: 'notification', data });

  for (const [, client] of clients) {
    if (client.userId === userId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
    }
  }
}
