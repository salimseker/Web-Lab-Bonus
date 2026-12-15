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

## Development without Docker Compose

The API needs a MongoDB database. For development I run one in a single container, reachable only from my own computer:

```bash
docker run -d --name study-tracker-dev-db -p 127.0.0.1:27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=dev \
  -e MONGO_INITDB_ROOT_PASSWORD=choose-a-password \
  mongo:8
```

Then start the server:

```bash
cd server
npm install
cp .env.example .env    # write the same user and password into MONGODB_URI
npm run seed            # optional: example data, safe to run again
npm run dev             # http://localhost:3000
```
