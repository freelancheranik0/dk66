const mongoose = require('mongoose');

const depositSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },  // যদি ইউজার লিংক থাকে
  method: { type: String, enum: ['Bkash', 'Nagad'], required: true },
  channel: String,
  amount: Number,
  trxid: String,
  walletNumber: String,
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Deposit', depositSchema);
