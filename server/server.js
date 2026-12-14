import app from './app.js';

const PORT = 3000;

app.listen(PORT, '0.0.0.0', (error) => {
  if (error) {
    console.error(`Could not start the server: ${error.message}`);
    process.exit(1);
  }
  console.log(`Study Tracker API is listening on port ${PORT}`);
});
