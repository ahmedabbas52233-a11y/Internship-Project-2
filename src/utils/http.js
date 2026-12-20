// src/utils/http.js
// Small helpers shared by the routes.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function errorResponse(res, status, code, message, errors = null) {
    const payload = { success: false, error: { code, message } };
    if (errors) payload.error.errors = errors;
    return res.status(status).json(payload);
}

function invalidId(res, what) {
    const message = `Invalid ${what} ID format`;
    return errorResponse(res, 400, 'VALIDATION_ERROR', message, [{ field: 'id', message }]);
}

// Duplicate keys and Mongoose validation errors become 409 and 400 answers.
// Returns true when the error was handled.
function handleDataError(err, res) {
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || { email: '' })[0];
        errorResponse(res, 409, 'CONFLICT', `${field === 'email' ? 'Email' : field} already exists`);
        return true;
    }
    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map(e => ({ field: e.path, message: e.message }));
        errorResponse(res, 400, 'VALIDATION_ERROR', 'Validation failed', errors);
        return true;
    }
    return false;
}

function pagination(query) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(query.limit, 10) || 10));
    return { page, limit, skip: (page - 1) * limit };
}

module.exports = { EMAIL, errorResponse, invalidId, handleDataError, pagination };
