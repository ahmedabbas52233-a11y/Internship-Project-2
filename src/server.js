require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const store = require('./store');
const errorHandler = require('./middleware/errorHandler');
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const contactRoutes = require('./routes/contact');
const authRoutes = require('./routes/auth');

const app = express();

// ─── Security & Middleware ──────────────────────────────────────────────────
app.use(helmet());

const allowedOrigins = [
    'http://localhost:5500',
    'http://localhost:3000',
    'https://ahmedabbas52233-a11y.github.io',
    'https://ahmedabbas52233-a11y.github.io/Internship-Project-1',
    null // Allow requests with no origin (curl, Postman, etc.)
];

app.use(cors({
    origin: function(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

app.use(express.json());

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { success: false, error: { code: 'RATE_LIMIT', message: 'Too many requests' } }
});
app.use('/api/', limiter);

// ─── Database Connection ────────────────────────────────────────────────────
// Routes use MongoDB while it is connected or connecting, and the in-memory
// demo store otherwise (see src/store). Tests connect their own database.
if (process.env.NODE_ENV !== 'test') {
    connectDB()
        .then(() => console.log('✅ Using MongoDB'))
        .catch((err) => {
            console.log('⚠️ MongoDB unavailable, serving the in-memory demo store');
            console.log('   Reason:', err.message);
        });
}

// ─── Routes ─────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        status: 'UP',
        database: store.mode(),
        timestamp: new Date().toISOString()
    });
});

app.get('/api/stats', async (req, res, next) => {
    try {
        res.json({ success: true, data: await store.stats() });
    } catch (err) {
        next(err);
    }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/contact', contactRoutes);

// ─── 404 Handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: {
            code: 'NOT_FOUND',
            message: `Route ${req.method} ${req.path} not found`
        }
    });
});

// ─── Global Error Handler ───────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ───────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`🧠 Nervous System online at http://localhost:${PORT}`);
        console.log(`   Health: http://localhost:${PORT}/api/health`);
    });
}

module.exports = app;
