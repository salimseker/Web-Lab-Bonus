# Study Tracker

A small application for organising study work: courses and their tasks.

- **client/**: React application, served by nginx
- **server/**: REST API with Express 5 and Mongoose
- **database**: MongoDB

The three parts will run together with Docker Compose.

> Work in progress: setup instructions will be added as the parts are finished.

## Configuration

`server/config.js` is the only server file that reads `process.env`. If a required variable is missing, the server prints its name and exits with code 1.

| Variable | Required | Default |
| --- | --- | --- |
| `MONGODB_URI` | yes | |
| `PORT` | no | `3000` |
| `NODE_ENV` | no | `development` |

In development the variables are loaded with Node's own `--env-file` option (see the `dev` script). I chose it over `dotenv` because it needs no extra package and no code in the application. It also means the server does not need a `.env` file in a container, where Docker Compose supplies the variables.
