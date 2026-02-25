  const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.warn('MONGO_URI not set. Skipping MongoDB connection.');
    return;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10
    });
    console.log('✓ MongoDB connected successfully via Mongoose');
    return true;
  } catch (err) {
    console.error('✗ MongoDB connection error:', err.message);
    throw err;
  }
};

module.exports = connectDB;
