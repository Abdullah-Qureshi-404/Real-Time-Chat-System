# Chat backend

Node.js + Express 5 + TypeScript API with MongoDB (Mongoose) and Socket.IO for live messages.

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env`:

| Variable | Required | Meaning |
|---|---|---|
| `MONGO_URI` | yes | MongoDB address, e.g. `mongodb://localhost:27017/chat` |
| `JWT_SECRET` | yes | Long random text used to sign login tokens |
| `PORT` | no | Default `3000` |
| `CLIENT_ORIGIN` | no | Frontend URL allowed by CORS, default `http://localhost:5173` |

The server refuses to start if `MONGO_URI` or `JWT_SECRET` is missing. MongoDB must be running (see the root README).

## Commands

```bash
npm run dev        # start with auto-reload on http://localhost:3000
npm test           # run all Jest tests (no MongoDB or .env needed)
npm run typecheck  # TypeScript check
npm run build && npm start   # production build and start
```

## Tests

Jest + Supertest + Socket.IO client, with an in-memory MongoDB (`mongodb-memory-server`, downloaded on the first run).
Each test file gets its own empty database, so tests never touch your real data.

```text
tests/
  setup/               starts the in-memory MongoDB and sets test settings
  helpers/             shared code: create users, open chats, send messages, live connection
  authentication/      sign up and log in                  (BE-AUTH)
  users/               the people list                     (BE-USER)
  chats/               start a chat, my chat list          (BE-CHAT)
  messages/            send messages, history, pages       (BE-MSG)
  permissions/         login required, private chats       (BE-PERM)
  realtime/            live connection and live messages   (BE-RT)
  api/                 health check, broken requests       (BE-API)
  rate-limits/         too many log ins or messages        (BE-RATE)
  security/            expired tokens, hashed passwords    (BE-SEC)
  settings/            required .env values                (BE-ENV)
  database/            database indexes                    (BE-DB)
```

Every test file starts with a header (module, features, purpose). Every test has a comment block
(test case ID, title, test data, expected result) and `// Step` comments inside.text
tests/
  setup/            in-memory MongoDB, test env values, per-file database
  helpers.ts        create users, open chats, send messages
  auth.test.ts      sign up, log in, people list, expired tokens, password hashing
  chats.test.ts     start a chat, chat list order, database indexes
  messages.test.ts  sending, validation, duplicates (clientId), history paging, privacy
  realtime.test.ts  Socket.IO login, live delivery, other devices, outsiders get nothing
  api.test.ts       health check, 404, broken/oversized JSON, required env variables
  rateLimit.test.ts log in and send rate limits
```

## Structure

```text
src/
  config/       env.ts (validated env), db.ts
  controller/   request handlers (auth, chat, message)
  middlewares/  auth (JWT), validation, rate limits, error handler
  models/       User, Chat, Message (with indexes)
  routes/       route definitions
  services/     shared data rules (chat membership)
  validators/   express-validator rules
  socket.ts     Socket.IO setup and emit helper
  app.ts        Express app (routes and middleware)
  server.ts     entry: connects to MongoDB and starts the server
```

## REST API

Protected routes need `Authorization: Bearer <token>`.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/signup` | `{ name, email, password }` (password 8+ chars) |
| POST | `/api/auth/login` | `{ email, password }` |
| GET | `/api/auth/users` | Other users (`_id`, `name`) |
| POST | `/api/chat` | `{ userId }`, returns the existing chat for the pair or creates it |
| GET | `/api/chat` | Your chats, newest first |
| POST | `/api/message` | `{ chatId, content, clientId? }`; the same `clientId` never creates a duplicate |
| GET | `/api/message/:chatId?before=<messageId>` | 50 messages per page: `{ messages, hasMore }` |
| GET | `/health` | Health check |

Only chat participants can read or send messages in a chat. Log in/sign up (20 per 15 min) and sending (60 per min) are rate limited.

## Real-time (Socket.IO)

- Connect with the login token: `io(URL, { auth: { token } })`. Connections without a valid token are refused with `Unauthorized`.
- Each socket joins its user's room, so all of a user's tabs and devices stay in sync.
- Server → client: `messageReceived` (the saved message), sent to every participant of the chat.

Real-time delivery runs in a single process. To run several instances, add the Socket.IO Redis adapter.
