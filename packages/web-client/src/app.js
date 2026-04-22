import { initRouter, registerHandler } from './router.js';
import { init as initAuth, getCurrentUser, isAdmin, login, register, logout } from './services/auth.service.js';
import { api, isAuthenticated } from './api/client.js';
import { connect, disconnect, subscribe, unsubscribe, onNotification } from './services/ws.service.js';
import { navbar } from './components/navbar.js';
import { renderLogin } from './pages/login.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderCatalog } from './pages/catalog.js';
import { renderOrderbook } from './pages/orderbook.js';
import { renderListings } from './pages/listings.js';
import { renderTrades } from './pages/trades.js';
import { renderInventory } from './pages/inventory.js';
import { renderAdmin } from './pages/admin.js';

registerHandler('login', renderLogin);
registerHandler('dashboard', renderDashboard);
registerHandler('catalog', renderCatalog);
registerHandler('orderbook', renderOrderbook);
registerHandler('listings', renderListings);
registerHandler('trades', renderTrades);
registerHandler('inventory', renderInventory);
registerHandler('admin', renderAdmin);
registerHandler('authCallback', async (params) => {
  if (params.token) {
    const { setToken } = await import('./api/client.js');
    setToken(params.token);
    await initAuth();
    window.location.hash = '/';
    return '<div class="loading"><div class="spinner"></div></div>';
  }
  return '<div class="error-message">OAuth failed</div>';
});

async function main() {
  const user = await initAuth();

  if (isAuthenticated()) {
    connect(localStorage.getItem('token'));
  }

  initRouter();

  onNotification((data) => {
    console.log('Notification:', data);
  });
}

window.doLogin = async function(email, password) {
  try {
    await login(email, password);
    connect(localStorage.getItem('token'));
    window.location.hash = '/';
  } catch (err) {
    return err.message;
  }
};

window.doRegister = async function(email, username, password, displayName) {
  try {
    await register(email, username, password, displayName);
    connect(localStorage.getItem('token'));
    window.location.hash = '/';
  } catch (err) {
    return err.message;
  }
};

window.doLogout = function() {
  disconnect();
  logout();
  window.location.hash = '/login';
};

window.getCurrentUser = getCurrentUser;
window.isAdmin = isAdmin;

main();
