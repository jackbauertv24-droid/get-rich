import { navbar } from '../components/navbar.js';
import { api } from '../api/client.js';

export async function renderListings(params) {
  const itemId = params.itemId;
  const listings = await api.listings.list(itemId ? { itemId } : {});
  const myListings = await api.listings.my();
  const inventory = await api.inventory.me();

  return `
    ${navbar()}
    <div class="container">
      <h1 class="mt-4 mb-4">Fixed-Price Listings</h1>
      
      <div class="grid grid-2 mb-4">
        <div class="card">
          <div class="card-header">
            <h3>All Listings</h3>
            ${itemId ? `<a href="#/listings" class="btn btn-sm btn-secondary">Clear Filter</a>` : ''}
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
                ${listings.map(l => `
                  <tr>
                    <td>${l.itemName}</td>
                    <td>${l.price} pts</td>
                    <td>${l.remainingQty}</td>
                    <td>
                      <button class="btn btn-sm btn-primary" onclick="showBuyModal('${l.id}', '${l.itemName}', ${l.price}, ${l.remainingQty})">Buy</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p class="text-muted text-center">No active listings</p>'}
        </div>
        
        <div class="card">
          <div class="card-header">
            <h3>Your Listings</h3>
          </div>
          
          ${myListings.length > 0 ? `
            <table class="table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Price</th>
                  <th>Remaining</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${myListings.map(l => `
                  <tr>
                    <td>${l.itemName}</td>
                    <td>${l.price} pts</td>
                    <td>${l.remainingQty}</td>
                    <td><span class="badge ${l.status === 'active' ? 'badge-success' : 'badge-danger'}">${l.status}</span></td>
                    <td>
                      ${l.status === 'active' ? `<button class="btn btn-sm btn-danger" onclick="cancelListing('${l.id}')">Cancel</button>` : ''}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p class="text-muted text-center">You have no listings</p>'}
        </div>
      </div>
      
      <div class="card">
        <div class="card-header">
          <h3>Create Listing</h3>
        </div>
        <div id="create-listing-error" class="error-message" style="display:none"></div>
        
        <div class="grid grid-3">
          <div class="form-group">
            <label>Item</label>
            <select id="listing-item">
              ${inventory.filter(i => i.availableQty > 0).map(i => `
                <option value="${i.itemId}">${i.itemName} (${i.availableQty} available)</option>
              `).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Price (pts per unit)</label>
            <input type="number" id="listing-price" placeholder="Price" min="1" value="100" />
          </div>
          <div class="form-group">
            <label>Quantity</label>
            <input type="number" id="listing-qty" placeholder="Qty" min="1" value="1" />
          </div>
        </div>
        
        <button class="btn btn-primary mt-2" onclick="createListing()">Create Listing</button>
      </div>
      
      <div id="buy-modal" style="display:none">
        <div class="card">
          <div class="card-header">
            <h3>Buy from Listing</h3>
            <button class="btn btn-sm btn-secondary" onclick="closeBuyModal()">Close</button>
          </div>
          <div id="buy-error" class="error-message" style="display:none"></div>
          <p id="buy-info" class="mb-2"></p>
          <div class="form-group">
            <label>Quantity</label>
            <input type="number" id="buy-qty" min="1" />
          </div>
          <p class="text-muted mb-2">Total: <span id="buy-total">0</span> pts</p>
          <button class="btn btn-primary" onclick="buyFromListing()">Buy Now</button>
        </div>
      </div>
    </div>
    
    <script>
      let currentListing = null;
      
      document.getElementById('buy-qty')?.addEventListener('input', function() {
        document.getElementById('buy-total').textContent = currentListing.price * this.value;
      });
    </script>
  `;
}

window.showBuyModal = function(id, name, price, maxQty) {
  currentListing = { id, name, price, maxQty };
  document.getElementById('buy-info').textContent = `${name} @ ${price} pts (max ${maxQty})`;
  document.getElementById('buy-qty').value = 1;
  document.getElementById('buy-qty').max = maxQty;
  document.getElementById('buy-total').textContent = price;
  document.getElementById('buy-modal').style.display = 'block';
  document.getElementById('buy-error').style.display = 'none';
};

window.closeBuyModal = function() {
  document.getElementById('buy-modal').style.display = 'none';
  currentListing = null;
};

window.buyFromListing = async function() {
  const qty = parseInt(document.getElementById('buy-qty').value);
  const errorEl = document.getElementById('buy-error');
  errorEl.style.display = 'none';

  try {
    await api.listings.buy(currentListing.id, { quantity: qty });
    closeBuyModal();
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
};

window.createListing = async function() {
  const itemId = document.getElementById('listing-item').value;
  const price = parseInt(document.getElementById('listing-price').value);
  const qty = parseInt(document.getElementById('listing-qty').value);
  const errorEl = document.getElementById('create-listing-error');
  errorEl.style.display = 'none';

  if (!itemId) {
    errorEl.textContent = 'Select an item from your inventory';
    errorEl.style.display = 'block';
    return;
  }

  try {
    await api.listings.create({ itemId, price, quantity: qty });
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
};

window.cancelListing = async function(id) {
  try {
    await api.listings.cancel(id);
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
};