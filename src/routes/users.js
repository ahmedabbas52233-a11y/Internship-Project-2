// src/routes/users.js
const express = require('express');
const store = require('../store');
const { EMAIL, errorResponse, invalidId, handleDataError, pagination } = require('../utils/http');

const router = express.Router();

// GET /api/users (paginated)
router.get('/', async (req, res, next) => {
    try {
        const { page, limit, skip } = pagination(req.query);
        const { items, total } = await store.users.list({ skip, limit });
        res.status(200).json({
            success: true,
            data: items,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
        });
    } catch (err) { next(err); }
});

// GET /api/users/:id (with the user's posts)
router.get('/:id', async (req, res, next) => {
    try {
        if (!store.isValidId(req.params.id)) return invalidId(res, 'user');
        const user = await store.users.findById(req.params.id, { withPosts: true });
        if (!user) return errorResponse(res, 404, 'NOT_FOUND', 'User not found');
        res.status(200).json({ success: true, data: user });
    } catch (err) { next(err); }
});

// POST /api/users
router.post('/', async (req, res, next) => {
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
        res.status(201).json({ success: true, data: user });
    } catch (err) {
        if (!handleDataError(err, res)) next(err);
    }
});

// PUT /api/users/:id
router.put('/:id', async (req, res, next) => {
    try {
        if (!store.isValidId(req.params.id)) return invalidId(res, 'user');

        const { name, email, password } = req.body;
        const changes = {};
        const errors = [];

        if (name !== undefined) {
            if (typeof name !== 'string' || name.trim().length < 2) {
                errors.push({ field: 'name', message: 'Name must be at least 2 characters' });
            } else {
                changes.name = name.trim();
            }
        }
        if (email !== undefined) {
            if (typeof email !== 'string' || !EMAIL.test(email.trim())) {
                errors.push({ field: 'email', message: 'Valid email is required' });
            } else {
                changes.email = email.trim().toLowerCase();
            }
        }
        if (password !== undefined) {
            if (typeof password !== 'string' || password.length < 6) {
                errors.push({ field: 'password', message: 'Password must be at least 6 characters' });
            } else {
                changes.password = password;
            }
        }

        if (errors.length > 0) return errorResponse(res, 400, 'VALIDATION_ERROR', 'Validation failed', errors);
        if (Object.keys(changes).length === 0) return errorResponse(res, 400, 'VALIDATION_ERROR', 'No valid fields to update');

        const user = await store.users.update(req.params.id, changes);
        if (!user) return errorResponse(res, 404, 'NOT_FOUND', 'User not found');
        res.status(200).json({ success: true, data: user });
    } catch (err) {
        if (!handleDataError(err, res)) next(err);
    }
});

// DELETE /api/users/:id (also deletes the user's posts)
router.delete('/:id', async (req, res, next) => {
    try {
        if (!store.isValidId(req.params.id)) return invalidId(res, 'user');
        const user = await store.users.remove(req.params.id);
        if (!user) return errorResponse(res, 404, 'NOT_FOUND', 'User not found');
        res.status(200).json({ success: true, data: user, message: 'User and associated posts deleted successfully' });
    } catch (err) { next(err); }
});

module.exports = router;
