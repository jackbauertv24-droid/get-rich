import { navbar } from '../components/navbar.js';
import { api } from '../api/client.js';

export async function renderCatalog() {
  const items = await api.items.list();

  return `
    ${navbar()}
    <div class="container">
      <h1 class="mt-4 mb-4">Item Catalog</h1>
      
      <div class="grid grid-4">
        ${items.map(item => `
          <div class="card">
            <h3>${item.name}</h3>
            <p class="text-muted mb-2">${item.description || 'No description'}</p>
            <p class="mb-2">
              <span class="badge ${item.type === 'digital' ? 'badge-success' : 'badge-warning'}">
                ${item.type}
              </span>
            </p>
            <div class="mt-2">
              <a href="#/orderbook/${item.id}" class="btn btn-primary btn-sm">Trade</a>
              <a href="#/listings?itemId=${item.id}" class="btn btn-secondary btn-sm ml-1">Listings</a>
            </div>
          </div>
        `).join('')}
      </div>
      
      ${items.length === 0 ? '<p class="text-muted text-center mt-4">No items available</p>' : ''}
    </div>
  `;
}