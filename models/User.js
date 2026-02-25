const fs = require('fs');
const path = require('path');

const USERS_FILE = path.join(__dirname, '..', 'data', 'users.json');

// Helper functions to read/write users from JSON file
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

// User model class with static methods
class User {
  constructor(data) {
    this.id = data.id || Date.now().toString();
    this.email = data.email;
    this.collegeId = data.collegeId;
    this.password = data.password;
    this.role = data.role || 'Student';
    this.walletBalance = data.walletBalance || 0;
    this.createdAt = data.createdAt || new Date().toISOString();
  }

  save() {
    const users = readUsers();
    const existingIndex = users.findIndex(u => u.email === this.email);
    
    if (existingIndex >= 0) {
      users[existingIndex] = { ...users[existingIndex], ...this };
    } else {
      users.push(this);
    }
    
    writeUsers(users);
    return this;
  }

  static findOne(query) {
    const users = readUsers();
    return users.find(u => u.email === query.email) || null;
  }

  static findById(id) {
    const users = readUsers();
    return users.find(u => u.id === id) || null;
  }

  static find() {
    return readUsers();
  }

  static updateOne(query, update) {
    const users = readUsers();
    const index = users.findIndex(u => u.email === query.email);
    if (index >= 0) {
      users[index] = { ...users[index], ...update };
      writeUsers(users);
      return users[index];
    }
    return null;
  }
}

module.exports = User;
