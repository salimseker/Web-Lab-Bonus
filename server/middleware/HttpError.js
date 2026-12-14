// An error that knows which HTTP status the client should receive.
// Example: throw new HttpError(404, 'Course not found');
export default class HttpError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}
