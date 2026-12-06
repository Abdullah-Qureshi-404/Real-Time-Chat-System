# Real-Time Chat System

A one-to-one chat app with live messages.

- **backend/** – Node.js, Express 5, TypeScript, MongoDB (Mongoose), Socket.IO. See [backend/README.md](backend/README.md).
- **frontend/** – React 19, TypeScript, Vite, Socket.IO client. See [frontend/README.md](frontend/README.md).

## 1. What you need

| Tool | Version | Check with |
|---|---|---|
| Node.js | 20.19 or newer | `node -v` |
| npm | comes with Node | `npm -v` |
| MongoDB | any recent version (only to **run** the app, not for tests) | see step 3 |

## 2. Install everything

From the project root:

```bash
npm run setup
```

This runs `npm install` in `backend/` and `frontend/`.

## 3. Start MongoDB

Pick one:

- **Local (macOS, Homebrew):**
  ```bash
  brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community
  ```
- **Docker:**
  ```bash
  docker run -d --name chat-mongo -p 27017:27017 mongo:7
  ```
- **MongoDB Atlas (free cloud database):** create a cluster at mongodb.com/atlas and copy its connection string.

## 4. Create the settings files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Then open `backend/.env` and set:

- `MONGO_URI` – your MongoDB address (the default works for local MongoDB and Docker).
- `JWT_SECRET` – any long random text, for example the output of `openssl rand -hex 32`.

## 5. Run the app

Use two terminals:

```bash
cd backend && npm run dev
```

```bash
cd frontend && npm run dev
```

Open http://localhost:5173. To see live messages, sign up two users in two browser windows (one normal, one private) and chat between them.

## 6. Run the tests

From the project root:

```bash
npm test
```

This runs every backend test and then every frontend test with **Jest**. You don't need MongoDB, a `.env` file or a running server for this:

- Backend tests start the real API and Socket.IO server inside Jest with a temporary in-memory MongoDB. The first run downloads MongoDB once (about 100 MB, needs internet).
- Frontend tests render the React app in a simulated browser with the API and socket mocked.

Run one side only with `cd backend && npm test` or `cd frontend && npm test`.

| Suite | Files | What is covered |
|---|---|---|
| Backend (68 tests) | `backend/tests/<module>/` | sign up, log in, tokens, people list, chats, messages, paging, privacy, real-time events, rate limits, error answers, env checks, database indexes |
| Frontend (64 tests) | `frontend/tests/<module>/` | log in/sign up/log out, chat list, search, new chats, unread badges, sending, retry, paging, live updates, reconnect, error banner, accessible names, API client, date/name helpers |

Tests are grouped in one folder per module. Each test name starts with an ID such as `BE-AUTH-001` or `FE-MSG-006`, and has a comment explaining its purpose, test data and expected result.

## Troubleshooting

- **`Missing required environment variable`** – create `backend/.env` (step 4).
- **`Database connection failed`** – MongoDB isn't running or `MONGO_URI` is wrong (step 3).
- **Port already in use** – change `PORT` in `backend/.env`, and set the same port in `VITE_API_URL` in `frontend/.env`.
- **Frontend shows "Can't reach the server"** – start the backend and check `VITE_API_URL`.
- **First backend test run times out** – the MongoDB download was slow; run `npm test` again.
