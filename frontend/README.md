# Chat frontend

React 19 + TypeScript + Vite, with Socket.IO for live messages.

## Setup

```bash
npm install
cp .env.example .env
```

`.env` has one setting, the backend address (default `http://localhost:3000`):

```env
VITE_API_URL=http://localhost:3000
```

The backend must be running to use the app (see `backend/README.md`).

## Commands

```bash
npm run dev      # start on http://localhost:5173
npm test         # run all Jest tests (no backend needed)
npm run lint     # ESLint
npm run build    # type check + production build
npm run preview  # serve the production build
```

## Tests

Jest + React Testing Library in a simulated browser (jsdom). The API (`src/lib/api.ts`) and socket (`src/lib/socket.ts`) are mocked, so tests control every server answer and live event.

```text
tests/
  setup/                     browser features jsdom lacks, CSS stub
  helpers/                   shows the app with a fake server and sample chats
  authentication/            log in, sign up, show password, log out, expired session   (FE-AUTH)
  chats/                     chat list, search, new chats, unread badges                (FE-CHAT)
  messaging/                 reading, sending, retry, older messages                    (FE-MSG)
  realtime/                  live messages, two tabs, reconnect                         (FE-RT)
  errors-and-accessibility/  error banner, names for screen readers                     (FE-UI)
  api/                       how the website talks to the backend                       (FE-API)
  shared/                    initials, avatar colors, dates and times                   (FE-UTIL)
```

Every test file starts with a header (module, features, purpose). Every test has a comment block
(test case ID, title, test data, expected result) and `// Step` comments inside.text
tests/
  renderApp.tsx       renders the app with mocked API/socket and sample chats
  setup.ts            browser features jsdom lacks (matchMedia, scrollTo)
  auth.test.tsx       log in, sign up, show password, stay logged in, log out, expired session
  chats.test.tsx      chat list, "You:" previews, search, "/" shortcut, new chats, unread badges
  messaging.test.tsx  loading, grouping, starters, Enter/Shift+Enter, retry, older messages, "New messages"
  realtime.test.tsx   live messages, multi-tab sync, new chats, reconnect, refused socket, error banner, accessible names
  api.test.ts         request URLs, tokens, errors and logout on expired session
  format.test.ts      initials, avatar colors, dates and times
```

Visual checks (phone vs desktop layout, long text wrapping, reduced motion) can't run in jsdom; check them in the browser.

## Structure

```text
src/
  components/  AuthScreen, Sidebar, ChatWindow, MessageBubble, MessageInput, Icon
  lib/         api.ts (REST), socket.ts (Socket.IO), format.ts (dates, names)
  types/       shared types
  App.tsx      app state: session, chats, messages, outbox, unread counts
```

## How it works

- Messages appear immediately when sent (marked "Sending…"); failed sends stay visible with a Retry button.
- The socket connects with the login token and listens for `messageReceived`. After a reconnect the app refetches chats and the open conversation.
- An expired session logs the user out with a message.
- Unread counts are tracked for the current session only.
- On phones the chat list and the open chat are separate screens with a back button.
