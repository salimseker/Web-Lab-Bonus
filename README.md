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

`server/config.js` is the only server file that reads `process.env`. `server.js` and `seed.js` both import their settings from it. If a required variable is missing, the server prints its name and exits with code 1.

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

## Testing evidence

Everything below is real output from my terminal, with the stack started by `docker compose up -d --build` and seeded with `docker compose exec api node seed.js`. My `.env` uses `HTTP_PORT=8088`, because port 8080 is used by another project on my computer.

For the error answers I print only the status line and the JSON body (`sed -n '1p;$p'`), so the other headers do not fill the page.

### 1. Published ports

```
$ docker compose ps
NAME                    IMAGE                 COMMAND                  SERVICE   CREATED         STATUS                   PORTS
study-tracker-api-1     study-tracker-api     "docker-entrypoint.s…"   api       9 seconds ago   Up 3 seconds             3000/tcp
study-tracker-mongo-1   mongo:8.0.40          "docker-entrypoint.s…"   mongo     9 seconds ago   Up 8 seconds (healthy)   27017/tcp
study-tracker-nginx-1   study-tracker-nginx   "/docker-entrypoint.…"   nginx     9 seconds ago   Up 3 seconds             0.0.0.0:8088->80/tcp, [::]:8088->80/tcp
```

Only nginx has a `0.0.0.0:...->` mapping. `3000/tcp` and `27017/tcp` are only the ports inside the Compose network, not published on my computer.

### 2. Every error of the error table

Malformed JSON:

```
$ curl -si -X POST http://localhost:8088/api/courses -H 'Content-Type: application/json' -d '{"name": "Broken"' | sed -n '1p;$p'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid JSON","details":[]}}
```

Malformed id:

```
$ curl -si http://localhost:8088/api/courses/123 | sed -n '1p;$p'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid id","details":[]}}
```

Unknown id (correct format, but no such course):

```
$ curl -si http://localhost:8088/api/courses/000000000000000000000000 | sed -n '1p;$p'
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Course not found","details":[]}}
```

Validation failure (every failed field is listed):

```
$ curl -si -X POST http://localhost:8088/api/tasks -H 'Content-Type: application/json' -d '{"title": "", "status": "later"}' | sed -n '1p;$p'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"course","message":"Course is required"},{"field":"title","message":"Title is required"},{"field":"status","message":"Status must be one of: todo, doing, done"}]}}
```

Duplicate course code (the code is saved in upper case, so `web101` is the same as the seeded `WEB101`; the `409` comes from the unique index, error `11000`):

```
$ curl -si -X POST http://localhost:8088/api/courses -H 'Content-Type: application/json' -d '{"name": "Web Again", "code": "web101"}' | sed -n '1p;$p'
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Duplicate value","details":[{"field":"code","message":"This value is already used"}]}}
```

Deleting a course that still has tasks (`WEB101`):

```
$ curl -si -X DELETE http://localhost:8088/api/courses/6b238057ae28cabd8e165fda | sed -n '1p;$p'
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"This course still has tasks. Delete its tasks first.","details":[]}}
```

Unknown URL:

```
$ curl -si http://localhost:8088/api/nothing | sed -n '1p;$p'
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Cannot GET /api/nothing","details":[]}}
```

### 3. Task listing

Status filter (3 tasks are `doing`):

```
$ curl -s 'http://localhost:8088/api/tasks?status=doing'
{"items":[{"id":"6b238057ae28cabd8e165fe7","title":"Practice SQL joins","course":{"id":"6b238057ae28cabd8e165fe5","name":"Database Systems","code":"CMP305"},"status":"doing","createdAt":"2026-12-17T06:25:27.190Z","updatedAt":"2026-12-17T06:25:27.190Z"},{"id":"6b238057ae28cabd8e165fe2","title":"Compare two sorting algorithms","course":{"id":"6b238057ae28cabd8e165fe0","name":"Data Structures","code":"CMP201"},"status":"doing","createdAt":"2026-12-17T06:25:27.179Z","updatedAt":"2026-12-17T06:25:27.179Z"},{"id":"6b238057ae28cabd8e165fdd","title":"Build the tasks page in React","course":{"id":"6b238057ae28cabd8e165fda","name":"Web Programming","code":"WEB101"},"status":"doing","createdAt":"2026-12-17T06:25:27.168Z","updatedAt":"2026-12-17T06:25:27.168Z"}],"page":1,"limit":10,"total":3}
```

Course filter (`CMP305`, Database Systems):

```
$ curl -s 'http://localhost:8088/api/tasks?course=6b238057ae28cabd8e165fe5'
{"items":[{"id":"6b238057ae28cabd8e165fe8","title":"Prepare for the final exam","course":{"id":"6b238057ae28cabd8e165fe5","name":"Database Systems","code":"CMP305"},"status":"todo","dueDate":"2027-01-08T00:00:00.000Z","createdAt":"2026-12-17T06:25:27.193Z","updatedAt":"2026-12-17T06:25:27.193Z"},{"id":"6b238057ae28cabd8e165fe7","title":"Practice SQL joins","course":{"id":"6b238057ae28cabd8e165fe5","name":"Database Systems","code":"CMP305"},"status":"doing","createdAt":"2026-12-17T06:25:27.190Z","updatedAt":"2026-12-17T06:25:27.190Z"},{"id":"6b238057ae28cabd8e165fe6","title":"Draw the ER diagram","course":{"id":"6b238057ae28cabd8e165fe5","name":"Database Systems","code":"CMP305"},"status":"done","createdAt":"2026-12-17T06:25:27.185Z","updatedAt":"2026-12-17T06:25:27.185Z"}],"page":1,"limit":10,"total":3}
```

Page two with `limit=2` (tasks 3 and 4 of 12, newest first):

```
$ curl -s 'http://localhost:8088/api/tasks?page=2&limit=2'
{"items":[{"id":"6b238057ae28cabd8e165fe6","title":"Draw the ER diagram","course":{"id":"6b238057ae28cabd8e165fe5","name":"Database Systems","code":"CMP305"},"status":"done","createdAt":"2026-12-17T06:25:27.185Z","updatedAt":"2026-12-17T06:25:27.185Z"},{"id":"6b238057ae28cabd8e165fe4","title":"Review hash tables","course":{"id":"6b238057ae28cabd8e165fe0","name":"Data Structures","code":"CMP201"},"status":"todo","createdAt":"2026-12-17T06:25:27.182Z","updatedAt":"2026-12-17T06:25:27.182Z"}],"page":2,"limit":2,"total":12}
```

### 4. Persistence

```
$ curl -s -X POST http://localhost:8088/api/tasks -H 'Content-Type: application/json' -d '{"title": "Check that data survives docker compose down", "course": "6b238057ae28cabd8e165fe5"}'
{"id":"6b239279957f1de7cb7174d7","title":"Check that data survives docker compose down","course":{"id":"6b238057ae28cabd8e165fe5","name":"Database Systems","code":"CMP305"},"status":"todo","createdAt":"2026-12-17T07:42:49.960Z","updatedAt":"2026-12-17T07:42:49.960Z"}

$ docker compose down
 Container study-tracker-nginx-1 Removed
 Container study-tracker-api-1 Removed
 Container study-tracker-mongo-1 Removed
 Network study-tracker_default Removed

$ docker compose up -d
 Container study-tracker-mongo-1 Healthy
 Container study-tracker-api-1 Started
 Container study-tracker-nginx-1 Started

$ curl -si http://localhost:8088/api/tasks/6b239279957f1de7cb7174d7 | sed -n '1p;$p'
HTTP/1.1 200 OK
{"id":"6b239279957f1de7cb7174d7","title":"Check that data survives docker compose down","course":{"id":"6b238057ae28cabd8e165fe5","name":"Database Systems","code":"CMP305"},"status":"todo","createdAt":"2026-12-17T07:42:49.960Z","updatedAt":"2026-12-17T07:42:49.960Z"}
```

(For `down` and `up -d` I kept only the last line for each container; the other lines were the `Stopping`, `Creating` and `Starting` steps.)

The containers were removed, but the task is still there because it is stored in the named volume `mongo-data`. `docker compose down -v` would also have deleted that volume, so the database, with every course and task, would have been gone.

### 5. Refreshing the browser on a course page

In the Compose stack I opened `http://localhost:8088/courses/6b238057ae28cabd8e165fe5` and pressed refresh. The page showed "CMP305: Database Systems" with its 4 tasks again, and the browser console had no errors. nginx has no file with this path, so `try_files` sends `index.html`, and React Router reads `/courses/:id` from the address and loads the course:

```
$ curl -si http://localhost:8088/courses/6b238057ae28cabd8e165fda | sed -n '1p;/<title>/p;/id="root"/p'
HTTP/1.1 200 OK
    <title>Study Tracker</title>
    <div id="root"></div>
```

### 6. A deliberate failure: the API is stopped

```
$ docker compose stop api
 Container study-tracker-api-1 Stopped

$ curl -si http://localhost:8088/api/tasks | sed -n '1p;/<title>/p'
HTTP/1.1 502 Bad Gateway
<head><title>502 Bad Gateway</title></head>

$ docker compose start api
 Container study-tracker-mongo-1 Healthy
 Container study-tracker-api-1 Started

$ curl -si http://localhost:8088/api/tasks | sed -n '1p'
HTTP/1.1 200 OK
```

`502 Bad Gateway` means that nginx, which works as a gateway in front of the API, got no answer from the server behind it. nginx itself was running and answered, but it could not pass the request on. Its log says why: `api could not be resolved (3: Host not found)`. A stopped container has no address in Docker's DNS. This answer is HTML, because it comes from nginx, not from our API. The client still shows a message (`Request failed with status 502`), because `src/api/request.js` does not expect every answer to be JSON. As soon as the API started again, the same request returned `200`, without restarting nginx.

### 7. The database requires authentication

```
$ docker compose exec mongo mongosh --quiet study_tracker --eval 'db.tasks.countDocuments()'
MongoServerError: Command aggregate requires authentication

$ docker compose exec mongo sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin study_tracker --eval "db.tasks.countDocuments()"'
13
```

Without a user the command is refused. With the user from `.env` it returns 13: the 12 seeded tasks plus the task from the persistence test. I read the password from the container's environment, so it is not written in this README or in my shell history.

## Reasoning questions

**1. Why are `app.js` and `server.js` separate files?**
`app.js` only builds the Express application: middleware, routers and error handlers. `server.js` does the work that touches the outside world: it connects to MongoDB and calls `listen` on a port. Because of this split, the app can be imported without opening a port or a database connection, for example in tests, which can send requests to the app directly. It also keeps each file small with one job, so starting the server and describing the routes are not mixed.

**2. Why must the error-handling middleware be registered last?**
Express runs middleware in the order it is registered. When a route throws, Express skips the normal middleware and looks for the next error handler (the one with four parameters) after that point. If the error handler were registered before the routers, no error handler would come after them. Errors would go to Express's default handler, which sends an HTML page instead of our JSON shape, and a `500` in development would even show the stack trace. The not-found middleware must also come after the routers, or it would answer `404` for every request.

**3. Why does refreshing on `/courses/:id` give `404` when the server only serves files, and how does `try_files` fix it?**
`/courses/123` is not a file. It is a route that only React Router knows about, inside the JavaScript that runs in the browser. When I click a link the browser does not ask the server, React only changes the page. On refresh, though, the browser asks the server for `/courses/123`, and a plain file server finds no such file and answers `404`. `try_files $uri /index.html` tells nginx to send the file if it exists (like `/assets/index-....js`), and otherwise `index.html`. Then the React app starts, reads the address and shows the course page.

**4. Why does the API connect to `mongo:27017`, and why would `localhost:27017` fail?**
Every container has its own network namespace, so `localhost` inside the API container means the API container itself, and no database runs there. Compose puts the services in one network and Docker's DNS gives each service name an address. So `mongo` is the name of the database container. In my test the API tried to reach `mongo` while that container was stopped, and it got `getaddrinfo ENOTFOUND mongo`, which shows the name only works when the service is running in the same network.

**5. Why must the database have no published port, and why is a host firewall not reliable protection?**
The only program that needs the database is the API, and it reaches it inside the Compose network. A published port would let anyone who can reach the computer try to log in or attack MongoDB directly, so not publishing it removes this risk completely. A firewall such as `ufw` is not reliable here because Docker writes its own `iptables` rules for published ports. Those rules handle the traffic before the firewall's normal input rules see it, so a port Docker publishes can be open from outside even when `ufw` says it is blocked.

**6. Serving the React build from Express or from nginx?**
With Express, the API also sends the built files (`express.static` plus a fallback to `index.html`). There is only one container and one process, which is simple, but the Node process also spends its time on static files. nginx is made for serving files and for proxying, so it is faster for this job and handles caching and many connections well, and the API only handles API requests. nginx also lets me restart or replace the API without the website disappearing (it showed `502` only for `/api`). I would use Express for a small project or a quick prototype with one service, and nginx for a project that is deployed for real users or has more than one service, like this one.

**7. What is the difference between `docker compose down` and `docker compose down -v`?**
`docker compose down` stops and removes the containers and the network, but keeps named volumes, so the data in `mongo-data` is still there at the next `up` (see the persistence evidence). `docker compose down -v` also removes the named volumes, so the database is deleted and starts empty next time. I used `down -v` once on purpose, when I changed the MongoDB password, because the user is only created when the volume is empty.

## Self-study notes

**Waiting for MongoDB in Compose.**
A `healthcheck` is a command Docker runs inside a container again and again. Mine runs `mongosh --eval "db.adminCommand('ping').ok"` every 10 seconds, and when it succeeds the container is `healthy`. `depends_on` with `condition: service_healthy` makes Compose wait for that before it starts the API. This only helps at startup, though. If Mongo restarts later, or the API is started alone, it does not wait. So I also used the retry approach: when the API cannot connect within 5 seconds it exits with code 1, and `restart: unless-stopped` makes Docker start it again until it connects. I used both, and I chose a restart over a retry loop in my code because it keeps `server.js` simple.

**Pagination with Mongoose.**
`skip((page - 1) * limit)` jumps over the earlier pages and `limit(limit)` takes one page. Without `sort` MongoDB does not promise any order, so pages could overlap. I sort by `createdAt` and then by `_id`, so two tasks with the same time still have a fixed order. `countDocuments(filter)` with the same filter gives `total`, so the client can show "page 2 of 3". I run it at the same time as the query with `Promise.all`. `limit` needs a maximum (50 here), because otherwise one request like `?limit=1000000` could make the database and the server read and send the whole collection. `skip` also gets slower on very large collections, because the database still walks over the skipped documents.

**Compose environment handling.**
`environment:` sets variables in a container one by one, in `compose.yaml`. `env_file:` reads a file and puts every variable from it into the container. `${VARIABLE}` interpolation is different: Compose itself reads the root `.env` (or the shell) and replaces `${...}` in `compose.yaml` before it starts anything, and the `.env` file is not given to the containers. I used interpolation inside `environment:`. This way each container gets only the variables it needs: Mongo gets its user and password, and the API gets one ready `MONGODB_URI`. With `${NAME:?message}`, Compose stops with a clear message when a value is missing.

## Challenges

- **nginx kept an old address for the API.** nginx looks up `api` only once when it starts. During testing I recreated the API container, it got a new IP address, and nginx kept answering `502` until I restarted it. nginx also refused to start at all when the API did not exist yet (`host not found in upstream "api"`). I fixed both with `resolver 127.0.0.11 valid=10s` (Docker's DNS) and a variable in `proxy_pass`, so nginx looks the name up again. I tested it: after the fix a recreated API answered `200` without touching nginx.
- **Changing the password did not work.** I changed `MONGO_ROOT_PASSWORD` in `.env` after the first start, and the API kept restarting with `Authentication failed`. The reason is that the official mongo image creates the user only when the data volume is empty. `docker compose down -v` fixed it, and I added a note to the setup section.
- **The API started before the database was reachable.** Without help, the API stopped with `getaddrinfo ENOTFOUND mongo`. The healthcheck with `depends_on` fixed the normal start, and the restart policy covers the other cases. In my test the API failed 4 times while Mongo was stopped and then connected by itself when Mongo came back.
- **A wrong error message for an empty course.** When no course was chosen in the task form, the client sent `course: ""`. Mongoose could not turn `""` into an id, so the message was `Invalid value` instead of `Course is required`. Now the client sends nothing for an empty field, and the user sees the right message.
- **Port 8080 was already in use** by another project on my computer. Instead of changing `compose.yaml`, I made the port a setting (`HTTP_PORT`) in `.env`.
- **A known limitation.** Creating a task checks that the course exists, and deleting a course checks that it has no tasks, but these are two separate database steps. If one person deletes an empty course at the same moment another person adds the first task to it, the task could end up pointing to a missing course. Fixing this fully would need a MongoDB transaction, which needs a replica set. For a small study tracker I accepted the risk and wrote it down here.
