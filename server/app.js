import express from 'express';
import errorHandler from './middleware/errorHandler.js';
import notFound from './middleware/notFound.js';
import coursesRouter from './routes/courses.js';
import tasksRouter from './routes/tasks.js';

// This file only builds the Express app. It does not open a port:
// that is the job of server.js.
const app = express();

// Parse JSON request bodies into req.body.
app.use(express.json());

app.use('/api/courses', coursesRouter);
app.use('/api/tasks', tasksRouter);

// These two must stay last: first the 404 for unknown URLs, then the
// error handler that receives every error thrown above it.
app.use(notFound);
app.use(errorHandler);

export default app;
