import type { AuthResponse, Chat, Message, MessagePage, User } from "../types/chat";

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

/** The saved login is no longer valid; the app logs out when it sees this. */
export class AuthError extends Error {}

type RequestOptions = { method?: "GET" | "POST"; token?: string; body?: unknown };

const request = async <T>(path: string, { method = "GET", token, body }: RequestOptions = {}): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }

  const json = await response.json().catch(() => null);
  if (response.status === 401 && token) {
    throw new AuthError(json?.message || "Your session expired. Please log in again.");
  }
  if (!response.ok) {
    throw new Error(json?.message || "Something went wrong. Please try again.");
  }
  return json as T;
};

export const signup = (payload: { name: string; email: string; password: string }) =>
  request<AuthResponse>("/api/auth/signup", { method: "POST", body: payload });

export const login = (payload: { email: string; password: string }) =>
  request<AuthResponse>("/api/auth/login", { method: "POST", body: payload });

export const getUsers = async (token: string): Promise<User[]> =>
  (await request<{ users: User[] }>("/api/auth/users", { token })).users;

export const getChats = async (token: string): Promise<Chat[]> =>
  (await request<{ chats: Chat[] }>("/api/chat", { token })).chats;

export const createChat = async (userId: string, token: string): Promise<Chat> =>
  (await request<{ chat: Chat }>("/api/chat", { method: "POST", token, body: { userId } })).chat;

export const getChatMessages = (chatId: string, token: string, before?: string) =>
  request<MessagePage>(`/api/message/${chatId}${before ? `?before=${before}` : ""}`, { token });

export const sendMessage = async (
  payload: { chatId: string; content: string; clientId: string },
  token: string
): Promise<Message> => (await request<{ data: Message }>("/api/message", { method: "POST", token, body: payload })).data;
