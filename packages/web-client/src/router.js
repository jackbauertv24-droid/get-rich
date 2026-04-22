function parseHash() {
  const hash = window.location.hash.slice(1) || '/';
  const [path, queryString] = hash.split('?');
  const params = queryString ? Object.fromEntries(new URLSearchParams(queryString)) : {};
  return { path, params };
}

const routes = {
  '/': 'dashboard',
  '/login': 'login',
  '/catalog': 'catalog',
  '/items/:id': 'itemDetail',
  '/orderbook/:id': 'orderbook',
  '/listings': 'listings',
  '/trades': 'trades',
  '/inventory': 'inventory',
  '/admin': 'admin',
  '/auth/callback': 'authCallback',
};

const handlers = {};

export function registerHandler(name, handler) {
  handlers[name] = handler;
}

export async function navigate(path) {
  window.location.hash = path;
}

export function getCurrentRoute() {
  return parseHash();
}

function matchRoute(path) {
  for (const [pattern, name] of Object.entries(routes)) {
    const patternParts = pattern.split('/');
    const pathParts = path.split('/');

    if (patternParts.length !== pathParts.length) continue;

    const params = {};
    let match = true;

    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        params[patternParts[i].slice(1)] = pathParts[i];
      } else if (patternParts[i] !== pathParts[i]) {
        match = false;
        break;
      }
    }

    if (match) {
      return { name, params };
    }
  }

  return { name: 'dashboard', params: {} };
}

async function render() {
  const { path, params: queryParams } = parseHash();
  const { name, params } = matchRoute(path);

  const app = document.getElementById('app');

  const publicRoutes = ['login', 'authCallback'];

  if (!publicRoutes.includes(name)) {
    const { isAuthenticated } = await import('./api/client.js');
    if (!isAuthenticated()) {
      window.location.hash = '/login';
      return;
    }
  }

  const allParams = { ...params, ...queryParams };
  const handler = handlers[name];

  if (handler) {
    const content = await handler(allParams);
    app.innerHTML = content;
  } else {
    app.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
  }
}

export function initRouter() {
  window.addEventListener('hashchange', render);
  render();
}
