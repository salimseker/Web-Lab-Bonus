# Study Tracker

A small application for organising study work: courses and their tasks.

- **client/**: React application, served by nginx
- **server/**: REST API with Express 5 and Mongoose
- **database**: MongoDB

All three run together with one Docker Compose command.

## Running the whole stack with Docker Compose

You only need Docker with the Compose plugin (`docker compose version` should work).

```bash
git clone https://github.com/salimseker/Web-Lab-Bonus.git
cd Web-Lab-Bonus
cp .env.example .env              # then change the password in .env
docker compose up -d --build
docker compose exec api node seed.js   # optional: example courses and tasks
```

Then open **http://localhost:8080** (or the port you set as `HTTP_PORT`).

The `.env` file in the project root holds every setting of the stack. `compose.yaml` only reads it, so no password is written in a committed file.

| Variable | What it is | Example |
| --- | --- | --- |
| `HTTP_PORT` | Port on your computer where nginx is published | `8080` |
| `MONGO_ROOT_USERNAME` | MongoDB user, created on the first start | `admin` |
| `MONGO_ROOT_PASSWORD` | Its password. Use only letters and digits, because it is placed inside the connection string | `changeme123` |
| `MONGO_DB_NAME` | Database the API uses (optional) | `study_tracker` |

If a required variable is missing, Compose stops with a message such as `required variable MONGO_ROOT_USERNAME is missing a value`.

What happens on `docker compose up`:

1. `mongo` starts. Its healthcheck pings the database every 10 seconds.
2. `api` starts only when `mongo` is healthy. If MongoDB is still not reachable, the API exits with code 1 and Docker starts it again (`restart: unless-stopped`) until it connects.
3. `nginx` serves the React app and forwards every `/api/...` request to `api:3000`.

Only nginx publishes a port. The API and the database are reachable only inside the Compose network.

Useful commands:

```bash
docker compose ps              # state of the three services
docker compose logs -f api     # API logs
docker compose down            # stop and remove the containers, keep the data
docker compose down -v         # also delete the database volume (all data)
```

Notes:

- The MongoDB user is created only the first time, when the `mongo-data` volume is empty. If you change the user or password in `.env` later, the old user still exists in the volume and the API cannot log in. Run `docker compose down -v` once to start with an empty database.
- If port 8080 is already used on your computer, choose another `HTTP_PORT` in `.env` (I use 8088).

## Development without Docker Compose

In development the API and the client run directly with Node (version 24 or newer), so changes are visible at once.

### Database

The API needs a MongoDB database. For development I run one in a single container, reachable only from my own computer:

```bash
docker run -d --name study-tracker-dev-db -p 127.0.0.1:27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=dev \
  -e MONGO_INITDB_ROOT_PASSWORD=choose-a-password \
  mongo:8
```

### Server (port 3000)

```bash
cd server
npm install
cp .env.example .env    # write the same user and password into MONGODB_URI
npm run seed            # optional: example data, safe to run again
npm run dev             # http://localhost:3000, restarts when a file changes
```

### Client (port 5173)

In a second terminal:

```bash
cd client
npm install
npm run dev             # http://localhost:5173
```

The client always calls relative URLs such as `/api/tasks`, never `http://localhost:3000`. In development the **Vite proxy** (`client/vite.config.js`) forwards every `/api` request to the API on port 3000. In the Compose stack nginx does the same job. So the same client code works in both setups, and the browser never makes a cross-origin request, which means CORS is not needed.

### Configuration of the server

`server/config.js` is the only server file that reads `process.env` (apart from `seed.js`, which is a separate script). If a required variable is missing, the server prints its name and exits with code 1.

| Variable | Required | Default |
| --- | --- | --- |
| `MONGODB_URI` | yes | |
| `PORT` | no | `3000` |
| `NODE_ENV` | no | `development` |

In development the variables are loaded with Node's own `--env-file` option (see the `dev` script). I chose it over `dotenv` because it needs no extra package and no code in the application. It also means the server does not need a `.env` file in a container, where Docker Compose supplies the variables.

## API endpoints

Every error has the same JSON shape: `{ "error": { "status", "message", "details" } }`.

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/courses` | All courses, sorted by name |
| GET | `/api/courses/:id` | One course |
| POST | `/api/courses` | Create a course (`name`, `code`) |
| PATCH | `/api/courses/:id` | Change `name` and/or `code` |
| DELETE | `/api/courses/:id` | Delete a course; `409` if it still has tasks |
| GET | `/api/tasks` | Tasks, newest first. Query: `status`, `course`, `page` (default 1), `limit` (default 10, max 50). Answer: `{ items, page, limit, total }` |
| GET | `/api/tasks/:id` | One task |
| POST | `/api/tasks` | Create a task (`title`, `course`, optional `status` and `dueDate`); `404` if the course does not exist |
| PATCH | `/api/tasks/:id` | Change `title`, `status` and/or `dueDate` |
| DELETE | `/api/tasks/:id` | Delete a task |

A task's `status` is one of `todo`, `doing`, `done`. In a task answer, `course` is the course's `id`, `name` and `code`.

## File organization

```
.
├─ compose.yaml          the three services: nginx, api, mongo
├─ .env.example          settings of the stack (copy to .env)
├─ server/
│  ├─ config.js          reads and checks the environment variables
│  ├─ app.js             builds the Express app: JSON body, routers, 404, errors
│  ├─ server.js          connects to MongoDB, then starts listening
│  ├─ seed.js            example data, safe to run again
│  ├─ models/            Course, Task and their shared toJSON transform
│  ├─ routes/            one router per resource, plus helpers
│  ├─ middleware/        HttpError, notFound, errorHandler
│  ├─ Dockerfile
│  └─ .env.example       settings for development without Docker
└─ client/
   ├─ src/api/           the only place that calls fetch
   ├─ src/pages/         TasksPage, CoursePage, NotFoundPage
   ├─ src/components/    forms, lists, filters, pagination
   ├─ src/hooks/         useTasks: loading and changing a task list
   ├─ vite.config.js     dev server and its /api proxy
   ├─ nginx.conf         serves the app and proxies /api/ to the API
   └─ Dockerfile         multi-stage: build with Node, serve with nginx
```

### Configuration files

- **`server/config.js`**: the only place in the server that reads `process.env`. It checks that `MONGODB_URI` exists and that `PORT` is a number from 1 to 65535, then exports one frozen object (`port`, `nodeEnv`, `mongodbUri`). Other files import this object, so a wrong setting stops the server at startup instead of failing later.
- **`compose.yaml`**: builds the `client` and `server` images, runs `mongo` with a user and a named volume (`mongo-data`), and builds the API's `MONGODB_URI` from the values in `.env`.
- **`client/nginx.conf`**: `try_files $uri /index.html` sends `index.html` for paths like `/courses/123`, so React Router can show the page after a refresh. `/api/` requests go to `http://api:3000` with the `/api` prefix kept, and the `Host`, `X-Real-IP`, `X-Forwarded-For` and `X-Forwarded-Proto` headers set.
- **`client/vite.config.js`**: development only. It forwards `/api` to `http://localhost:3000`.

### Routers

Each router uses paths relative to where it is mounted in `app.js`, for example `router.get('/:id')` inside the courses router answers `/api/courses/:id`.

- **`routes/courses.js`** (mounted at `/api/courses`): list, read, create, update and delete courses. Updates load the document, change it and call `save()`, so the schema validators run. Deleting a course that still has tasks is refused with `409`.
- **`routes/tasks.js`** (mounted at `/api/tasks`): the same five operations for tasks. The list supports filters and pagination and fills in the course's name and code with `populate`. A new task must point to an existing course.
- **`routes/taskQuery.js`**: reads and checks the query string of the task list (`status`, `course`, `page`, `limit`). A bad value gives `400` with the name of the field.
- **`routes/pickFields.js`**: copies only the allowed fields from the request body, so a client cannot set fields like `id` or `createdAt`.

### Middleware

- **`middleware/HttpError.js`**: an `Error` with a `status` and an optional `details` list. Routes throw it, for example `new HttpError(404, 'Course not found')`.
- **`middleware/notFound.js`**: registered after the routers. Any request no router answered becomes a `404` `HttpError`.
- **`middleware/errorHandler.js`**: registered last. It turns every error into the same JSON shape: `HttpError` keeps its status, a Mongoose validation error becomes `400` with one detail per field, a bad id `400`, a duplicate course code `409`, malformed JSON `400`. Anything unexpected becomes `500` with a general message; the real error is only written to the server log, never sent to the client.
