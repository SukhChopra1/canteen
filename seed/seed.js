require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const bcrypt = require('bcrypt');

(async () => {
  try {
    console.log('Starting database seeding...');
    await connectDB();
    console.log('Database connected successfully');

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Product.deleteMany({});
    console.log('✓ Cleared existing data');

    // Seed users
    console.log('Seeding users...');

    // Seed users
    const sampleUsers = [
      {
        email: 'admin@urbanbite.com',
        collegeId: 'ADMIN001',
        password: 'admin@123',
        role: 'Admin',
        walletBalance: 1000
      },
      {
        email: 'student1@urbanbite.com',
        collegeId: 'STU001',
        password: 'student@123',
        role: 'Student',
        walletBalance: 500
      },
      {
        email: 'student2@urbanbite.com',
        collegeId: 'STU002',
        password: 'student@123',
        role: 'Student',
        walletBalance: 300
      }
    ];

    const createdUsers = [];
    for (const userData of sampleUsers) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(userData.password, salt);
      
      const user = new User({
        ...userData,
        password: hashedPassword
      });
      await user.save();
      createdUsers.push(user);
    }
    console.log(`✓ Seeded ${createdUsers.length} users`);

    // Seed products
    const sampleProducts = [
      {
        product_name: 'Chicken Biryani',
        price: 120,
        description: 'Delicious chicken biryani with basmati rice',
        category: 'Meals',
        image_url: '/images/biryani.jpg',
        isAvailable: true,
        isVeg: false
      },
      {
        product_name: 'Paneer Tikka',
        price: 80,
        description: 'Grilled paneer cubes with spices',
        category: 'Snacks',
        image_url: '/images/paneer.jpg',
        isAvailable: true,
        isVeg: true
      },
      {
        product_name: 'Samosa',
        price: 25,
        description: 'Crispy potato & peas samosa',
        category: 'Snacks',
        image_url: '/images/samosa.jpg',
        isAvailable: true,
        isVeg: true
      },
      {
        product_name: 'Iced Tea',
        price: 40,
        description: 'Refreshing iced tea',
        category: 'Beverages',
        image_url: '/images/tea.jpg',
        isAvailable: true,
        isVeg: true
      },
      {
        product_name: 'Chocolate Cake',
        price: 60,
        description: 'Rich chocolate cake slice',
        category: 'Desserts',
        image_url: '/images/cake.jpg',
        isAvailable: true,
        isVeg: true
      }
    ];

    const createdProducts = [];
    for (const productData of sampleProducts) {
      const product = new Product(productData);
      await product.save();
      createdProducts.push(product);
    }
    console.log(`✓ Seeded ${createdProducts.length} products`);

    console.log('\n✓ Database seeding completed successfully!');
  } catch (error) {
    console.error('✗ Error seeding database:', error.message);
  } finally {
    process.exit(0);
  }
})();
