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

router.post('/register', async (req, res) => {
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
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).send('User already exists');
    }

    // Hash password
    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const user = new User({
      email,
      collegeId,
      password: hashedPassword,
      role
    });
    
    await user.save();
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

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).send('Missing credentials');

    // Find user
    const user = await User.findOne({ email });
    
    if (!user) return res.status(400).send('Invalid credentials');

    // Check password
    const bcrypt = require('bcrypt');
    let isValidPassword = false;

    if (user.password && typeof user.password === 'string' && user.password.startsWith('$2')) {
      // hashed password
      isValidPassword = await bcrypt.compare(password, user.password);
    } else {
      // legacy plain text account (seeded data)
      isValidPassword = password === user.password;
      if (isValidPassword) {
        // upgrade to hashed password
        user.password = await bcrypt.hash(password, 10);
        await user.save();
      }
    }

    if (!isValidPassword) return res.status(400).send('Invalid credentials');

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

// Password reset request
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const crypto = require('crypto');
    const token = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = token;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    // TODO: connect real email provider (sendgrid/nodemailer)
    console.log(`Password reset token for ${email}: ${token}`);

    return res.json({ message: 'Password reset link generated. Check logs for token (mail not set up).' });
  } catch (err) {
    console.error('Forgot password error:', err.message);
    return res.status(500).json({ error: 'Unable to generate reset token' });
  }
});

// Password reset action
router.post('/reset-password', async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;

    if (!email || !token || !newPassword) {
      return res.status(400).json({ error: 'Email, token, and new password required' });
    }

    const user = await User.findOne({ email, passwordResetToken: token });
    if (!user || !user.passwordResetExpires || user.passwordResetExpires < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const bcrypt = require('bcrypt');
    user.password = await bcrypt.hash(newPassword, 10);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('Reset password error:', err.message);
    return res.status(500).json({ error: 'Unable to reset password' });
  }
});

module.exports = router;
