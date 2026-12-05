// utils/asyncHandler.js
// Wraps async route handlers so that a rejected promise is forwarded to
// Express's error handler instead of crashing the process. Without this,
// every `await` in a controller would need its own try/catch.

function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
