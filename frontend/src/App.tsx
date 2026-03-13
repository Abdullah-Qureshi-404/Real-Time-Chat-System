import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import "./App.css";
import ChatWindow from "./components/ChatWindow";
import Sidebar from "./components/Sidebar";
import {
  createChat,
  getChatMessages,
  getChats,
  getUsers,
  login,
  signup,
  sendMessage,
} from "./lib/api";
import { connectSocket, disconnectSocket } from "./lib/socket.ts";
import type { Chat, Message, User } from "./types/chat.ts";

const App = () => {
  const [token, setToken] = useState<string>(() => localStorage.getItem("token") || "");
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as User) : null;
  });

  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [users, setUsers] = useState<User[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);
  const [appError, setAppError] = useState("");
  const selectedChatRef = useRef<string | null>(null);
  const currentUserId = currentUser?.id || currentUser?._id || "";

  const selectedChat = useMemo(
    () => chats.find((chat) => chat._id === selectedChatId),
    [chats, selectedChatId]
  );

  useEffect(() => {
    selectedChatRef.current = selectedChatId;
  }, [selectedChatId]);

  const upsertChatFromMessage = (incoming: Message) => {
    setChats((prev) => {
      const idx = prev.findIndex((chat) => chat._id === incoming.chatId);
      const now = new Date().toISOString();

      if (idx === -1) {
        return prev;
      }

      const updated = {
        ...prev[idx],
        lastMessage: incoming,
        updatedAt: now,
      };

      const copy = [...prev];
      copy[idx] = updated;
      return copy.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    });
  };

  const loadMessages = async (chatId: string, authToken: string) => {
    setMessagesLoading(true);
    setAppError("");
    try {
      const response = await getChatMessages(chatId, authToken);
      setMessages(response);
    } catch (error) {
      setAppError(error instanceof Error ? error.message : "Failed to load messages");
    } finally {
      setMessagesLoading(false);
    }
  };

  const loadInitialData = async (authToken: string) => {
    setAppError("");
    try {
      const [usersResponse, chatsResponse] = await Promise.all([
        getUsers(authToken),
        getChats(authToken),
      ]);

      setUsers(usersResponse);
      setChats(chatsResponse);

      if (chatsResponse.length > 0) {
        setSelectedChatId((prev) => prev || chatsResponse[0]._id);
      }
    } catch (error) {
      setAppError(error instanceof Error ? error.message : "Failed to load chats");
    }
  };

  useEffect(() => {
    if (!token || !currentUser) {
      return;
    }

    loadInitialData(token);

    const socket = connectSocket();

    socket.on("connect", () => {
      socket.emit("register", currentUserId);
    });

    socket.on("messageReceived", (incoming: Message) => {
      upsertChatFromMessage(incoming);
      setMessages((prev) => {
        if (incoming.chatId !== selectedChatRef.current) {
          return prev;
        }
        if (prev.some((msg) => msg._id === incoming._id)) {
          return prev;
        }
        return [...prev, incoming];
      });
    });

    socket.on("notification", (payload: { chatId: string; message: Message }) => {
      if (payload?.message) {
        upsertChatFromMessage(payload.message);
      }
    });

    return () => {
      socket.off("connect");
      socket.off("messageReceived");
      socket.off("notification");
      disconnectSocket();
    };
  }, [token, currentUser, currentUserId]);

  useEffect(() => {
    if (!selectedChatId || !token) {
      setMessages([]);
      return;
    }

    loadMessages(selectedChatId, token);
    connectSocket().emit("joinChat", selectedChatId);
  }, [selectedChatId, token]);

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthError("");

    try {
      const response =
        authMode === "login"
          ? await login({ email: authForm.email, password: authForm.password })
          : await signup({
              name: authForm.name,
              email: authForm.email,
              password: authForm.password,
            });

      setToken(response.token);
      setCurrentUser(response.user);
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    disconnectSocket();
    setToken("");
    setCurrentUser(null);
    setUsers([]);
    setChats([]);
    setMessages([]);
    setSelectedChatId(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  const handleStartChat = async (otherUserId: string) => {
    if (!token) {
      return;
    }

    try {
      const newChat = await createChat(otherUserId, token);
      setChats((prev) => {
        const without = prev.filter((chat) => chat._id !== newChat._id);
        return [newChat, ...without];
      });
      setSelectedChatId(newChat._id);
    } catch (error) {
      setAppError(error instanceof Error ? error.message : "Failed to create chat");
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!token || !selectedChatId) {
      return;
    }

    setSendLoading(true);
    try {
      await sendMessage({ chatId: selectedChatId, content }, token);
    } catch (error) {
      setAppError(error instanceof Error ? error.message : "Failed to send message");
    } finally {
      setSendLoading(false);
    }
  };

  if (!token || !currentUser) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <h1 className="auth-title">Chat Management System</h1>
          <p className="auth-subtitle">Real-time team communication with clean workflow.</p>

          <form onSubmit={handleAuth} className="auth-form">
            {authMode === "signup" && (
              <input
                className="auth-input"
                placeholder="Full name"
                value={authForm.name}
                onChange={(e) => setAuthForm((prev) => ({ ...prev, name: e.target.value }))}
                required
              />
            )}

            <input
              className="auth-input"
              type="email"
              placeholder="Email"
              value={authForm.email}
              onChange={(e) => setAuthForm((prev) => ({ ...prev, email: e.target.value }))}
              required
            />

            <input
              className="auth-input"
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) => setAuthForm((prev) => ({ ...prev, password: e.target.value }))}
              required
            />

            {authError && <p className="error-text">{authError}</p>}

            <button disabled={authLoading} className="auth-button" type="submit">
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                  ? "Login"
                  : "Create Account"}
            </button>
          </form>

          <button
            className="auth-switch"
            onClick={() => setAuthMode((prev) => (prev === "login" ? "signup" : "login"))}
            type="button"
          >
            {authMode === "login" ? "Need an account? Sign up" : "Already have an account? Login"}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <h1>Chat Management Dashboard</h1>
          <p>{currentUser.name} is online</p>
        </div>
        <button onClick={handleLogout} className="logout-button" type="button">
          Logout
        </button>
      </header>

      {appError && <p className="error-banner">{appError}</p>}

      <section className="chat-layout">
        <Sidebar
          chats={chats}
          users={users}
          currentUserId={currentUserId}
          selectedChatId={selectedChatId}
          onSelectChat={setSelectedChatId}
          onStartChat={handleStartChat}
        />

        <ChatWindow
          selectedChat={selectedChat}
          messages={messages}
          currentUserId={currentUserId}
          onSendMessage={handleSendMessage}
          isLoading={messagesLoading}
          isSending={sendLoading}
        />
      </section>
    </main>
  );
};

export default App;