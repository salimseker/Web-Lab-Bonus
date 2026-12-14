import HttpError from './HttpError.js';

// Registered after all routers: a request that arrives here matched no route.
export default function notFound(req, res, next) {
  next(new HttpError(404, `Cannot ${req.method} ${req.originalUrl}`));
}
