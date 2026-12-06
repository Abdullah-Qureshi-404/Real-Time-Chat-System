export interface User {
  _id?: string;
  id?: string;
  name: string;
  email?: string;
  role?: string;
}

export interface MessageSender {
  _id: string;
  name: string;
}

export interface Message {
  _id: string;
  chatId: string;
  senderId: MessageSender | string;
  content: string;
  createdAt: string;
  clientId?: string;
  /** Only set on local messages that the server hasn't confirmed yet. */
  status?: "sending" | "failed";
}

export interface MessagePage {
  messages: Message[];
  hasMore: boolean;
}

export interface Chat {
  _id: string;
  participants: Array<{ _id: string; name: string; email: string }>;
  lastMessage?: Message;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  user: { id: string; name: string; email: string; role: string };
}
