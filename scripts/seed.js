require('dotenv').config();
const fs = require('fs');
const path = require('path');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');

(async () => {
  console.log('Starting seed script...');
  await connectDB();
  console.log('Connected to DB');

  // Seed users
  try {
    const usersPath = path.join(__dirname, '..', 'data', 'users.json');
    const usersData = JSON.parse(fs.readFileSync(usersPath, 'utf8')) || [];
    for (const u of usersData) {
      await User.updateOne({ email: u.email }, { $set: u }, { upsert: true });
    }
    console.log(`Seeded ${usersData.length} users`);
  } catch (e) {
    console.error('Error seeding users:', e.message);
  }

  // Seed products
  try {
    const productsPath = path.join(__dirname, '..', 'views', 'products.json');
    const productsFile = JSON.parse(fs.readFileSync(productsPath, 'utf8')) || {};
    const products = Array.isArray(productsFile) ? productsFile : (productsFile.canteen_inventory || []);
    for (const p of products) {
      // Map categories to model enum
      const categoryMap = {
        'Lunch': 'Meals',
        'Healthy': 'Other',
        'Breakfast': 'Other',
        'Snacks': 'Snacks',
        'Beverages': 'Beverages',
        'Desserts': 'Desserts'
      };
      const mappedCategory = categoryMap[p.category] || 'Other';
      
      const productData = {
        product_name: p.product_name,
        price: p.price,
        description: p.description,
        category: mappedCategory,
        image_url: p.image_url,
        isAvailable: p.inStock !== false,
        isVeg: !p.product_name.toLowerCase().includes('chicken') && !p.product_name.toLowerCase().includes('fish') && !p.product_name.toLowerCase().includes('biryani') // better veg detection
      };
      await Product.updateOne({ product_name: p.product_name }, { $set: productData }, { upsert: true });
    }
    console.log(`Seeded ${products.length} products`);
  } catch (e) {
    console.error('Error seeding products:', e.message);
  }

  process.exit(0);
})();
