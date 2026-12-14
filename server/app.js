import express from 'express';

// This file only builds the Express app. It does not open a port:
// that is the job of server.js.
const app = express();

// Parse JSON request bodies into req.body.
app.use(express.json());

export default app;
