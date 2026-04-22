let ws = null;
let reconnectAttempts = 0;
const maxReconnectAttempts = 5;
const listeners = new Map();

export function connect(token) {
  if (ws && ws.readyState === WebSocket.OPEN) return;

  const wsUrl = `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws`;
  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log('[WS] Connected');
    reconnectAttempts = 0;
    if (token) {
      ws.send(JSON.stringify({ type: 'auth', token }));
    }
  };

  ws.onmessage = (event) => {
    try {
      const message = JSON.parse(event.data);
      handleMessage(message);
    } catch (err) {
      console.error('[WS] Parse error:', err);
    }
  };

  ws.onclose = () => {
    console.log('[WS] Disconnected');
    if (reconnectAttempts < maxReconnectAttempts) {
      reconnectAttempts++;
      setTimeout(() => {
        const savedToken = localStorage.getItem('token');
        if (savedToken) connect(savedToken);
      }, 1000 * reconnectAttempts);
    }
  };

  ws.onerror = (err) => {
    console.error('[WS] Error:', err);
  };
}

export function disconnect() {
  if (ws) {
    ws.close();
    ws = null;
  }
}

function handleMessage(message) {
  const { type, channel, data, event } = message;

  if (type === 'update' && channel) {
    const cb = listeners.get(channel);
    if (cb) cb(data);
  }

  if (type === 'notification') {
    const handler = listeners.get('notification');
    if (handler) handler(data);
  }
}

export function subscribe(channel, callback) {
  listeners.set(channel, callback);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'subscribe', channel }));
  }
}

export function unsubscribe(channel) {
  listeners.delete(channel);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'unsubscribe', channel }));
  }
}

export function onNotification(callback) {
  listeners.set('notification', callback);
}
