import { navbar } from '../components/navbar.js';
import { api } from '../api/client.js';

export async function renderDashboard() {
  const user = window.getCurrentUser();
  const balance = await api.points.balance();
  const recentTrades = await api.trades.recent({ limit: 10 });
  const listings = await api.listings.list({ limit: 5 });

  return `
    ${navbar()}
    <div class="container">
      <h1 class="mt-4 mb-4">Dashboard</h1>
      
      <div class="grid grid-3 mb-4">
        <div class="card">
          <h3 class="text-muted">Point Balance</h3>
          <p style="font-size: 2rem; font-weight: 700; color: var(--primary);">
            ${balance.balance}
          </p>
          <p class="text-muted">Updated: ${new Date(balance.lastUpdated).toLocaleString()}</p>
        </div>
        
        <div class="card">
          <h3 class="text-muted">Account</h3>
          <p style="font-size: 1.25rem;">${user?.username || 'User'}</p>
          <p class="text-muted">${user?.email}</p>
          <p class="mt-2">
            <span class="badge ${user?.role === 'admin' ? 'badge-success' : 'badge-warning'}">${user?.role}</span>
          </p>
        </div>
        
        <div class="card">
          <h3 class="text-muted">Quick Actions</h3>
          <div class="grid grid-2 mt-2">
            <a href="#/catalog" class="btn btn-primary">Browse Items</a>
            <a href="#/listings" class="btn btn-secondary">View Listings</a>
            <a href="#/inventory" class="btn btn-secondary">My Items</a>
            <a href="#/trades" class="btn btn-secondary">Trade History</a>
          </div>
        </div>
      </div>
      
      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <h3>Recent Trades</h3>
            <a href="#/trades" class="btn btn-sm btn-secondary">View All</a>
          </div>
          
          ${recentTrades.length > 0 ? `
            <table class="table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Price</th>
                  <th>Qty</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                ${recentTrades.slice(0, 5).map(t => `
                  <tr>
                    <td>${t.itemName}</td>
                    <td>${t.price}</td>
                    <td>${t.quantity}</td>
                    <td>${new Date(t.createdAt).toLocaleTimeString()}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p class="text-muted text-center">No recent trades</p>'}
        </div>
        
        <div class="card">
          <div class="card-header">
            <h3>Active Listings</h3>
            <a href="#/listings" class="btn btn-sm btn-secondary">View All</a>
          </div>
          
          ${listings.length > 0 ? `
            <table class="table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Price</th>
                  <th>Qty</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${listings.slice(0, 5).map(l => `
                  <tr>
                    <td>${l.itemName}</td>
                    <td>${l.price} pts</td>
                    <td>${l.remainingQty}</td>
                    <td><a href="#/listings" class="btn btn-sm btn-primary">Buy</a></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p class="text-muted text-center">No active listings</p>'}
        </div>
      </div>
    </div>
  `;
}