// utils/apiError.js
// A small subclass of Error that carries an HTTP status code and optional
// structured "details" for validation errors. The centralized error handler
// in app.js uses these fields to build a clean JSON response.

class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

module.exports = ApiError;
