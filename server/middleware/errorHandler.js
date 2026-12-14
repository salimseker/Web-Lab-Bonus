import { STATUS_CODES } from 'node:http';
import HttpError from './HttpError.js';

const DUPLICATE_KEY_CODE = 11000;

// Mongoose collects one error per failed field in err.errors.
function getFailedFields(err) {
  return Object.entries(err.errors).map(([field, fieldError]) => ({
    field,
    // A CastError message is written for developers, so we use our own text.
    message: fieldError.name === 'CastError' ? 'Invalid value' : fieldError.message,
  }));
}

function getDuplicateFields(err) {
  return Object.keys(err.keyValue ?? {}).map((field) => ({
    field,
    message: 'This value is already used',
  }));
}

// Translates any error into an HttpError.
function toHttpError(err) {
  if (err instanceof HttpError) {
    return err;
  }
  if (err?.name === 'ValidationError') {
    return new HttpError(400, 'Validation failed', getFailedFields(err));
  }
  if (err?.name === 'CastError') {
    return new HttpError(400, 'Invalid id');
  }
  if (err?.code === DUPLICATE_KEY_CODE) {
    return new HttpError(409, 'Duplicate value', getDuplicateFields(err));
  }
  if (err?.type === 'entity.parse.failed') {
    return new HttpError(400, 'Invalid JSON');
  }
  // Other request errors found by Express itself, for example 413 (body too large).
  if (err?.status >= 400 && err.status < 500) {
    return new HttpError(err.status, STATUS_CODES[err.status] ?? 'Bad Request');
  }
  return new HttpError(500, 'Internal server error');
}

// Express recognises an error handler by its four parameters.
export default function errorHandler(err, req, res, next) {
  // The response has already started, so we cannot send our JSON anymore.
  if (res.headersSent) {
    return next(err);
  }

  const { status, message, details } = toHttpError(err);

  // The client gets a generic message for a 500, the full error stays here.
  if (status >= 500) {
    console.error(`${req.method} ${req.originalUrl} failed:`, err);
  }

  res.status(status).json({ error: { status, message, details } });
}
