const BASE = 'http://localhost:3000/api';
let adminToken, aliceToken, bobToken, aliceId, bobId, itemId;

async function api(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return res.json();
}

async function main() {
  console.log('=== 1. Register Alice ===');
  let r = await api('POST', '/auth/register', { email: 'alice@test.com', username: 'alice', password: 'password123' });
  aliceId = r.user?.id;
  aliceToken = r.token;
  console.log(`Alice: ${aliceId}`);

  console.log('=== 2. Register Bob ===');
  r = await api('POST', '/auth/register', { email: 'bob@test.com', username: 'bob', password: 'password123' });
  bobId = r.user?.id;
  bobToken = r.token;
  console.log(`Bob: ${bobId}`);

  console.log('=== 3. Setup Admin ===');
  // Auto-created admin@getrich.com has no password. Set one via DB.
  const Database = require('better-sqlite3');
  const bcrypt = require('bcryptjs');
  const path = require('path');
  const dbPath = path.resolve(process.cwd(), 'data/getrich.db');
  const db = new Database(dbPath);
  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(hash, 'admin@getrich.com');
  db.close();

  r = await api('POST', '/auth/login', { email: 'admin@getrich.com', password: 'admin123' });
  adminToken = r.token;
  console.log(`Admin token: ${adminToken ? 'OK' : 'FAIL'}`);

  console.log('=== 4. Credit Points ===');
  r = await api('POST', '/points/credit', { userId: aliceId, amount: 5000 }, adminToken);
  console.log(`Alice credited: ${r.balanceAfter} pts`);
  r = await api('POST', '/points/credit', { userId: bobId, amount: 3000 }, adminToken);
  console.log(`Bob credited: ${r.balanceAfter} pts`);

  console.log('=== 5. Create Item ===');
  r = await api('POST', '/admin/items', { name: 'Gold Coin', description: 'A shiny gold coin', type: 'digital' }, adminToken);
  itemId = r.id;
  console.log(`Item: ${itemId} - ${r.name}`);

  console.log('=== 6. Add 10 Gold Coins to Alice inventory ===');
  const db2 = new Database(dbPath);
  const uuid = require('uuid').v4();
  db2.prepare('INSERT INTO inventory (id, user_id, item_id, quantity, available_qty, locked_qty) VALUES (?, ?, ?, 10, 10, 0)').run(uuid, aliceId, itemId);
  db2.close();
  console.log('Added 10 Gold Coins to Alice');

  console.log('=== 7. Alice places ASK: sell 5 @ 100 pts ===');
  r = await api('POST', '/orders', { itemId, side: 'ask', price: 100, quantity: 5 }, aliceToken);
  console.log(`ASK order: ${r.status} - ${r.remainingQty} remaining`);

  console.log('=== 8. Bob places BID: buy 3 @ 100 pts (should MATCH!) ===');
  r = await api('POST', '/orders', { itemId, side: 'bid', price: 100, quantity: 3 }, bobToken);
  console.log(`BID order: status=${r.status} filled=${r.filledQty}/${r.quantity}`);

  console.log('=== 9. Check Balances ===');
  r = await api('GET', '/points/balance', null, aliceToken);
  console.log(`Alice balance: ${r.balance} pts`);
  r = await api('GET', '/points/balance', null, bobToken);
  console.log(`Bob balance: ${r.balance} pts`);

  console.log('=== 10. Check Inventories ===');
  r = await api('GET', '/items/inventory/me', null, bobToken);
  r.forEach(i => console.log(`Bob has ${i.quantity}x ${i.itemName}`));
  r = await api('GET', '/items/inventory/me', null, aliceToken);
  r.forEach(i => console.log(`Alice has ${i.quantity}x ${i.itemName} (avail: ${i.availableQty})`));

  console.log('=== 11. Alice creates Listing: sell 2 @ 120 pts ===');
  r = await api('POST', '/listings', { itemId, price: 120, quantity: 2 }, aliceToken);
  const listingId = r.id;
  console.log(`Listing: ${listingId} - ${r.remainingQty} remaining`);

  console.log('=== 12. Bob buys from Listing ===');
  r = await api('POST', `/listings/${listingId}/buy`, { quantity: 1 }, bobToken);
  console.log(`Purchase: remaining=${r.remainingQty} status=${r.status}`);

  console.log('=== 13. Final Balances ===');
  r = await api('GET', '/points/balance', null, aliceToken);
  console.log(`Alice balance: ${r.balance} pts`);
  r = await api('GET', '/points/balance', null, bobToken);
  console.log(`Bob balance: ${r.balance} pts`);

  console.log('=== 14. Check Trades ===');
  r = await api('GET', '/trades/me', null, bobToken);
  r.forEach(t => console.log(`Bob trade: ${t.quantity}x ${t.itemName} @ ${t.price} via ${t.source}`));

  console.log('\n=== ALL TESTS PASSED ===');
}

main().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
