import { navbar } from '../components/navbar.js';
import { api } from '../api/client.js';
import { subscribe, unsubscribe } from '../services/ws.service.js';

export async function renderOrderbook(params) {
  const itemId = params.id;
  const item = await api.items.get(itemId);
  const book = await api.orders.book(itemId);
  const userOrders = await api.orders.my();
  const inventory = await api.inventory.me();
  const userInv = inventory.find(i => i.itemId === itemId);

  return `
    ${navbar()}
    <div class="container">
      <h1 class="mt-4 mb-2">Order Book: ${item.name}</h1>
      <p class="text-muted mb-4">${item.description || ''} | Type: ${item.type}</p>
      
      <div class="grid grid-3 mb-4">
        <div class="card">
          <h3>Last Price</h3>
          <p style="font-size: 1.5rem; font-weight: 700;">${book.lastPrice || 'N/A'} pts</p>
        </div>
        <div class="card">
          <h3>Best Bid</h3>
          <p style="font-size: 1.5rem; font-weight: 700; color: var(--secondary);">${book.bestBid || 'N/A'} pts</p>
        </div>
        <div class="card">
          <h3>Best Ask</h3>
          <p style="font-size: 1.5rem; font-weight: 700; color: var(--danger);">${book.bestAsk || 'N/A'} pts</p>
        </div>
      </div>
      
      <div class="grid grid-2 mb-4">
        <div class="card">
          <div class="card-header">
            <h3 class="bid">Bids (Buy Orders)</h3>
          </div>
          <div class="order-book-side">
            ${book.bids.length > 0 ? book.bids.map(b => `
              <div class="order-level bid">
                <span>${b.price} pts</span>
                <span>${b.quantity} (${b.orders} orders)</span>
              </div>
              <div class="depth-bar">
                <div class="depth-bar-fill bid" style="width: ${Math.min(100, b.quantity / 10)}%"></div>
              </div>
            `).join('') : '<p class="text-muted text-center">No bids</p>'}
          </div>
        </div>
        
        <div class="card">
          <div class="card-header">
            <h3 class="ask">Asks (Sell Orders)</h3>
          </div>
          <div class="order-book-side">
            ${book.asks.length > 0 ? book.asks.map(a => `
              <div class="order-level ask">
                <span>${a.price} pts</span>
                <span>${a.quantity} (${a.orders} orders)</span>
              </div>
              <div class="depth-bar">
                <div class="depth-bar-fill ask" style="width: ${Math.min(100, a.quantity / 10)}%"></div>
              </div>
            `).join('') : '<p class="text-muted text-center">No asks</p>'}
          </div>
        </div>
      </div>
      
      <div class="grid grid-2 mb-4">
        <div class="card">
          <div class="card-header">
            <h3>Place Bid (Buy)</h3>
          </div>
          <div id="bid-error" class="error-message" style="display:none"></div>
          <div class="form-group">
            <label>Price (pts)</label>
            <input type="number" id="bid-price" placeholder="Price per unit" min="1" value="${book.bestAsk || 1}" />
          </div>
          <div class="form-group">
            <label>Quantity</label>
            <input type="number" id="bid-qty" placeholder="How many" min="1" value="1" />
          </div>
          <p class="text-muted mb-2">Total: <span id="bid-total">0</span> pts</p>
          <button class="btn btn-success" onclick="placeBid('${itemId}')">Place Bid</button>
        </div>
        
        <div class="card">
          <div class="card-header">
            <h3>Place Ask (Sell)</h3>
          </div>
          <div id="ask-error" class="error-message" style="display:none"></div>
          <div class="form-group">
            <label>Price (pts)</label>
            <input type="number" id="ask-price" placeholder="Price per unit" min="1" value="${book.bestBid || 1}" />
          </div>
          <div class="form-group">
            <label>Quantity</label>
            <input type="number" id="ask-qty" placeholder="How many" min="1" max="${userInv?.availableQty || 0}" value="1" />
          </div>
          <p class="text-muted mb-2">Available: ${userInv?.availableQty || 0} | Total value: <span id="ask-total">0</span> pts</p>
          <button class="btn btn-danger" onclick="placeAsk('${itemId}')">Place Ask</button>
        </div>
      </div>
      
      <div class="card">
        <div class="card-header">
          <h3>Your Orders</h3>
        </div>
        ${userOrders.filter(o => o.itemId === itemId).length > 0 ? `
          <table class="table">
            <thead>
              <tr>
                <th>Side</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Filled</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${userOrders.filter(o => o.itemId === itemId).map(o => `
                <tr>
                  <td class="${o.side}">${o.side.toUpperCase()}</td>
                  <td>${o.price}</td>
                  <td>${o.quantity}</td>
                  <td>${o.filledQty}</td>
                  <td><span class="badge ${o.status === 'filled' ? 'badge-success' : o.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}">${o.status}</span></td>
                  <td>
                    ${o.status === 'open' || o.status === 'partially_filled' ? `<button class="btn btn-sm btn-danger" onclick="cancelOrder('${o.id}')">Cancel</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="text-muted text-center">No orders</p>'}
      </div>
    </div>
    
    <script>
      document.getElementById('bid-price').addEventListener('input', updateBidTotal);
      document.getElementById('bid-qty').addEventListener('input', updateBidTotal);
      document.getElementById('ask-price').addEventListener('input', updateAskTotal);
      document.getElementById('ask-qty').addEventListener('input', updateAskTotal);
      
      function updateBidTotal() {
        const price = parseInt(document.getElementById('bid-price').value) || 0;
        const qty = parseInt(document.getElementById('bid-qty').value) || 0;
        document.getElementById('bid-total').textContent = price * qty;
      }
      
      function updateAskTotal() {
        const price = parseInt(document.getElementById('ask-price').value) || 0;
        const qty = parseInt(document.getElementById('ask-qty').value) || 0;
        document.getElementById('ask-total').textContent = price * qty;
      }
      
      updateBidTotal();
      updateAskTotal();
    </script>
  `;
}

window.placeBid = async function(itemId) {
  const price = parseInt(document.getElementById('bid-price').value);
  const quantity = parseInt(document.getElementById('bid-qty').value);
  const errorEl = document.getElementById('bid-error');
  errorEl.style.display = 'none';

  try {
    const order = await api.orders.place({ itemId, side: 'bid', price, quantity });
    errorEl.textContent = 'Order placed! ' + (order.status === 'filled' ? 'Filled immediately' : 'Waiting for match');
    errorEl.className = 'success-message';
    errorEl.style.display = 'block';
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
};

window.placeAsk = async function(itemId) {
  const price = parseInt(document.getElementById('ask-price').value);
  const quantity = parseInt(document.getElementById('ask-qty').value);
  const errorEl = document.getElementById('ask-error');
  errorEl.style.display = 'none';

  try {
    const order = await api.orders.place({ itemId, side: 'ask', price, quantity });
    errorEl.textContent = 'Order placed! ' + (order.status === 'filled' ? 'Filled immediately' : 'Waiting for match');
    errorEl.className = 'success-message';
    errorEl.style.display = 'block';
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
};

window.cancelOrder = async function(orderId) {
  try {
    await api.orders.cancel(orderId);
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
};