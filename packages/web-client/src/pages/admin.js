import { navbar } from '../components/navbar.js';
import { api } from '../api/client.js';

export async function renderAdmin() {
  if (!window.isAdmin()) {
    return `
      ${navbar()}
      <div class="container">
        <div class="card">
          <h2>Access Denied</h2>
          <p class="text-muted">You must be an admin to view this page.</p>
        </div>
      </div>
    `;
  }

  const items = await api.items.list();
  const balance = await api.points.balance();

  return `
    ${navbar()}
    <div class="container">
      <h1 class="mt-4 mb-4">Admin Panel</h1>
      
      <div class="grid grid-2 mb-4">
        <div class="card">
          <div class="card-header">
            <h3>Create Item</h3>
          </div>
          <div id="create-item-error" class="error-message" style="display:none"></div>
          
          <div class="form-group">
            <label>Name</label>
            <input type="text" id="item-name" placeholder="Item name" />
          </div>
          <div class="form-group">
            <label>Description</label>
            <input type="text" id="item-desc" placeholder="Description" />
          </div>
          <div class="form-group">
            <label>Type</label>
            <select id="item-type">
              <option value="physical">Physical</option>
              <option value="digital">Digital</option>
            </select>
          </div>
          <div class="form-group">
            <label>Image URL (optional)</label>
            <input type="text" id="item-image" placeholder="https://..." />
          </div>
          
          <button class="btn btn-primary" onclick="createItem()">Create Item</button>
        </div>
        
        <div class="card">
          <div class="card-header">
            <h3>Credit Points</h3>
          </div>
          <div id="credit-error" class="error-message" style="display:none"></div>
          <div id="credit-success" class="success-message" style="display:none"></div>
          
          <div class="form-group">
            <label>User ID</label>
            <input type="text" id="credit-user-id" placeholder="User ID" />
          </div>
          <div class="form-group">
            <label>Amount</label>
            <input type="number" id="credit-amount" placeholder="Points" min="1" value="1000" />
          </div>
          <div class="form-group">
            <label>Description (optional)</label>
            <input type="text" id="credit-desc" placeholder="Reason" />
          </div>
          
          <button class="btn btn-success" onclick="creditPoints()">Credit Points</button>
        </div>
      </div>
      
      <div class="card">
        <div class="card-header">
          <h3>All Items</h3>
        </div>
        
        ${items.length > 0 ? `
          <table class="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Type</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(i => `
                <tr>
                  <td class="text-muted" style="font-size: 0.75rem;">${i.id}</td>
                  <td>${i.name}</td>
                  <td><span class="badge ${i.type === 'digital' ? 'badge-success' : 'badge-warning'}">${i.type}</span></td>
                  <td>${new Date(i.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button class="btn btn-sm btn-secondary" onclick="showEditItem('${i.id}', '${i.name}', '${i.description || ''}')">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteItem('${i.id}')">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="text-muted text-center">No items</p>'}
      </div>
      
      <div id="edit-modal" style="display:none">
        <div class="card">
          <div class="card-header">
            <h3>Edit Item</h3>
            <button class="btn btn-sm btn-secondary" onclick="closeEditModal()">Close</button>
          </div>
          <div id="edit-error" class="error-message" style="display:none"></div>
          <input type="hidden" id="edit-item-id" />
          <div class="form-group">
            <label>Name</label>
            <input type="text" id="edit-name" />
          </div>
          <div class="form-group">
            <label>Description</label>
            <input type="text" id="edit-desc" />
          </div>
          <button class="btn btn-primary" onclick="updateItem()">Save</button>
        </div>
      </div>
    </div>
  `;
}

window.createItem = async function() {
  const name = document.getElementById('item-name').value;
  const description = document.getElementById('item-desc').value;
  const type = document.getElementById('item-type').value;
  const imageUrl = document.getElementById('item-image').value;
  const errorEl = document.getElementById('create-item-error');
  errorEl.style.display = 'none';

  if (!name) {
    errorEl.textContent = 'Name is required';
    errorEl.style.display = 'block';
    return;
  }

  try {
    await api.admin.createItem({ name, description, type, imageUrl });
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
};

window.creditPoints = async function() {
  const userId = document.getElementById('credit-user-id').value;
  const amount = parseInt(document.getElementById('credit-amount').value);
  const description = document.getElementById('credit-desc').value;
  const errorEl = document.getElementById('credit-error');
  const successEl = document.getElementById('credit-success');
  errorEl.style.display = 'none';
  successEl.style.display = 'none';

  if (!userId) {
    errorEl.textContent = 'User ID is required';
    errorEl.style.display = 'block';
    return;
  }

  try {
    const result = await api.points.credit({ userId, amount, description });
    successEl.textContent = `Credited ${amount} points to user ${userId}. New balance: ${result.balanceAfter}`;
    successEl.style.display = 'block';
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
};

window.deleteItem = async function(id) {
  if (!confirm('Delete this item?')) return;

  try {
    await api.items.delete(id);
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
};

window.showEditItem = function(id, name, description) {
  document.getElementById('edit-item-id').value = id;
  document.getElementById('edit-name').value = name;
  document.getElementById('edit-desc').value = description;
  document.getElementById('edit-modal').style.display = 'block';
  document.getElementById('edit-error').style.display = 'none';
};

window.closeEditModal = function() {
  document.getElementById('edit-modal').style.display = 'none';
};

window.updateItem = async function() {
  const id = document.getElementById('edit-item-id').value;
  const name = document.getElementById('edit-name').value;
  const description = document.getElementById('edit-desc').value;
  const errorEl = document.getElementById('edit-error');
  errorEl.style.display = 'none';

  try {
    await api.items.update(id, { name, description });
    closeEditModal();
    window.location.reload();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
};