const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { authenticateJWT } = require('../middleware/auth');
const { getIo } = require('../socket');

const ORDERS_FILE = path.join(__dirname, '..', 'data', 'orders.json');
const USERS_FILE = path.join(__dirname, '..', 'data', 'users.json');

// Read orders from JSON
function readOrders() {
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

// Write orders to JSON
function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

// Get user's orders
router.get('/', authenticateJWT, (req, res) => {
  const orders = readOrders();
  const userOrders = orders.filter(o => o.userEmail === req.user.email);
  res.json(userOrders.reverse());
});

// Get user cart items (active not-delivered orders)
router.get('/cart', authenticateJWT, (req, res) => {
  const orders = readOrders();
  const cartOrders = orders.filter(o => o.userEmail === req.user.email && o.status !== 'Delivered' && o.status !== 'Cancelled');
  res.json(cartOrders.reverse());
});

// Get all orders (Admin)
router.get('/all', authenticateJWT, (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin only' });
  }
  const orders = readOrders();
  // Sort by pickup time
  orders.sort((a, b) => new Date(a.pickupTime) - new Date(b.pickupTime));
  res.json(orders);
});

// Get pending orders (Admin)
router.get('/pending', authenticateJWT, (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin only' });
  }
  const orders = readOrders();
  const pending = orders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled');
  pending.sort((a, b) => new Date(a.pickupTime) - new Date(b.pickupTime));
  res.json(pending);
});

// Create new order
router.post('/', authenticateJWT, (req, res) => {
  const { items, pickupTime, totalAmount } = req.body;
  
  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  if (!pickupTime) {
    return res.status(400).json({ error: 'Pickup time is required' });
  }

  const orders = readOrders();
  
  const newOrder = {
    orderId: `ORD-${Date.now()}`,
    userEmail: req.user.email,
    items: items,
    totalAmount: totalAmount,
    pickupTime: pickupTime,
    status: 'Received', // Received -> Preparing -> Ready -> Delivered
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  orders.push(newOrder);
  writeOrders(orders);

  try {
    const io = getIo();
    io.emit('new-order', newOrder); // admin gets notified
    io.to(req.user.email).emit('order-created', newOrder); // user room
  } catch (err) {
    console.warn('Socket event skipped - io not initialized yet.');
  }

  res.status(201).json(newOrder);
});

// Update order status (Admin)
router.patch('/:orderId/status', authenticateJWT, (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin only' });
  }

  const { status } = req.body;
  const validStatuses = ['Received', 'Preparing', 'Ready', 'Delivered', 'Cancelled'];
  
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const orders = readOrders();
  const index = orders.findIndex(o => o.orderId === req.params.orderId);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }

  orders[index].status = status;
  orders[index].updatedAt = new Date().toISOString();
  writeOrders(orders);

  try {
    const io = getIo();
    io.emit('order-status-updated', orders[index]);
    io.to(orders[index].userEmail).emit('order-status-updated', orders[index]);
  } catch (err) {
    console.warn('Socket event skipped - io not initialized yet.');
  }

  res.json(orders[index]);
});

// Get frequent orders (for quick re-order)
router.get('/frequent', authenticateJWT, (req, res) => {
  const orders = readOrders();
  const userOrders = orders.filter(o => o.userEmail === req.user.email);
  
  // Count item frequencies
  const itemCounts = {};
  userOrders.forEach(order => {
    order.items.forEach(item => {
      const key = item.product_name;
      itemCounts[key] = (itemCounts[key] || 0) + item.quantity;
    });
  });

  // Sort by frequency and get top items
  const frequentItems = Object.entries(itemCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  res.json(frequentItems);
});

// Cancel order
router.delete('/:orderId', authenticateJWT, (req, res) => {
  const orders = readOrders();
  const index = orders.findIndex(o => o.orderId === req.params.orderId);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }

  // Only allow cancellation of pending orders
  if (orders[index].status !== 'Received') {
    return res.status(400).json({ error: 'Cannot cancel order in progress' });
  }

  orders.splice(index, 1);
  writeOrders(orders);

  res.json({ success: true });
});

module.exports = router;
