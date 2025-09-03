// users.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true
  },
  phone: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  // নতুন দুটি ফিল্ড এখানে যোগ করা হলো
  balance: {
    type: Number,
    default: 199 // রেজিস্ট্রেশনের সময় ডিফল্ট ব্যালেন্স
  },
  freeSpins: {
    type: Number,
    default: 10 // রেজিস্ট্রেশনের সময় ডিফল্ট ফ্রি স্পিন
  }
});

module.exports = mongoose.model('User', userSchema);