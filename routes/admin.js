const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { authenticateJWT, requireRole } = require('../middleware/auth');

const ORDERS_FILE = path.join(__dirname, '..', 'data', 'orders.json');
const PRODUCTS_FILE = path.join(__dirname, '..', 'views', 'products.json');
const USERS_FILE = path.join(__dirname, '..', 'data', 'users.json');

// Read orders
function readOrders() {
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

// Read products
function readProducts() {
  try {
    const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : (data.canteen_inventory || []);
  } catch (e) {
    return [];
  }
}

// Read users
function readUsers() {
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

// Admin dashboard data
router.get('/dashboard', authenticateJWT, requireRole('Admin'), (req, res) => {
  const orders = readOrders();
  const products = readProducts();
  const users = readUsers();

  // Calculate statistics
  const totalSales = orders
    .filter(o => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const pendingOrders = orders.filter(o => 
    o.status === 'Received' || o.status === 'Preparing'
  );

  const totalUsers = users.length;
  const totalProducts = products.length;

  res.json({
    totalSales,
    totalOrders: orders.length,
    pendingOrders: pendingOrders.length,
    totalUsers,
    totalProducts,
    recentOrders: orders.slice(-10).reverse()
  });
});

// Get all orders (Admin)
router.get('/orders', authenticateJWT, requireRole('Admin'), (req, res) => {
  const orders = readOrders();
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(orders);
});

// Get pending orders sorted by pickup time
router.get('/orders/pending', authenticateJWT, requireRole('Admin'), (req, res) => {
  const orders = readOrders();
  const pending = orders.filter(o => 
    o.status !== 'Delivered' && o.status !== 'Cancelled'
  );
  pending.sort((a, b) => new Date(a.pickupTime) - new Date(b.pickupTime));
  res.json(pending);
});

// Update order status
router.patch('/orders/:orderId/status', authenticateJWT, requireRole('Admin'), (req, res) => {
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
  
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
  res.json(orders[index]);
});

// Get analytics - Sales by day of week
router.get('/analytics/sales', authenticateJWT, requireRole('Admin'), (req, res) => {
  const orders = readOrders();
  const completedOrders = orders.filter(o => o.status === 'Delivered');
  
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const salesByDay = days.map(day => ({
    day,
    sales: 0,
    count: 0
  }));

  completedOrders.forEach(order => {
    const date = new Date(order.createdAt);
    const dayIndex = date.getDay();
    salesByDay[dayIndex].sales += order.totalAmount;
    salesByDay[dayIndex].count += 1;
  });

  res.json(salesByDay);
});

// Get analytics - Popular items
router.get('/analytics/popular', authenticateJWT, requireRole('Admin'), (req, res) => {
  const orders = readOrders();
  
  const itemCounts = {};
  orders.forEach(order => {
    order.items.forEach(item => {
      const key = item.product_name;
      if (!itemCounts[key]) {
        itemCounts[key] = { name: key, quantity: 0, revenue: 0 };
      }
      itemCounts[key].quantity += item.quantity;
      itemCounts[key].revenue += (item.price * item.quantity);
    });
  });

  const popularItems = Object.values(itemCounts)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 10);

  res.json(popularItems);
});

// Get analytics - Orders by hour (heatmap data)
router.get('/analytics/peak-hours', authenticateJWT, requireRole('Admin'), (req, res) => {
  const orders = readOrders();
  
  const hours = Array.from({ length: 12 }, (_, i) => ({
    hour: i + 8, // 8 AM to 7 PM
    count: 0
  }));

  orders.forEach(order => {
    const date = new Date(order.createdAt);
    const hour = date.getHours();
    if (hour >= 8 && hour <= 19) {
      hours[hour - 8].count += 1;
    }
  });

  res.json(hours);
});

// Get all users
router.get('/users', authenticateJWT, requireRole('Admin'), (req, res) => {
  const users = readUsers();
  res.json(users);
});

// Broadcast message (store for now, can be extended to push notifications)
router.post('/broadcast', authenticateJWT, requireRole('Admin'), (req, res) => {
  const { message, type } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  // Store broadcast in a file for polling
  const BROADCAST_FILE = path.join(__dirname, '..', 'data', 'broadcast.json');
  let broadcasts = [];
  
  try {
    const raw = fs.readFileSync(BROADCAST_FILE, 'utf8');
    broadcasts = JSON.parse(raw);
  } catch (e) {
    // File doesn't exist yet
  }

  const broadcast = {
    id: `BCAST-${Date.now()}`,
    message,
    type: type || 'general', // 'general', 'special', 'alert'
    createdAt: new Date().toISOString()
  };

  broadcasts.push(broadcast);
  fs.writeFileSync(BROADCAST_FILE, JSON.stringify(broadcasts, null, 2), 'utf8');

  try {
    const { getIo } = require('../socket');
    const io = getIo();
    io.emit('broadcast-message', broadcast);
  } catch (err) {
    console.warn('Socket emit skipped (not initialized yet):', err.message);
  }

  res.json({ success: true, broadcast });
});

// Get recent broadcasts
router.get('/broadcasts', authenticateJWT, (req, res) => {
  const BROADCAST_FILE = path.join(__dirname, '..', 'data', 'broadcast.json');
  
  try {
    const raw = fs.readFileSync(BROADCAST_FILE, 'utf8');
    const broadcasts = JSON.parse(raw);
    // Return last 5 broadcasts
    res.json(broadcasts.slice(-5).reverse());
  } catch (e) {
    res.json([]);
  }
});

module.exports = router;
