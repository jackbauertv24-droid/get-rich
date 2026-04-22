import { navbar } from '../components/navbar.js';
import { api } from '../api/client.js';

export async function renderTrades() {
  const trades = await api.trades.me({ limit: 50 });
  const deliveries = await api.deliveries.me();

  return `
    ${navbar()}
    <div class="container">
      <h1 class="mt-4 mb-4">Trade History</h1>
      
      <div class="card mb-4">
        <div class="card-header">
          <h3>Your Trades</h3>
        </div>
        
        ${trades.length > 0 ? `
          <table class="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Side</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Counterparty</th>
                <th>Source</th>
                <th>Time</th>
                <th>Delivery</th>
              </tr>
            </thead>
            <tbody>
              ${trades.map(t => `
                <tr>
                  <td>${t.itemName}</td>
                  <td class="${t.buyerId === window.getCurrentUser()?.id ? 'bid' : 'ask'}">
                    ${t.buyerId === window.getCurrentUser()?.id ? 'BUY' : 'SELL'}
                  </td>
                  <td>${t.price} pts</td>
                  <td>${t.quantity}</td>
                  <td class="text-muted">${t.buyerId === window.getCurrentUser()?.id ? t.sellerId : t.buyerId}</td>
                  <td><span class="badge ${t.source === 'orderbook' ? 'badge-warning' : 'badge-success'}">${t.source}</span></td>
                  <td>${new Date(t.createdAt).toLocaleString()}</td>
                  <td>
                    ${t.buyerId === window.getCurrentUser()?.id ? `
                      ${deliveries.find(d => d.tradeId === t.id) ? `
                        <span class="badge badge-success">Requested</span>
                      ` : `
                        <button class="btn btn-sm btn-secondary" onclick="requestDelivery('${t.id}')">Deliver</button>
                      `}
                    ` : '-'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="text-muted text-center">No trades yet</p>'}
      </div>
      
      <div class="card">
        <div class="card-header">
          <h3>Your Deliveries</h3>
        </div>
        
        ${deliveries.length > 0 ? `
          <table class="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Type</th>
                <th>Qty</th>
                <th>Status</th>
                <th>Details</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${deliveries.map(d => `
                <tr>
                  <td>${d.itemId}</td>
                  <td><span class="badge ${d.itemType === 'digital' ? 'badge-success' : 'badge-warning'}">${d.itemType}</span></td>
                  <td>${d.quantity}</td>
                  <td><span class="badge ${d.status === 'delivered' || d.status === 'claimed' ? 'badge-success' : 'badge-warning'}">${d.status}</span></td>
                  <td>
                    ${d.itemType === 'physical' && d.trackingNumber ? `Tracking: ${d.trackingNumber}` : ''}
                    ${d.itemType === 'digital' && d.accessKey ? `Key: ${d.accessKey}` : ''}
                  </td>
                  <td>
                    ${d.itemType === 'digital' && d.status === 'pending' ? `
                      <button class="btn btn-sm btn-primary" onclick="claimDelivery('${d.id}')">Claim</button>
                    ` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="text-muted text-center">No deliveries</p>'}
      </div>
      
      <div id="delivery-modal" style="display:none">
        <div class="card">
          <div class="card-header">
            <h3>Request Delivery</h3>
            <button class="btn btn-sm btn-secondary" onclick="closeDeliveryModal()">Close</button>
          </div>
          <div id="delivery-error" class="error-message" style="display:none"></div>
          <div id="delivery-type-info" class="mb-2"></div>
          <div class="form-group" id="address-field" style="display:none">
            <label>Shipping Address</label>
            <textarea id="delivery-address" rows="3" placeholder="Your shipping address"></textarea>
          </div>
          <button class="btn btn-primary" onclick="submitDelivery()">Request Delivery</button>
        </div>
      </div>
    </div>
    
    <script>
      let currentTradeId = null;
      let currentItemType = null;
    </script>
  `;
}

window.requestDelivery = async function(tradeId) {
  const trades = await api.trades.me();
  const trade = trades.find(t => t.id === tradeId);
  if (!trade) return;

  currentTradeId = tradeId;

  const item = await api.items.get(trade.itemId);
  currentItemType = item.type;

  document.getElementById('delivery-type-info').textContent = `Item: ${item.name} (${item.type})`;
  document.getElementById('address-field').style.display = item.type === 'physical' ? 'block' : 'none';
  document.getElementById('delivery-modal').style.display = 'block';
  document.getElementById('delivery-error').style.display = 'none';
};

window.closeDeliveryModal = function() {
  document.getElementById('delivery-modal').style.display = 'none';
  currentTradeId = null;
};

window.submitDelivery = async function() {
  const errorEl = document.getElementById('delivery-error');
  errorEl.style.display = 'none';

  const address = currentItemType === 'physical' ? document.getElementById('delivery-address').value : undefined;

  try {
    await api.deliveries.request({ tradeId: currentTradeId, address });
    closeDeliveryModal();
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
};

window.claimDelivery = async function(deliveryId) {
  try {
    const d = await api.deliveries.claim(deliveryId);
    alert('Claimed! Your access key: ' + d.accessKey);
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
};