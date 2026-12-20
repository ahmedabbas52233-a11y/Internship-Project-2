// src/middleware/errorHandler.js
// Last-resort handler: answers in the same { success, error: { code, message } } shape as the routes.
const errorHandler = (err, req, res, next) => {
    if (process.env.NODE_ENV !== 'test') console.error(err.stack);

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map(e => ({ field: e.path, message: e.message }));
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Validation failed', errors } });
    }

    // Duplicate key (MongoDB, or the in-memory store)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || { value: '' })[0];
        return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: `${field} already exists` } });
    }

    // Invalid ObjectId
    if (err.name === 'CastError') {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: `Invalid ${err.path}: ${err.value}` } });
    }

    // Malformed JSON body
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON' } });
    }

    const status = err.status || 500;
    res.status(status).json({
        success: false,
        error: {
            code: status === 500 ? 'INTERNAL_ERROR' : err.code || 'ERROR',
            message: status === 500 ? 'Something went wrong on our end' : err.message,
            ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
        }
    });
};

module.exports = errorHandler;
