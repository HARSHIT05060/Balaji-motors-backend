const sendSuccess = (res, data = null, message = 'Success', statusCode = 200, meta = undefined) => {
  const payload = { success: true, message, data };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
};

const sendError = (res, message = 'Something went wrong', statusCode = 500, errors = undefined) => {
  const payload = { success: false, message };
  if (errors !== undefined) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
};

class AppError extends Error {
  constructor(message, statusCode = 400, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }
}

module.exports = { sendSuccess, sendError, AppError };
