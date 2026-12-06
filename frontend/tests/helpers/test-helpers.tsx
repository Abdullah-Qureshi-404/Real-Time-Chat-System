/**
 * =========================================================
 * HELPERS: shared code for the frontend tests
 *
 * PURPOSE:
 * Shows the whole app in a test browser with a FAKE server:
 *   - The real API calls (src/lib/api.ts) are replaced by fakes,
 *     so each test decides what the "server" answers.
 *   - The real live connection (src/lib/socket.ts) is replaced too,
 *     so a test can pretend that a live message arrived.
 *
 * You do not need to change this file to write a new test.
 * =========================================================
 */

import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as api from "../../src/lib/api";
import * as socket from "../../src/lib/socket";
import App from "../../src/App";
import type { Chat, Message } from "../../src/types/chat";


// ---------------------------------------------------------
// 1. Replace the real API and live connection with fakes
// ---------------------------------------------------------

jest.mock("../../src/lib/api", () => ({
  ...jest.requireActual("../../src/lib/api"), // keep AuthError real
  login: jest.fn(),
  signup: jest.fn(),
  getUsers: jest.fn(),
  getChats: jest.fn(),
  createChat: jest.fn(),
  getChatMessages: jest.fn(),
  sendMessage: jest.fn(),
}));

// The app registers functions like socket.on("messageReceived", fn). We keep them here.
const mockLiveHandlers: Record<string, (data?: unknown) => void> = {};

jest.mock("../../src/lib/socket", () => ({
  connectSocket: jest.fn(() => ({
    on: (eventName: string, handler: () => void) => {
      mockLiveHandlers[eventName] = handler;
    },
    off: () => {},
    io: {
      on: (eventName: string, handler: () => void) => {
        mockLiveHandlers[eventName] = handler;
      },
      off: () => {},
    },
  })),
  disconnectSocket: jest.fn(),
}));

// The fakes, so tests can say what they answer and check how they were called.
export const fakeApi = jest.mocked(api);
export const fakeSocket = jest.mocked(socket);

// Forget the calls from the previous test.
beforeEach(() => {
  jest.clearAllMocks();
});


// ---------------------------------------------------------
// 2. Test people and test data
// ---------------------------------------------------------

export const ME = { id: "u1", name: "Amir Khan", email: "amir@test.dev", role: "user" };
export const ME_AS_SENDER = { _id: "u1", name: "Amir Khan", email: "amir@test.dev" };
export const BELLA = { _id: "u2", name: "Bella Stone", email: "bella@test.dev" };
export const CARLOS = { _id: "u3", name: "Carlos Ruiz", email: "carlos@test.dev" };
export const DINA = { _id: "u4", name: "Dina Ali", email: "dina@test.dev" };

/** A date-time some minutes before now, e.g. minutesAgo(5). */
export function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

/**
 * Makes a message. Only id, chatId and text are needed.
 * Example: makeMessage({ id: "m1", chatId: "c1", text: "Hello" })
 */
export function makeMessage(options: { id: string; chatId: string; text: string; from?: { _id: string; name: string }; sentMinutesAgo?: number }): Message {
  const sender = options.from || BELLA;
  return {
    _id: options.id,
    chatId: options.chatId,
    content: options.text,
    senderId: { _id: sender._id, name: sender.name },
    createdAt: minutesAgo(options.sentMinutesAgo || 1),
  };
}

/** Chat "c1": me + Bella. Its last message is "See you soon". */
export function makeChatWithBella(): Chat {
  return {
    _id: "c1",
    participants: [ME_AS_SENDER, BELLA],
    lastMessage: makeMessage({ id: "m1", chatId: "c1", text: "See you soon" }),
    updatedAt: minutesAgo(1),
  };
}

/** Chat "c2": me + Carlos. No messages yet. */
export function makeChatWithCarlos(): Chat {
  return {
    _id: "c2",
    participants: [ME_AS_SENDER, CARLOS],
    updatedAt: minutesAgo(60),
  };
}


// ---------------------------------------------------------
// 3. Show the app
// ---------------------------------------------------------

/**
 * Shows the app and returns "user", which can click and type like a real person.
 *
 *   loggedIn:  true = a saved login exists (like after a page refresh)
 *   chats:     the chat list the fake server sends
 *   users:     the people list the fake server sends
 */
export async function renderApp(options: { loggedIn?: boolean; chats?: Chat[]; users?: typeof BELLA[] } = {}) {
  const loggedIn = options.loggedIn ?? true;
  const chats = options.chats ?? [makeChatWithBella(), makeChatWithCarlos()];
  const users = options.users ?? [BELLA, CARLOS, DINA];

  // Step 1: Save (or remove) the login, like the browser would
  localStorage.clear();
  if (loggedIn) {
    localStorage.setItem("token", "token-123");
    localStorage.setItem("user", JSON.stringify(ME));
  }

  // Step 2: Decide what the fake server answers
  fakeApi.getUsers.mockResolvedValue(users);
  fakeApi.getChats.mockResolvedValue(chats);
  fakeApi.getChatMessages.mockResolvedValue({ messages: [], hasMore: false });

  // Step 3: Show the app
  const user = userEvent.setup();
  render(<App />);

  // Step 4: Wait until the chat list has loaded
  if (loggedIn && chats.length > 0) {
    const firstPerson = chats[0].participants[1].name;
    await screen.findByRole("button", { name: new RegExp(firstPerson) });
  }

  return user;
}


// ---------------------------------------------------------
// 4. Small actions used by many tests
// ---------------------------------------------------------

/** Clicks a chat in the list and waits until it is open. */
export async function openChat(user: ReturnType<typeof userEvent.setup>, personName: string) {
  await user.click(findChatRow(personName));
  await screen.findByRole("heading", { level: 2, name: personName });
}

/** Finds a chat in the list by the other person's name. */
export function findChatRow(personName: string) {
  return screen.getByRole("button", { name: new RegExp(personName) });
}

/** Pretends the server sent a new live message. */
export function receiveLiveMessage(message: Message) {
  act(() => mockLiveHandlers["messageReceived"](message));
}

/** Pretends the live connection dropped and came back. */
export function reconnect() {
  act(() => mockLiveHandlers["reconnect"]());
}

/** Pretends the server refused the live connection (an old login). */
export function refuseLiveConnection() {
  act(() => mockLiveHandlers["connect_error"](new Error("Unauthorized")));
}
