// src/config/jwt.js
// One place for the JWT settings, so signing and checking always agree.

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
    console.warn('⚠️  JWT_SECRET is not set. Using an insecure development secret; set JWT_SECRET in production.');
}

module.exports = {
    secret: process.env.JWT_SECRET || 'decodelabs-development-secret',
    expiresIn: '7d'
};
