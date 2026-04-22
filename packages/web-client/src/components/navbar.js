import { isAuthenticated } from '../api/client.js';
import { getCurrentUser } from '../services/auth.service.js';

export function navbar() {
  const user = getCurrentUser();
  const isLoggedIn = isAuthenticated();

  const activeRoute = window.location.hash.slice(1) || '/';

  const navItems = [
    { path: '/', label: 'Dashboard' },
    { path: '/catalog', label: 'Catalog' },
    { path: '/listings', label: 'Listings' },
    { path: '/trades', label: 'Trades' },
    { path: '/inventory', label: 'My Items' },
  ];

  const adminItems = user?.role === 'admin' ? [{ path: '/admin', label: 'Admin' }] : [];

  return `
    <nav class="navbar">
      <div class="navbar-content">
        <a href="#/" class="navbar-brand">get-rich</a>
        
        ${isLoggedIn ? `
          <ul class="navbar-nav">
            ${[...navItems, ...adminItems].map(item => `
              <li>
                <a href="#${item.path}" class="${activeRoute === item.path ? 'active' : ''}">${item.label}</a>
              </li>
            `).join('')}
          </ul>
          
          <div class="navbar-user">
            <span class="balance-badge">${user?.pointBalance || 0} pts</span>
            <span class="text-muted">${user?.username || 'User'}</span>
            <button class="btn btn-sm btn-secondary" onclick="window.doLogout()">Logout</button>
          </div>
        ` : `
          <div class="navbar-user">
            <a href="#/login" class="btn btn-primary">Login</a>
          </div>
        `}
      </div>
    </nav>
  `;
}