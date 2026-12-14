import config from './config.js';
import app from './app.js';

app.listen(config.port, '0.0.0.0', (error) => {
  if (error) {
    console.error(`Could not start the server: ${error.message}`);
    process.exit(1);
  }
  console.log(`Study Tracker API is listening on port ${config.port} (${config.nodeEnv})`);
});
