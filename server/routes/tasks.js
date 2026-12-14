import { Router } from 'express';
import HttpError from '../middleware/HttpError.js';
import Course from '../models/Course.js';
import Task from '../models/Task.js';
import pickFields from './pickFields.js';

// Mounted in app.js under /api/tasks, so the paths here are relative.
const router = Router();

const CREATE_FIELDS = ['title', 'course', 'status', 'dueDate'];
// A task stays in its course, so "course" cannot be changed later.
const UPDATE_FIELDS = ['title', 'status', 'dueDate'];

// Replaces the course id of a task with the course object (id, name, code).
const WITH_COURSE = { path: 'course', select: 'name code' };

async function findTask(id) {
  const task = await Task.findById(id).populate(WITH_COURSE);
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  return task;
}

router.get('/', async (req, res) => {
  const tasks = await Task.find().sort({ createdAt: -1 }).populate(WITH_COURSE);
  res.json(tasks);
});

router.get('/:id', async (req, res) => {
  const task = await findTask(req.params.id);
  res.json(task);
});

router.post('/', async (req, res) => {
  const task = new Task(pickFields(req.body, CREATE_FIELDS));
  // Check the fields first: a missing or malformed course id is a 400.
  await task.validate();

  // "ref" does not check that the course exists, so we must do it.
  const courseExists = await Course.exists({ _id: task.course });
  if (!courseExists) {
    throw new HttpError(404, 'Course not found: a task must belong to an existing course');
  }

  await task.save();
  await task.populate(WITH_COURSE);
  res.status(201).json(task);
});

router.patch('/:id', async (req, res) => {
  const task = await findTask(req.params.id);
  task.set(pickFields(req.body, UPDATE_FIELDS));
  await task.save();
  res.json(task);
});

router.delete('/:id', async (req, res) => {
  const task = await findTask(req.params.id);
  await task.deleteOne();
  res.status(204).end();
});

export default router;
