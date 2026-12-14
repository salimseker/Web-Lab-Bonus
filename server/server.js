import mongoose from 'mongoose';
import config from './config.js';
import app from './app.js';
import Course from './models/Course.js';

const DATABASE_TIMEOUT_MS = 5000;

function stopWithError(message, error) {
  console.error(`${message}: ${error.message}`);
  process.exit(1);
}

async function connectToDatabase() {
  try {
    await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: DATABASE_TIMEOUT_MS,
    });
    // Wait for the unique index on "code", so no duplicate can slip in.
    await Course.init();
    console.log('Connected to MongoDB');
  } catch (error) {
    stopWithError('Could not connect to MongoDB', error);
  }
}

function startListening() {
  app.listen(config.port, '0.0.0.0', (error) => {
    if (error) {
      stopWithError('Could not start the server', error);
    }
    console.log(`Study Tracker API is listening on port ${config.port} (${config.nodeEnv})`);
  });
}

// The database comes first: without it the API cannot answer anything.
await connectToDatabase();
startListening();
