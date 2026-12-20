// src/routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const store = require('../store');
const auth = require('../middleware/auth');
const { secret, expiresIn } = require('../config/jwt');
const { EMAIL, errorResponse, handleDataError } = require('../utils/http');

const router = express.Router();

const signToken = (user) => jwt.sign({ id: String(user._id) }, secret, { expiresIn });

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        const errors = [];

        if (!name || typeof name !== 'string' || name.trim().length < 2) {
            errors.push({ field: 'name', message: 'Name is required and must be at least 2 characters' });
        }
        if (!email || typeof email !== 'string' || !EMAIL.test(email.trim())) {
            errors.push({ field: 'email', message: 'Valid email is required' });
        }
        if (!password || typeof password !== 'string' || password.length < 6) {
            errors.push({ field: 'password', message: 'Password is required and must be at least 6 characters' });
        }
        if (errors.length > 0) return errorResponse(res, 400, 'VALIDATION_ERROR', 'Validation failed', errors);

        const user = await store.users.create({ name: name.trim(), email: email.trim().toLowerCase(), password });

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: { user: { id: user._id, name: user.name, email: user.email }, token: signToken(user) }
        });
    } catch (err) {
        if (!handleDataError(err, res)) next(err);
    }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
            return errorResponse(res, 400, 'VALIDATION_ERROR', 'Email and password are required');
        }

        const user = await store.users.findForLogin(email.trim().toLowerCase());
        if (!user || !(await store.users.checkPassword(password, user))) {
            return errorResponse(res, 401, 'UNAUTHORIZED', 'Invalid email or password');
        }

        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: { user: { id: user._id, name: user.name, email: user.email }, token: signToken(user) }
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/auth/me (requires a token)
router.get('/me', auth, (req, res) => {
    res.status(200).json({ success: true, data: req.user });
});

module.exports = router;
