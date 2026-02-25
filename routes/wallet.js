const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { authenticateJWT } = require('../middleware/auth');

const WALLET_FILE = path.join(__dirname, '..', 'data', 'wallet.json');
const TRANSACTIONS_FILE = path.join(__dirname, '..', 'data', 'transactions.json');

// Read wallet data
function readWallet() {
  try {
    const raw = fs.readFileSync(WALLET_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

// Write wallet data
function writeWallet(wallet) {
  fs.writeFileSync(WALLET_FILE, JSON.stringify(wallet, null, 2), 'utf8');
}

// Read transactions
function readTransactions() {
  try {
    const raw = fs.readFileSync(TRANSACTIONS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

// Write transactions
function writeTransactions(transactions) {
  fs.writeFileSync(TRANSACTIONS_FILE, JSON.stringify(transactions, null, 2), 'utf8');
}

// Get user's wallet balance
router.get('/', authenticateJWT, (req, res) => {
  const wallet = readWallet();
  const userWallet = wallet.find(w => w.email === req.user.email);
  
  if (!userWallet) {
    // Create default wallet for new users
    const newWallet = {
      email: req.user.email,
      balance: 0,
      lowBalanceThreshold: 100,
      createdAt: new Date().toISOString()
    };
    wallet.push(newWallet);
    writeWallet(wallet);
    return res.json(newWallet);
  }
  
  res.json(userWallet);
});

// Top up wallet (add money)
router.post('/topup', authenticateJWT, (req, res) => {
  const { amount } = req.body;
  
  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }

  const wallet = readWallet();
  let userWallet = wallet.find(w => w.email === req.user.email);
  
  if (!userWallet) {
    userWallet = {
      email: req.user.email,
      balance: 0,
      lowBalanceThreshold: 100,
      createdAt: new Date().toISOString()
    };
    wallet.push(userWallet);
  }

  userWallet.balance += parseFloat(amount);
  userWallet.updatedAt = new Date().toISOString();
  writeWallet(wallet);

  // Record transaction
  const transactions = readTransactions();
  transactions.push({
    id: `TXN-${Date.now()}`,
    email: req.user.email,
    type: 'Top-up',
    amount: parseFloat(amount),
    balance: userWallet.balance,
    timestamp: new Date().toISOString()
  });
  writeTransactions(transactions);

  res.json(userWallet);
});

// Deduct from wallet (for orders)
router.post('/deduct', authenticateJWT, (req, res) => {
  const { amount, orderId } = req.body;
  
  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }

  const wallet = readWallet();
  let userWallet = wallet.find(w => w.email === req.user.email);
  
  if (!userWallet) {
    return res.status(400).json({ error: 'Wallet not found' });
  }

  if (userWallet.balance < amount) {
    return res.status(400).json({ error: 'Insufficient balance' });
  }

  userWallet.balance -= parseFloat(amount);
  userWallet.updatedAt = new Date().toISOString();
  writeWallet(wallet);

  // Record transaction
  const transactions = readTransactions();
  transactions.push({
    id: `TXN-${Date.now()}`,
    email: req.user.email,
    type: 'Order Payment',
    orderId: orderId,
    amount: -parseFloat(amount),
    balance: userWallet.balance,
    timestamp: new Date().toISOString()
  });
  writeTransactions(transactions);

  res.json(userWallet);
});

// Get transaction history
router.get('/transactions', authenticateJWT, (req, res) => {
  const transactions = readTransactions();
  const userTransactions = transactions
    .filter(t => t.email === req.user.email)
    .reverse();
  res.json(userTransactions);
});

// Set low balance threshold
router.post('/threshold', authenticateJWT, (req, res) => {
  const { threshold } = req.body;
  
  if (threshold === undefined || threshold < 0) {
    return res.status(400).json({ error: 'Invalid threshold' });
  }

  const wallet = readWallet();
  let userWallet = wallet.find(w => w.email === req.user.email);
  
  if (!userWallet) {
    userWallet = {
      email: req.user.email,
      balance: 0,
      lowBalanceThreshold: threshold,
      createdAt: new Date().toISOString()
    };
    wallet.push(userWallet);
  } else {
    userWallet.lowBalanceThreshold = threshold;
    userWallet.updatedAt = new Date().toISOString();
  }
  
  writeWallet(wallet);
  res.json(userWallet);
});

// Check low balance alert
router.get('/alert', authenticateJWT, (req, res) => {
  const wallet = readWallet();
  const userWallet = wallet.find(w => w.email === req.user.email);
  
  if (!userWallet) {
    return res.json({ alert: false, balance: 0 });
  }
  
  const alert = userWallet.balance <= (userWallet.lowBalanceThreshold || 100);
  res.json({ 
    alert, 
    balance: userWallet.balance,
    threshold: userWallet.lowBalanceThreshold || 100
  });
});

module.exports = router;
