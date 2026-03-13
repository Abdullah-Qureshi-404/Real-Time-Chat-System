# Chat Management System - Backend

Node.js + Express + TypeScript backend for authentication, chat management, message APIs, and Socket.IO real-time communication.

## Tech Stack

- Node.js
- Express
- TypeScript
- MongoDB + Mongoose
- Socket.IO
- Redis (optional)
- JSON Web Token (JWT)
- express-validator

## Key Features

- User signup and login with JWT
- Protected routes with token-based auth
- Create and fetch one-to-one chats
- Send and fetch chat messages
- Real-time message delivery using Socket.IO
- Notification emission for chat participants
- Request validation with express-validator
- Redis optional mode with in-memory fallback

## Project Structure

```text
src/
  config/
    db.ts
    redis.ts
  controller/
    authController.ts
    chatController.ts
    messageController.ts
  middlewares/
    authMiddleware.ts
    validateRequest.ts
  models/
    userModel.ts
    chatModel.ts
    messageModel.ts
  routes/
    auth.ts
    chatRoutes.ts
    messageRoutes.ts
  validators/
    authValidator.ts
    chatValidator.ts
    messageValidator.ts
  server.ts
```

## Environment Variables

Create a .env file in backend root:

```env
JWT_SECRET=your_secret
PORT=3000
MONGO_URI=mongodb://localhost:27017/User
REDIS_URL=redis://127.0.0.1:6379
```

Notes:
- If port 3000 is occupied, change PORT to any free port (for example 5000).
- REDIS_URL is optional. If Redis is unavailable, backend uses in-memory fallback.

## Install and Run

```bash
npm install
npm run dev
```

Production build and start:

```bash
npm run build
npm run start
```

## Authentication

Protected routes require:

```http
Authorization: Bearer <token>
```

## REST API

Base URL: http://localhost:<PORT>

### Auth Routes

- POST /api/auth/signup
- POST /api/auth/login
- GET /api/auth/users (protected)

Signup body:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "123456",
  "role": "user"
}
```

Login body:

```json
{
  "email": "john@example.com",
  "password": "123456"
}
```

### Chat Routes

- POST /api/chat (protected)
- GET /api/chat (protected)

Create chat body:

```json
{
  "userId": "<other_user_id>"
}
```

### Message Routes

- POST /api/message (protected)
- GET /api/message/:chatId (protected)

Send message body:

```json
{
  "chatId": "<chat_id>",
  "content": "Hello"
}
```

## Socket.IO Real-Time Events

Connection namespace: default

Client -> Server:
- register (userId)
- joinChat (chatId)

Server -> Client:
- messageReceived
- notification

Flow:
1. Client connects
2. Client emits register with logged-in user id
3. Client emits joinChat for active chat room
4. On message send, server emits messageReceived to room
5. Server emits notification to participant socket ids

## Redis Behavior

File: src/config/redis.ts

- Tries to connect to Redis first
- If Redis is down, falls back to in-memory map automatically
- This keeps local development running without Redis installation

## Validation and Security

- Input validation in validators folder
- Validation response middleware: validateRequest
- JWT auth middleware: protect
- Chat membership check before sending message

## Troubleshooting

### Port already in use (EADDRINUSE)

Cause: another app is using your PORT.

Fix:
1. Change PORT in .env
2. Restart backend

### Redis connection refused (ECONNREFUSED 6379)

Cause: local Redis is not running.

Fix options:
1. Start Redis service/container
2. Keep Redis stopped and use fallback mode (already implemented)

### Mongo connection failed

Check:
1. MongoDB service is running
2. MONGO_URI is correct

## Quick Real-Time Test

1. Start backend and frontend
2. Open app in two browsers (normal + incognito)
3. Login as two different users
4. Open same chat on both sides
5. Send message from user A and verify user B gets it instantly without refresh
