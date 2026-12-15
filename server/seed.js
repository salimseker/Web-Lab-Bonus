// Inserts example courses and tasks. It can be run again and again:
// data that already exists is found first and is not inserted twice.
import mongoose from 'mongoose';
import config from './config.js';
import Course from './models/Course.js';
import Task from './models/Task.js';

const COURSES = [
  {
    name: 'Web Programming',
    code: 'WEB101',
    tasks: [
      { title: 'Read the Express routing guide', status: 'done' },
      { title: 'Write the central error handler', status: 'done' },
      { title: 'Build the tasks page in React', status: 'doing' },
      { title: 'Write the Compose file', status: 'todo', dueDate: '2026-12-17' },
      { title: 'Finish the README', status: 'todo', dueDate: '2026-12-17' },
    ],
  },
  {
    name: 'Data Structures',
    code: 'CMP201',
    tasks: [
      { title: 'Implement a linked list', status: 'done' },
      { title: 'Compare two sorting algorithms', status: 'doing' },
      { title: 'Solve the binary tree exercises', status: 'todo', dueDate: '2026-12-22' },
      { title: 'Review hash tables', status: 'todo' },
    ],
  },
  {
    name: 'Database Systems',
    code: 'CMP305',
    tasks: [
      { title: 'Draw the ER diagram', status: 'done' },
      { title: 'Practice SQL joins', status: 'doing' },
      { title: 'Prepare for the final exam', status: 'todo', dueDate: '2027-01-08' },
    ],
  },
];

// Returns the existing document, or creates it. A course is recognised by
// its code, a task by its title and course.
async function findOrCreate(Model, key, fields) {
  const existing = await Model.findOne(key);
  if (existing) {
    return { document: existing, isNew: false };
  }
  const created = await Model.create({ ...key, ...fields });
  return { document: created, isNew: true };
}

async function seedCourse({ name, code, tasks }) {
  const { document: course, isNew } = await findOrCreate(Course, { code }, { name });

  // One by one, so that the creation times keep the order of the list.
  let newTasks = 0;
  for (const { title, ...fields } of tasks) {
    const result = await findOrCreate(Task, { title, course: course._id }, fields);
    newTasks += result.isNew ? 1 : 0;
  }

  console.log(`${code}: course ${isNew ? 'added' : 'already exists'}, ${newTasks} new task(s)`);
}

try {
  await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 5000 });
  await Course.init();
  for (const course of COURSES) {
    await seedCourse(course);
  }
  console.log(`Total: ${await Course.countDocuments()} courses, ${await Task.countDocuments()} tasks`);
} catch (error) {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
