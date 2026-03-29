const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  userEmail: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['Top-up', 'Order Payment', 'Refund', 'Admin Adjustment'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  balance: {
    type: Number,
    required: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  description: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Transaction', transactionSchema);