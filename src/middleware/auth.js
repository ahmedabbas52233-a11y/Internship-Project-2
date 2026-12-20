// src/middleware/auth.js
// Requires a valid "Authorization: Bearer <token>" header and puts the user on req.user.
const jwt = require('jsonwebtoken');
const store = require('../store');
const { secret } = require('../config/jwt');
const { errorResponse } = require('../utils/http');

async function auth(req, res, next) {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return errorResponse(res, 401, 'UNAUTHORIZED', 'Access denied. No token provided.');

    let decoded;
    try {
        decoded = jwt.verify(token, secret);
    } catch {
        return errorResponse(res, 401, 'UNAUTHORIZED', 'Invalid token.');
    }

    try {
        const user = store.isValidId(decoded.id) ? await store.users.findById(decoded.id) : null;
        if (!user) return errorResponse(res, 401, 'UNAUTHORIZED', 'Token valid but user not found.');
        req.user = user;
        next();
    } catch (err) {
        next(err);
    }
}

module.exports = auth;
