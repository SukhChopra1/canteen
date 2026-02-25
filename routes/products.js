const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { authenticateJWT } = require('../middleware/auth');

const PRODUCTS_FILE = path.join(__dirname, '..', 'views', 'products.json');

// Read products from JSON file
function readProducts() {
  try {
    const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : (data.canteen_inventory || []);
  } catch (e) {
    return [];
  }
}

// Get all products with optional filters
router.get('/', (req, res) => {
  const { category, dietary } = req.query;
  let products = readProducts();

  // Filter by category
  if (category && category !== 'All') {
    products = products.filter(p => p.category === category);
  }

  // Filter by dietary preference (Veg/Non-Veg)
  // Note: This is a placeholder - in real app, products would have isVeg field
  if (dietary === 'veg') {
    // For demo, we'll mark some items as veg based on name patterns
    products = products.filter(p => {
      const vegItems = ['vegetable', 'veg', 'salad', 'fruit', 'naan', 'dosa', 'paratha', 'chai', 'coffee', 'tea', 'juice', 'milk', 'mango', 'paneer', 'dal'];
      return vegItems.some(v => p.product_name.toLowerCase().includes(v));
    });
  } else if (dietary === 'non-veg') {
    products = products.filter(p => {
      const nonVegItems = ['chicken', 'fish', 'egg', 'mutton', 'meat', 'biryani'];
      return nonVegItems.some(v => p.product_name.toLowerCase().includes(v));
    });
  }

  res.json(products);
});

// Get single product
router.get('/:id', (req, res) => {
  const products = readProducts();
  const product = products.find(p => p.id == req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
});

// Get categories
router.get('/categories/list', (req, res) => {
  const products = readProducts();
  const categories = [...new Set(products.map(p => p.category))];
  res.json(categories);
});

// Admin: Add new product
router.post('/', authenticateJWT, (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin only' });
  }

  const products = readProducts();
  const newProduct = {
    id: Date.now(),
    ...req.body,
    created_at: new Date().toISOString()
  };

  products.push(newProduct);
  
  // Update the JSON file
  const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
  const data = JSON.parse(raw);
  if (Array.isArray(data)) {
    data.push(newProduct);
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2), 'utf8');
  } else {
    data.canteen_inventory = products;
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2), 'utf8');
  }

  res.status(201).json(newProduct);
});

// Admin: Update product
router.put('/:id', authenticateJWT, (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin only' });
  }

  const products = readProducts();
  const index = products.findIndex(p => p.id == req.params.id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  products[index] = { ...products[index], ...req.body };
  
  const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
  const data = JSON.parse(raw);
  if (Array.isArray(data)) {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf8');
  } else {
    data.canteen_inventory = products;
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2), 'utf8');
  }

  res.json(products[index]);
});

// Admin: Delete product
router.delete('/:id', authenticateJWT, (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin only' });
  }

  let products = readProducts();
  const initialLength = products.length;
  products = products.filter(p => p.id != req.params.id);
  
  if (products.length === initialLength) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
  const data = JSON.parse(raw);
  if (Array.isArray(data)) {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf8');
  } else {
    data.canteen_inventory = products;
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2), 'utf8');
  }

  res.json({ success: true });
});

// Admin: Toggle stock status
router.patch('/:id/stock', authenticateJWT, (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Admin only' });
  }

  const products = readProducts();
  const index = products.findIndex(p => p.id == req.params.id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  products[index].inStock = !products[index].inStock;
  
  const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
  const data = JSON.parse(raw);
  if (Array.isArray(data)) {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf8');
  } else {
    data.canteen_inventory = products;
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2), 'utf8');
  }

  res.json(products[index]);
});

module.exports = router;
