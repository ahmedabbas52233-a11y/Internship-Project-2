// src/routes/contact.js
const express = require('express');
const store = require('../store');
const auth = require('../middleware/auth');
const { EMAIL, errorResponse, handleDataError } = require('../utils/http');

const router = express.Router();

// GET /api/contact (requires a token, because messages include people's email addresses)
router.get('/', auth, async (req, res, next) => {
    try {
        const messages = await store.contacts.list();
        res.status(200).json({ success: true, data: messages });
    } catch (err) { next(err); }
});

// POST /api/contact
router.post('/', async (req, res, next) => {
    try {
        const { name, email, message } = req.body;
        const errors = [];

        if (!name || typeof name !== 'string' || name.trim().length < 2) {
            errors.push({ field: 'name', message: 'Name is required and must be at least 2 characters' });
        }
        if (!email || typeof email !== 'string' || !EMAIL.test(email.trim())) {
            errors.push({ field: 'email', message: 'Valid email is required' });
        }
        if (!message || typeof message !== 'string' || message.trim().length < 10) {
            errors.push({ field: 'message', message: 'Message is required and must be at least 10 characters' });
        }
        if (errors.length > 0) return errorResponse(res, 400, 'VALIDATION_ERROR', 'Validation failed', errors);

        const contact = await store.contacts.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            message: message.trim()
        });
        res.status(201).json({ success: true, data: contact, message: 'Contact form submitted successfully' });
    } catch (err) {
        if (!handleDataError(err, res)) next(err);
    }
});

module.exports = router;
