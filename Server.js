require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const net = require('net');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { initSocket } = require('./socket');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';
const PRODUCTS_FILE = path.join(__dirname, 'data', 'products.json');

function readProducts() {
    try {
        const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
        const data = JSON.parse(raw);
        if (Array.isArray(data)) return data;
        return data.canteen_inventory || [];
    } catch (err) {
        console.error('Error reading products file:', err.message);
        return [];
    }
}

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static files from the Public directory
app.use(express.static(path.join(__dirname, 'Public')));

// Attach user object for views/auth state from token
app.use((req, res, next) => {
    const token = req.cookies?.token;
    if (token) {
        try {
            req.user = jwt.verify(token, JWT_SECRET);
        } catch (err) {
            req.user = null;
        }
    } else {
        req.user = null;
    }
    res.locals.user = req.user || null;
    next();
});

// Import models
const Product = require('./models/Product');
const User = require('./models/User');

// Import routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const walletRoutes = require('./routes/wallet');
const adminRoutes = require('./routes/admin');

// Import middleware
const { authenticateJWT } = require('./middleware/auth');

// Route mounting
app.use('/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/admin', adminRoutes);

// Home page
app.get('/', async (req, res) => {
    try {
        const user = req.user || null;
        let items = readProducts();
        if (mongoose.connection.readyState === 1) {
            try {
                items = await Product.find({ isAvailable: true })
                    .sort({ createdAt: -1 });
            } catch (dbErr) {
                console.warn('Mongo unavailable for dashboard, using JSON:', dbErr.message);
            }
        }
        res.render('dashBoard', { items, user });
    } catch (error) {
        console.error('Error loading dashboard:', error);
        res.render('dashBoard', { items: [], user: null });
    }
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
app.get('/student/dashboard', authenticateJWT, async (req, res) => {
    if (req.user.role !== 'Student') {
        return res.redirect('/admin/dashboard');
    }
    try {
        let items = readProducts();
        if (mongoose.connection.readyState === 1) {
            try {
                items = await Product.find({ isAvailable: true })
                    .sort({ createdAt: -1 });
            } catch (dbErr) {
                console.warn('Mongo unavailable for student dashboard, using JSON:', dbErr.message);
            }
        }
        res.render('dashBoard', { items, user: req.user });
    } catch (error) {
        console.error('Error loading student dashboard:', error);
        res.render('dashBoard', { items: [], user: req.user });
    }
});

// Admin dashboard
app.get('/admin/dashboard', authenticateJWT, async (req, res) => {
    if (req.user.role !== 'Admin') {
        return res.redirect('/student/dashboard');
    }

    try {
        const users = await User.find({});
        res.render('adminDashboard', { 
            user: req.user,
            users: users
        });
    } catch (error) {
        return res.status(500).send("Internal Server Error");
    }
});

// Cart page - public
app.get('/cart', (req, res) => {
    const user = req.user || null;
    res.render('cart', { user });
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

// Password reset pages
app.get('/forgot-password', (req, res) => {
    res.render('forgotPassword');
});

app.get('/reset-password', (req, res) => {
    res.render('resetPassword');
});

// Logout
app.get('/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/login');
});

// 404 handler
app.use((req, res) => {
    res.status(404).send('<h1>404 - Page not found</h1>');
});

// Function to find free port
async function findFreePort(startPort = 3000, endPort = 3200) {
  for (let port = startPort; port <= endPort; port++) {
    try {
      const tester = net.createServer();
      const available = await new Promise((resolve) => {
        tester.once('error', () => resolve(false));
        tester.once('listening', () => {
          tester.close();
          resolve(true);
        });
        tester.listen(port, '0.0.0.0');
      });

      if (available) return port;
    } catch (err) {
      // ignore and continue
    }
  }
  return null;
}

async function checkWalletLowBalances() {
  try {
    const WALLET_FILE = path.join(__dirname, 'data', 'wallet.json');
    if (!fs.existsSync(WALLET_FILE)) return;

    const raw = fs.readFileSync(WALLET_FILE, 'utf8');
    const wallets = JSON.parse(raw);
    let io;
    try {
      io = require('./socket').getIo();
    } catch (err) {
      console.warn('Socket.io not available yet.');
      return;
    }

    wallets.forEach((wallet) => {
      const threshold = wallet.lowBalanceThreshold !== undefined ? wallet.lowBalanceThreshold : 100;
      if (wallet.balance <= threshold) {
        const payload = {
          email: wallet.email,
          balance: wallet.balance,
          threshold
        };
        io.to(wallet.email).emit('low-balance-alert', payload);
      }
    });
  } catch (err) {
    console.warn('Low-balance checker error:', err.message);
  }
}

async function createAndStart(port) {
  return new Promise((resolve, reject) => {
    const httpServer = http.createServer(app);
    const io = initSocket(httpServer);

    io.on('connection', (socket) => {
      socket.on('join-user', (email) => {
        if (email) socket.join(email);
      });
      socket.on('join-admin', () => {
        socket.join('admin');
      });
    });

    httpServer.once('error', (err) => {
      reject(err);
    });

    httpServer.once('listening', () => {
      console.log('✓ MongoDB connection status:', mongoose.connection.readyState === 1 ? 'connected' : 'disconnected');
      console.log(`✓ Server running on http://localhost:${port}`);
      resolve(httpServer);
    });

    httpServer.listen(port, '0.0.0.0');
  });
}

async function startServer() {
  try {
    await connectDB();

    const startPort = parseInt(process.env.PORT, 10) || 3000;
    let port = await findFreePort(startPort);

    if (!port) {
      console.error('No free port found in the range. Ensure no other service is using 3000-3200.');
      process.exit(1);
    }

    while (true) {
      try {
        await createAndStart(port);
        break;
      } catch (err) {
        if (err.code === 'EADDRINUSE') {
          console.warn(`Port ${port} already in use. Trying next port...`);
          const nextPort = await findFreePort(port + 1);
          if (!nextPort) {
            console.error('No available port found. Exiting.');
            process.exit(1);
          }
          port = nextPort;
          continue;
        }
        throw err;
      }
    }

    setInterval(() => {
      if (mongoose.connection.readyState !== 0) {
        checkWalletLowBalances();
      }
    }, 300000);
  } catch (error) {
    console.error('Error during startup:', error);
    process.exit(1);
  }
}

startServer();

