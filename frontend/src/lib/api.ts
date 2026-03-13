import type { AuthResponse, Chat, Message, User } from "../types/chat";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

type RequestOptions = {
  method?: "GET" | "POST";
  token?: string;
  body?: unknown;
};

const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });

  const json = await response.json();

  if (!response.ok) {
    throw new Error(json?.message || "Request failed");
  }

  return json as T;
};

export const signup = async (payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  return request<AuthResponse>("/api/auth/signup", {
    method: "POST",
    body: payload,
  });
};

export const login = async (payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  return request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: payload,
  });
};

export const getUsers = async (token: string): Promise<User[]> => {
  const response = await request<{ users: User[] }>("/api/auth/users", { token });
  return response.users;
};

export const getChats = async (token: string): Promise<Chat[]> => {
  const response = await request<{ chats: Chat[] }>("/api/chat", { token });
  return response.chats;
};

export const createChat = async (userId: string, token: string): Promise<Chat> => {
  const response = await request<{ chat: Chat }>("/api/chat", {
    method: "POST",
    token,
    body: { userId },
  });
  return response.chat;
};

export const getChatMessages = async (chatId: string, token: string): Promise<Message[]> => {
  return request<Message[]>(`/api/message/${chatId}`, { token });
};

export const sendMessage = async (
  payload: { chatId: string; content: string },
  token: string
): Promise<Message> => {
  const response = await request<{ data: Message }>("/api/message", {
    method: "POST",
    token,
    body: payload,
  });
  return response.data;
};
