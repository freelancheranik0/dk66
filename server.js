const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 5000;

// JWT Secret Key (এটি গোপন রাখুন)
const JWT_SECRET = 'your-super-secret-key-12345';
const ADMIN_SECRET = 'admin-secret-key-45678';

app.use(cors());
app.use(bodyParser.json());

// MongoDB কানেকশন
mongoose.connect('mongodb://localhost:27017/zeet').then(() => {
    console.log('✅ MongoDB Connected');
    createAdminUser(); // সার্ভার চালু হলে অ্যাডমিন ইউজার তৈরি করবে
}).catch(err => console.error('MongoDB connection error:', err));

// ===================================
// Models
// ===================================

const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    signupDate: { type: Date, default: Date.now },
    balance: { type: Number, default: 199 },
    freeSpins: { type: Number, default: 10 },
    vipPoints: { type: Number, default: 0 },
    vipLevel: { type: String, default: 'Elite IV' },
    withdrawalWalletNumber: { type: String, default: '' },
    withdrawalTransactionPassword: { type: String, default: '' },
});
const User = mongoose.model('User', userSchema);

const DepositSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    method: { type: String, enum: ['Bkash', 'Nagad'], required: true },
    channel: String,
    amount: Number,
    trxid: String,
    walletNumber: String,
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    createdAt: { type: Date, default: Date.now }
});
const Deposit = mongoose.model('Deposit', DepositSchema);

const TransactionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    type: { type: String, enum: ['Deposit', 'Withdrawal'], required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['Pending', 'Completed', 'Failed'], default: 'Pending' },
    createdAt: { type: Date, default: Date.now }
});
const Transaction = mongoose.model('Transaction', TransactionSchema);

const BettingSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    game: { type: String, required: true },
    amount: { type: Number, required: true },
    result: { type: String, enum: ['Win', 'Loss', 'Draw'], required: true },
    date: { type: Date, default: Date.now }
});
const Betting = mongoose.model('Betting', BettingSchema);

// নতুন মডেল: গেম
const GameSchema = new mongoose.Schema({
    name: { type: String, required: true },
    type: { type: String, enum: ['Slots', 'Casino'], required: true },
    imageUrl: { type: String, required: true },
    provider: String
});
const Game = mongoose.model('Game', GameSchema);

// নতুন মডেল: অ্যাডমিন ইউজার
const adminSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }
});
const Admin = mongoose.model('Admin', adminSchema);

// প্রথমবার সার্ভার চালু হলে একটি ডিফল্ট অ্যাডমিন ইউজার তৈরি করবে
const createAdminUser = async () => {
    try {
        const adminUser = await Admin.findOne({ username: 'admin' });
        if (!adminUser) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            const newAdmin = new Admin({
                username: 'admin',
                password: hashedPassword
            });
            await newAdmin.save();
            console.log('Admin user created successfully!');
        }
    } catch (err) {
        console.error('Error creating admin user:', err);
    }
};

// ===================================
// Middleware
// ===================================

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) {
        return res.status(401).send({ message: 'Authentication token not found' });
    }
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).send({ message: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// অ্যাডমিন auth middleware
const adminAuthMiddleware = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) {
        return res.status(401).send({ message: 'Admin token not found' });
    }
    jwt.verify(token, ADMIN_SECRET, (err, admin) => {
        if (err) {
            return res.status(403).send({ message: 'Invalid admin token' });
        }
        req.admin = admin;
        next();
    });
};

// ===================================
// Routes
// ===================================

// Static files serve করা
app.use(express.static(path.join(__dirname)));

// HTML ফাইল রাউট
app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'index.html')); });
app.get('/profile', (req, res) => { res.sendFile(path.join(__dirname, 'profile.html')); });
app.get('/dashboard', (req, res) => { res.sendFile(path.join(__dirname, 'dashboard.html')); });
app.get('/menu.html', (req, res) => { res.sendFile(path.join(__dirname, 'menu.html')); });
app.get('/admin', (req, res) => { res.sendFile(path.join(__dirname, 'admin.html')); });
app.get('/admin_login.html', (req, res) => { res.sendFile(path.join(__dirname, 'admin_login.html')); });
app.get('/admin_deposits.html', (req, res) => { res.sendFile(path.join(__dirname, 'admin_deposits.html')); });
app.get('/deposit.html', (req, res) => { res.sendFile(path.join(__dirname, 'deposit.html')); });
app.get('/spin.html', (req, res) => { res.sendFile(path.join(__dirname, 'spin.html')); });

// USER API ROUTES
app.post('/api/register', async (req, res) => {
    try {
        const { fullName, username, email, password } = req.body;
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.status(409).send({ message: 'Username or email already exists' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const newUser = new User({ 
            fullName, 
            username, 
            email, 
            password: hashedPassword 
        });

        await newUser.save();

        res.status(201).send({ 
            message: 'User registered successfully with bonus!',
            user: {
                username: newUser.username,
                email: newUser.email,
                balance: newUser.balance,
                freeSpins: newUser.freeSpins
            }
        });
    } catch (err) {
        res.status(500).send({ message: 'Error registering user', error: err.message });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(401).send({ message: 'Invalid email or password' });
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).send({ message: 'Invalid email or password' });
        const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
        res.status(200).send({ message: 'Login successful', token, username: user.username });
    } catch (err) {
        res.status(500).send({ message: 'Error logging in', error: err.message });
    }
});

app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) return res.status(404).send({ message: 'User not found' });
        res.status(200).send(user);
    } catch (err) {
        res.status(500).send({ message: 'Error fetching profile data', error: err.message });
    }
});

app.get('/api/transactions', authenticateToken, async (req, res) => {
    try {
        const transactions = await Transaction.find({ userId: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json(transactions);
    } catch (err) {
        res.status(500).send({ message: 'Error fetching transactions', error: err.message });
    }
});

app.get('/api/betting-history', authenticateToken, async (req, res) => {
    try {
        const bettingRecords = await Betting.find({ userId: req.user.id }).sort({ date: -1 });
        res.status(200).json(bettingRecords);
    } catch (err) {
        res.status(500).send({ message: 'Error fetching betting history', error: err.message });
    }
});

app.post('/api/deposit', authenticateToken, async (req, res) => {
    try {
        const { method, channel, amount } = req.body;
        const userId = req.user.id;

        const newDeposit = new Deposit({
            userId,
            method,
            channel,
            amount,
            status: 'Pending'
        });
        await newDeposit.save();

        res.status(201).send({ message: 'Deposit request submitted successfully. Please wait for approval.' });
    } catch (err) {
        res.status(500).send({ message: 'Error submitting deposit request', error: err.message });
    }
});

app.get('/api/balance', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).send({ success: false, message: 'User not found.' });
        }
        res.json({ success: true, balance: user.balance });
    } catch (err) {
        res.status(500).json({ success: false, message: 'ব্যালেন্স লোড করতে সমস্যা হয়েছে।', error: err.message });
    }
});

app.post('/api/set-wallet', authenticateToken, async (req, res) => {
    try {
        const { walletNumber, transactionPassword } = req.body;
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        if (!transactionPassword) {
            return res.status(400).json({ success: false, message: 'ট্রানজেকশন পাসওয়ার্ড প্রয়োজন।' });
        }
        
        user.withdrawalWalletNumber = walletNumber;
        user.withdrawalTransactionPassword = transactionPassword;
        await user.save();

        res.json({ success: true, message: 'ওয়ালেট নম্বর সফলভাবে যুক্ত করা হয়েছে!' });

    } catch (err) {
        res.status(500).json({ success: false, message: 'ওয়ালেট সেট করতে সমস্যা হয়েছে।', error: err.message });
    }
});

app.post('/api/withdraw', authenticateToken, async (req, res) => {
    try {
        const { amount, transactionPassword } = req.body;
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        if (user.withdrawalTransactionPassword !== transactionPassword) {
            return res.status(401).json({ success: false, message: 'ট্রানজেকশন পাসওয়ার্ড ভুল।', code: 'INVALID_PASSWORD' });
        }

        const withdrawalAmount = parseFloat(amount);
        const MIN_WITHDRAWAL_AMOUNT = 500;

        if (isNaN(withdrawalAmount) || withdrawalAmount <= 0) {
            return res.status(400).json({ success: false, message: 'টাকার পরিমাণটি সঠিক নয়।' });
        }

        if (withdrawalAmount < MIN_WITHDRAWAL_AMOUNT) {
            return res.status(400).json({ success: false, message: `সর্বনিম্ন উত্তোলনের পরিমাণ ৳${MIN_WITHDRAWAL_AMOUNT}।` });
        }

        if (withdrawalAmount > user.balance) {
            return res.status(400).json({ success: false, message: 'আপনার ব্যালেন্সে যথেষ্ট টাকা নেই।' });
        }

        user.balance -= withdrawalAmount;
        await user.save();

        const newWithdrawal = new Transaction({
            userId: user._id,
            type: 'Withdrawal',
            amount: withdrawalAmount,
            status: 'Pending'
        });
        await newWithdrawal.save();

        res.json({ success: true, message: 'উত্তোলনের অনুরোধ সফলভাবে জমা দেওয়া হয়েছে!', newBalance: user.balance });

    } catch (err) {
        console.error('Error during withdrawal:', err);
        res.status(500).json({ success: false, message: 'উত্তোলনে সমস্যা হয়েছে।', error: err.message });
    }
});

// ADMIN API ROUTES
app.post('/api/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const admin = await Admin.findOne({ username });
        if (!admin) {
            return res.status(401).send({ message: 'Invalid username or password' });
        }
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return res.status(401).send({ message: 'Invalid username or password' });
        }
        const token = jwt.sign({ id: admin._id, username: admin.username }, ADMIN_SECRET, { expiresIn: '1h' });
        res.status(200).send({ message: 'Admin login successful', token });
    } catch (err) {
        res.status(500).send({ message: 'Error logging in as admin', error: err.message });
    }
});

app.get('/api/admin/dashboard', adminAuthMiddleware, async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalDeposits = await Deposit.countDocuments({ status: 'Approved' });
        const totalWithdrawals = await Transaction.countDocuments({ type: 'Withdrawal', status: 'Completed' });
        const activeGames = await Game.countDocuments();
        
        res.status(200).json({
            totalUsers,
            totalDeposits,
            totalWithdrawals,
            activeGames
        });
    } catch (err) {
        res.status(500).send({ message: 'Error fetching admin dashboard data', error: err.message });
    }
});

app.get('/api/admin/deposits/pending', adminAuthMiddleware, async (req, res) => {
    try {
        const pendingDeposits = await Deposit.find({ status: 'Pending' }).populate('userId', 'username'); 
        res.status(200).json(pendingDeposits);
    } catch (err) {
        res.status(500).send({ message: 'Error fetching pending deposits', error: err.message });
    }
});

app.post('/api/admin/deposits/approve', adminAuthMiddleware, async (req, res) => {
    try {
        const { depositId } = req.body;
        const deposit = await Deposit.findById(depositId);

        if (!deposit) {
            return res.status(404).send({ message: 'Deposit request not found.' });
        }

        if (deposit.status !== 'Pending') {
            return res.status(400).send({ message: 'This deposit has already been processed.' });
        }
        
        deposit.status = 'Approved';
        await deposit.save();
        
        const user = await User.findById(deposit.userId);
        if (user) {
            user.balance += deposit.amount;
            await user.save();
        }

        res.status(200).send({ message: 'Deposit approved successfully.' });
    } catch (err) {
        res.status(500).send({ message: 'Error approving deposit', error: err.message });
    }
});

// স্পিন ফাংশন
function getRandomSpinReward() {
    const rewards = [5, 20, 70, 100, 300, 500, 1000, 10000];
    const weightedRewards = [
        ...rewards,
        1000, 1000, 1000, // ৳1000 জেতার সম্ভাবনা বাড়ানো হয়েছে
        300,200 // ৳300,200 জেতার সম্ভাবনা বাড়ানো হয়েছে
    ];
    
    const randomIndex = Math.floor(Math.random() * weightedRewards.length);
    return weightedRewards[randomIndex];
}

// স্পিনের জন্য রুট
app.post('/api/spin', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        if (user.freeSpins <= 0) {
            return res.status(400).json({ message: 'আপনার কাছে কোনো ফ্রি স্পিন অবশিষ্ট নেই।' });
        }

        const reward = getRandomSpinReward();

        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { $inc: { freeSpins: -1, balance: reward } },
            { new: true, runValidators: true }
        );

        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found after update.' });
        }
        
        res.status(200).json({
            message: 'Spin successful!',
            reward: reward,
            newBalance: updatedUser.balance,
            remainingSpins: updatedUser.freeSpins
        });
    } catch (error) {
        console.error('Spin error:', error);
        res.status(500).json({ message: 'An error occurred during spin' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});