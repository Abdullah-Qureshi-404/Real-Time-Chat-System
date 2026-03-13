# Chat Management System - Frontend

React + TypeScript + Vite frontend for authentication, chat listing, live messaging, and professional dashboard UI.

## Tech Stack

- React 19
- TypeScript
- Vite
- Socket.IO Client
- Tailwind CSS (base import + custom CSS layers)

## Key Features

- Signup and login screens
- JWT token persistence in localStorage
- Fetch users and start one-to-one chats
- Fetch chat list and chat messages from backend
- Send messages via API
- Receive live updates via Socket.IO events
- Responsive and presentable UI for desktop/mobile

## Project Structure

```text
src/
  components/
    Sidebar.tsx
    ChatListItem.tsx
    ChatWindow.tsx
    MessageBubble.tsx
    MessageInput.tsx
  lib/
    api.ts
    socket.ts
  types/
    chat.ts
  App.tsx
  App.css
  index.css
  main.tsx
```

## Environment Variables

Create .env in frontend root:

```env
VITE_API_URL=http://localhost:3000
```

If backend is running on another port (for example 5000), update VITE_API_URL accordingly.

## Install and Run

```bash
npm install
npm run dev
```

Build production bundle:

```bash
npm run build
npm run preview
```

## How Integration Works

### API Layer

File: src/lib/api.ts

Main methods:
- signup
- login
- getUsers
- getChats
- createChat
- getChatMessages
- sendMessage

All protected calls include Authorization: Bearer token header.

### Socket Layer

File: src/lib/socket.ts

Socket lifecycle methods:
- connectSocket
- disconnectSocket

App event handling in src/App.tsx:
- emits register with current user id
- emits joinChat with selected chat id
- listens messageReceived for live messages
- listens notification for sidebar updates

## UI Notes

- Main layout uses topbar + sidebar + chat panel
- Empty states are implemented for no chat/no message
- Message input supports Enter to send and Shift+Enter for new line
- Theme and typography are tuned in App.css and index.css

## Backend Requirements

Frontend expects backend endpoints:
- /api/auth/signup
- /api/auth/login
- /api/auth/users
- /api/chat
- /api/message

And Socket.IO running on same host as VITE_API_URL.

## Real-Time Test Guide

1. Start backend
2. Start frontend
3. Open app in two browsers (normal + incognito)
4. Login as two different users
5. Open same chat in both windows
6. Send message from one user
7. Verify second user receives message instantly without page refresh

## Troubleshooting

### Frontend dev server fails

Run:

```bash
npm install
npm run dev
```

Then check terminal error details for missing package or port conflict.

### API calls failing

Check:
1. Backend is running
2. VITE_API_URL matches backend host/port
3. Token exists in localStorage after login

### No real-time update

Check:
1. Backend Socket.IO server is running
2. Browser devtools Network tab shows active websocket
3. Both users opened the same chat room
