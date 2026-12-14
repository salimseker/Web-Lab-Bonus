import { Router } from 'express';
import HttpError from '../middleware/HttpError.js';
import Course from '../models/Course.js';
import Task from '../models/Task.js';
import pickFields from './pickFields.js';

// Mounted in app.js under /api/courses, so the paths here are relative.
// There is no try/catch: Express 5 passes every error to the error handler.
const router = Router();

const COURSE_FIELDS = ['name', 'code'];

async function findCourse(id) {
  const course = await Course.findById(id);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }
  return course;
}

router.get('/', async (req, res) => {
  const courses = await Course.find().sort({ name: 1 });
  res.json(courses);
});

router.get('/:id', async (req, res) => {
  const course = await findCourse(req.params.id);
  res.json(course);
});

router.post('/', async (req, res) => {
  const course = await Course.create(pickFields(req.body, COURSE_FIELDS));
  res.status(201).json(course);
});

router.patch('/:id', async (req, res) => {
  const course = await findCourse(req.params.id);
  course.set(pickFields(req.body, COURSE_FIELDS));
  // save() runs the schema validators; findByIdAndUpdate() skips them by default.
  await course.save();
  res.json(course);
});

router.delete('/:id', async (req, res) => {
  const course = await findCourse(req.params.id);
  const hasTasks = await Task.exists({ course: course._id });
  if (hasTasks) {
    throw new HttpError(409, 'This course still has tasks. Delete its tasks first.');
  }
  await course.deleteOne();
  res.status(204).end();
});

export default router;
