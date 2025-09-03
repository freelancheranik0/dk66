const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema({
  method: { type: String, enum: ['Bkash', 'Nagad'], required: true, unique: true },
  numbers: [{ type: String }]  // একাধিক নম্বর থাকতে পারে
});

module.exports = mongoose.model('Wallet', walletSchema);
