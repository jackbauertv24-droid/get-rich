import { navbar } from '../components/navbar.js';
import { api } from '../api/client.js';

export async function renderInventory() {
  const inventory = await api.inventory.me();
  const balance = await api.points.balance();

  return `
    ${navbar()}
    <div class="container">
      <h1 class="mt-4 mb-4">My Inventory</h1>
      
      <div class="grid grid-2 mb-4">
        <div class="card">
          <h3 class="text-muted">Point Balance</h3>
          <p style="font-size: 2rem; font-weight: 700; color: var(--primary);">
            ${balance.balance} pts
          </p>
        </div>
        
        <div class="card">
          <h3 class="text-muted">Total Items</h3>
          <p style="font-size: 2rem; font-weight: 700;">
            ${inventory.length}
          </p>
        </div>
      </div>
      
      <div class="card">
        <div class="card-header">
          <h3>Your Items</h3>
          <a href="#/listings" class="btn btn-primary btn-sm">Create Listing</a>
        </div>
        
        ${inventory.length > 0 ? `
          <table class="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Total Qty</th>
                <th>Available</th>
                <th>Locked</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${inventory.map(i => `
                <tr>
                  <td>${i.itemName}</td>
                  <td>${i.quantity}</td>
                  <td>${i.availableQty}</td>
                  <td>${i.lockedQty}</td>
                  <td>
                    <a href="#/orderbook/${i.itemId}" class="btn btn-sm btn-primary">Trade</a>
                    ${i.availableQty > 0 ? `<a href="#/listings" class="btn btn-sm btn-secondary ml-1">Sell</a>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="text-muted text-center">You have no items in your inventory</p>'}
      </div>
    </div>
  `;
}