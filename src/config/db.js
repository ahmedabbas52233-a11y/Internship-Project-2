// src/config/db.js
const mongoose = require('mongoose');

const connectDB = async () => {
    const MONGO_URI = process.env.MONGO_URI;

    if (!MONGO_URI) {
        console.error('❌ MONGO_URI not found in .env');
        throw new Error('MONGO_URI not configured');
    }

    try {
        // Give up after 5 s so the server falls back to the demo store quickly.
        const conn = await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
        console.log(`✅ MongoDB connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.error(`❌ MongoDB connection error: ${error.message}`);
        throw error;
    }
};

module.exports = connectDB;
