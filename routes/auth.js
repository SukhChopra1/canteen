const express = require('express');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

const USERS_FILE = path.join(__dirname, '..', 'data', 'users.json');
const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

// Fallback JSON functions for compatibility
function readUsers() {
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

function writeUsers(users) {
  fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true });
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

router.post('/register', (req, res) => {
  try {
    const { email, password, collegeId, role } = req.body;
    if (!email || !password || !collegeId || !role) {
      return res.status(400).send('Missing required fields');
    }

    // Validate role
    if (!['Student', 'Admin'].includes(role)) {
      return res.status(400).send('Invalid role');
    }

    // Basic college email check - adjust as needed
    if (!email.endsWith('@gmail.com')) {
      return res.status(400).send('Please use your college email (example@gmail.com)');
    }

    // Check if user exists
    const existingUser = User.findOne({ email });
    if (existingUser) {
      return res.status(400).send('User already exists');
    }

    // Create new user
    const user = new User({
      id: Date.now().toString(),
      email,
      collegeId,
      password: password,
      role
    });
    
    user.save();
    console.log('✓ User registered:', email);

    const token = jwt.sign({ email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '6h' });
    res.cookie('token', token, { httpOnly: true });
    
    // Redirect based on role
    if (role === 'Admin') {
      return res.redirect('/admin/dashboard');
    }
    return res.redirect('/student/dashboard');
  } catch (err) {
    console.error('Registration error:', err.message);
    return res.status(500).send('Registration failed: ' + err.message);
  }
});

router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).send('Missing credentials');

    // Find user
    let user = User.findOne({ email });
    
    // Fallback to JSON if user not found
    if (!user) {
      const users = readUsers();
      const jsonUser = users.find(u => u.email === email);
      if (!jsonUser) return res.status(400).send('Invalid credentials');
      user = jsonUser;
    }

    // Plaintext password check (insecure)
    if (user.password !== password) return res.status(400).send('Invalid credentials');

    const token = jwt.sign({ email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '6h' });
    res.cookie('token', token, { httpOnly: true });
    console.log('✓ User logged in:', email);

    if (user.role === 'Admin') return res.redirect('/admin/dashboard');
    return res.redirect('/student/dashboard');
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).send('Login failed: ' + err.message);
  }
});

module.exports = router;
