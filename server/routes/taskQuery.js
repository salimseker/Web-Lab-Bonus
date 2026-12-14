import mongoose from 'mongoose';
import HttpError from '../middleware/HttpError.js';
import { TASK_STATUSES } from '../models/Task.js';

const DEFAULT_PAGE = 1;
const MAX_PAGE = 1_000_000;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function invalidParameter(field, message) {
  return new HttpError(400, `Invalid query parameter: ${field}`, [{ field, message }]);
}

// Query parameters are strings, so "2" must be checked and converted to 2.
function readNumber(query, field, defaultValue, max) {
  const value = query[field];
  if (value === undefined) {
    return defaultValue;
  }
  const number = Number(value);
  const hasOnlyDigits = /^\d+$/.test(value);
  if (!hasOnlyDigits || number < 1 || number > max) {
    throw invalidParameter(field, `Must be a whole number between 1 and ${max}`);
  }
  return number;
}

function readStatusFilter({ status }) {
  if (status === undefined) {
    return {};
  }
  if (!TASK_STATUSES.includes(status)) {
    throw invalidParameter('status', `Must be one of: ${TASK_STATUSES.join(', ')}`);
  }
  return { status };
}

function readCourseFilter({ course }) {
  if (course === undefined) {
    return {};
  }
  // "?course=a&course=b" arrives as an array, so the type is checked too.
  if (typeof course !== 'string' || !mongoose.isValidObjectId(course)) {
    throw invalidParameter('course', 'Must be a valid course id');
  }
  return { course };
}

// Turns the query string of GET /api/tasks into checked values.
export default function readTaskQuery(query) {
  return {
    filter: { ...readStatusFilter(query), ...readCourseFilter(query) },
    page: readNumber(query, 'page', DEFAULT_PAGE, MAX_PAGE),
    limit: readNumber(query, 'limit', DEFAULT_LIMIT, MAX_LIMIT),
  };
}
