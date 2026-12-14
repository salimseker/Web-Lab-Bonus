// The only file of the server that reads process.env.
// It checks the values once, when the server starts.

const REQUIRED_VARIABLES = ['MONGODB_URI'];
const DEFAULT_PORT = '3000';
const DEFAULT_NODE_ENV = 'development';
const MAX_PORT = 65535;

function stopWithError(message) {
  console.error(`Configuration error: ${message}`);
  process.exit(1);
}

const missing = REQUIRED_VARIABLES.filter((name) => !process.env[name]);
if (missing.length > 0) {
  stopWithError(`missing environment variable(s): ${missing.join(', ')}`);
}

// Environment variables are always strings, so the port must be converted.
const port = Number(process.env.PORT || DEFAULT_PORT);
if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
  stopWithError(`PORT must be a whole number between 1 and ${MAX_PORT}`);
}

const config = Object.freeze({
  port,
  nodeEnv: process.env.NODE_ENV || DEFAULT_NODE_ENV,
  mongodbUri: process.env.MONGODB_URI,
});

export default config;
