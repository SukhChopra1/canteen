require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static files from the Public directory
app.use(express.static(path.join(__dirname, 'Public')));

// Import routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const walletRoutes = require('./routes/wallet');
const adminRoutes = require('./routes/admin');
const { authenticateJWT } = require('./middleware/auth');

// Mount route modules
app.use('/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/admin', adminRoutes);

// Home page - Show products
app.get('/', (req, res) => {
    fs.readFile(path.join(__dirname, 'views', 'products.json'), 'utf8', (err, data) => {
        if (err) {
            console.error("Error reading file:", err);
            return res.status(500).send("Internal Server Error");
        }

        const canteenData = JSON.parse(data);
        const items = Array.isArray(canteenData) ? canteenData : (canteenData.canteen_inventory || []);
        res.render('dashBoard', { items, user: null });
    });
});

// Login page
app.get('/login', (req, res) => {
    res.render('login');
});

// Signup page
app.get('/signup', (req, res) => {
    res.render('signup');
});

// Student dashboard
app.get('/student/dashboard', authenticateJWT, (req, res) => {
    if (req.user.role !== 'Student') {
        return res.redirect('/admin/dashboard');
    }
    
    fs.readFile(path.join(__dirname, 'views', 'products.json'), 'utf8', (err, data) => {
        if (err) {
            console.error("Error reading file:", err);
            return res.status(500).send("Internal Server Error");
        }

        const canteenData = JSON.parse(data);
        const items = Array.isArray(canteenData) ? canteenData : (canteenData.canteen_inventory || []);
        res.render('studentDashboard', { 
            items, 
            user: req.user 
        });
    });
});

// Admin dashboard
app.get('/admin/dashboard', authenticateJWT, (req, res) => {
    if (req.user.role !== 'Admin') {
        return res.redirect('/student/dashboard');
    }
    
    fs.readFile(path.join(__dirname, 'data', 'users.json'), 'utf8', (err, usersData) => {
        let users = [];
        try {
            users = JSON.parse(usersData);
        } catch (e) {
            users = [];
        }
        
        res.render('adminDashboard', { 
            user: req.user,
            users: users
        });
    });
});

// Cart page
app.get('/cart', authenticateJWT, (req, res) => {
    res.render('cart', { user: req.user });
});

// Orders page
app.get('/orders', authenticateJWT, (req, res) => {
    res.render('orders', { user: req.user });
});

// Wallet page
app.get('/wallet', authenticateJWT, (req, res) => {
    res.render('wallet', { user: req.user });
});

// Order success page
app.get('/order-success', authenticateJWT, (req, res) => {
    res.render('orderSuccess', { user: req.user });
});

// Logout
app.get('/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/login');
});

// API endpoint to get products for frontend rendering
app.get('/api/menu', (req, res) => {
    fs.readFile(path.join(__dirname, 'views', 'products.json'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).json({ error: 'Error reading products' });
        }
        const canteenData = JSON.parse(data);
        const items = Array.isArray(canteenData) ? canteenData : (canteenData.canteen_inventory || []);
        res.json(items);
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).send('<h1>404 - Page not found</h1>');
});

// Start server
app.listen(PORT, () => {
    console.log(`✓ Server is running on http://localhost:${PORT}`);
});
