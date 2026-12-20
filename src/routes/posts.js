// src/routes/posts.js
const express = require('express');
const store = require('../store');
const { errorResponse, invalidId, handleDataError, pagination } = require('../utils/http');

const router = express.Router();

// GET /api/posts (paginated, with each post's author)
router.get('/', async (req, res, next) => {
    try {
        const { page, limit, skip } = pagination(req.query);
        const { items, total } = await store.posts.list({ skip, limit });
        res.status(200).json({
            success: true,
            data: items,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
        });
    } catch (err) { next(err); }
});

// GET /api/posts/:id
router.get('/:id', async (req, res, next) => {
    try {
        if (!store.isValidId(req.params.id)) return invalidId(res, 'post');
        const post = await store.posts.findById(req.params.id);
        if (!post) return errorResponse(res, 404, 'NOT_FOUND', 'Post not found');
        res.status(200).json({ success: true, data: post });
    } catch (err) { next(err); }
});

// POST /api/posts
router.post('/', async (req, res, next) => {
    try {
        const { title, content, authorId } = req.body;
        const errors = [];

        if (!title || typeof title !== 'string' || title.trim().length < 3) {
            errors.push({ field: 'title', message: 'Title is required and must be at least 3 characters' });
        }
        if (!content || typeof content !== 'string' || content.trim().length < 1) {
            errors.push({ field: 'content', message: 'Content is required' });
        }
        if (!authorId || !store.isValidId(authorId)) {
            errors.push({ field: 'authorId', message: 'Valid authorId is required' });
        }
        if (errors.length > 0) return errorResponse(res, 400, 'VALIDATION_ERROR', 'Validation failed', errors);

        if (!(await store.users.exists(authorId))) return errorResponse(res, 404, 'NOT_FOUND', 'Author user not found');

        const post = await store.posts.create({ title: title.trim(), content: content.trim(), authorId });
        res.status(201).json({ success: true, data: post });
    } catch (err) {
        if (!handleDataError(err, res)) next(err);
    }
});

// PUT /api/posts/:id
router.put('/:id', async (req, res, next) => {
    try {
        if (!store.isValidId(req.params.id)) return invalidId(res, 'post');

        const { title, content, authorId } = req.body;
        const changes = {};
        const errors = [];

        if (title !== undefined) {
            if (typeof title !== 'string' || title.trim().length < 3) {
                errors.push({ field: 'title', message: 'Title must be at least 3 characters' });
            } else {
                changes.title = title.trim();
            }
        }
        if (content !== undefined) {
            if (typeof content !== 'string' || content.trim().length < 1) {
                errors.push({ field: 'content', message: 'Content cannot be empty' });
            } else {
                changes.content = content.trim();
            }
        }
        if (authorId !== undefined) {
            if (!store.isValidId(authorId)) {
                errors.push({ field: 'authorId', message: 'Valid authorId is required' });
            } else if (!(await store.users.exists(authorId))) {
                return errorResponse(res, 404, 'NOT_FOUND', 'Author user not found');
            } else {
                changes.authorId = authorId;
            }
        }

        if (errors.length > 0) return errorResponse(res, 400, 'VALIDATION_ERROR', 'Validation failed', errors);
        if (Object.keys(changes).length === 0) return errorResponse(res, 400, 'VALIDATION_ERROR', 'No valid fields to update');

        const post = await store.posts.update(req.params.id, changes);
        if (!post) return errorResponse(res, 404, 'NOT_FOUND', 'Post not found');
        res.status(200).json({ success: true, data: post });
    } catch (err) {
        if (!handleDataError(err, res)) next(err);
    }
});

// DELETE /api/posts/:id
router.delete('/:id', async (req, res, next) => {
    try {
        if (!store.isValidId(req.params.id)) return invalidId(res, 'post');
        const post = await store.posts.remove(req.params.id);
        if (!post) return errorResponse(res, 404, 'NOT_FOUND', 'Post not found');
        res.status(200).json({ success: true, data: post, message: 'Post deleted successfully' });
    } catch (err) { next(err); }
});

module.exports = router;
