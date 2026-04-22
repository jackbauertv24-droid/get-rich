const API_BASE = '/api';

let token = localStorage.getItem('token');

export function setToken(t) {
  token = t;
  if (t) {
    localStorage.setItem('token', t);
  } else {
    localStorage.removeItem('token');
  }
}

export function getToken() {
  return token;
}

export function isAuthenticated() {
  return !!token;
}

async function request(method, path, data) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
  };

  if (data && method !== 'GET') {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(`${API_BASE}${path}`, options);

  if (response.status === 401) {
    setToken(null);
    window.location.hash = '#/login';
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || error.error || 'Request failed');
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const api = {
  auth: {
    register: (data) => request('POST', '/auth/register', data),
    login: (data) => request('POST', '/auth/login', data),
    logout: () => request('POST', '/auth/logout'),
  },

  users: {
    me: () => request('GET', '/users/me'),
    update: (data) => request('PATCH', '/users/me', data),
  },

  points: {
    balance: () => request('GET', '/points/balance'),
    transactions: (params) => request('GET', `/points/transactions${params ? '?' + new URLSearchParams(params) : ''}`),
    credit: (data) => request('POST', '/points/credit', data),
  },

  items: {
    list: (params) => request('GET', `/items${params ? '?' + new URLSearchParams(params) : ''}`),
    get: (id) => request('GET', `/items/${id}`),
    create: (data) => request('POST', '/items', data),
    update: (id, data) => request('PATCH', `/items/${id}`, data),
    delete: (id) => request('DELETE', `/items/${id}`),
  },

  inventory: {
    me: () => request('GET', '/items/inventory/me'),
  },

  orders: {
    book: (itemId) => request('GET', `/orders/book/${itemId}`),
    my: () => request('GET', '/orders/my'),
    place: (data) => request('POST', '/orders', data),
    cancel: (id) => request('DELETE', `/orders/${id}`),
  },

  trades: {
    me: (params) => request('GET', `/trades/me${params ? '?' + new URLSearchParams(params) : ''}`),
    item: (itemId, params) => request('GET', `/trades/item/${itemId}${params ? '?' + new URLSearchParams(params) : ''}`),
    recent: (params) => request('GET', `/trades/recent${params ? '?' + new URLSearchParams(params) : ''}`),
    get: (id) => request('GET', `/trades/${id}`),
  },

  listings: {
    list: (params) => request('GET', `/listings${params ? '?' + new URLSearchParams(params) : ''}`),
    my: () => request('GET', '/listings/my'),
    create: (data) => request('POST', '/listings', data),
    buy: (id, data) => request('POST', `/listings/${id}/buy`, data),
    cancel: (id) => request('DELETE', `/listings/${id}`),
  },

  deliveries: {
    request: (data) => request('POST', '/deliveries', data),
    me: () => request('GET', '/deliveries/me'),
    get: (id) => request('GET', `/deliveries/${id}`),
    claim: (id) => request('POST', `/deliveries/${id}/claim`),
  },

  admin: {
    createItem: (data) => request('POST', '/admin/items', data),
    updateItem: (id, data) => request('PATCH', `/admin/items/${id}`, data),
    deleteItem: (id) => request('DELETE', `/admin/items/${id}`),
    creditPoints: (data) => request('POST', '/admin/points/credit', data),
    updateDelivery: (id, data) => request('PATCH', `/admin/deliveries/${id}`, data),
  },
};
