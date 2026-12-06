import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import AuthScreen from "./components/AuthScreen";
import ChatWindow from "./components/ChatWindow";
import Sidebar from "./components/Sidebar";
import { CloseIcon } from "./components/Icon";
import { AuthError, createChat, getChatMessages, getChats, getUsers, sendMessage } from "./lib/api";
import { senderIdOf } from "./lib/format";
import { connectSocket, disconnectSocket } from "./lib/socket";
import type { AuthResponse, Chat, Message, User } from "./types/chat";

const readStoredUser = (): User | null => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
};

const newClientId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// Sets a chat's last message and moves that chat to the top.
const withLastMessage = (chats: Chat[], message: Message) =>
  chats
    .map((chat) => (chat._id === message.chatId ? { ...chat, lastMessage: message, updatedAt: message.createdAt } : chat))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

const addMessage = (messages: Message[], message: Message) =>
  messages.some((m) => m._id === message._id) ? messages : [...messages, message];

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [currentUser, setCurrentUser] = useState<User | null>(readStoredUser);
  const [users, setUsers] = useState<User[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]); // confirmed messages of the open chat
  const [outbox, setOutbox] = useState<Message[]>([]); // local messages still sending or failed
  const [hasMore, setHasMore] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [appError, setAppError] = useState("");
  const selectedChatRef = useRef<string | null>(null);
  const chatsRef = useRef<Chat[]>([]);
  const currentUserId = currentUser?.id || currentUser?._id || "";
  const isLoggedIn = Boolean(token && currentUser);

  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  const logout = useCallback((notice = "") => {
    disconnectSocket();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setCurrentUser(null);
    setUsers([]);
    setChats([]);
    setOutbox([]);
    setUnread({});
    setSelectedChatId(null);
    setAppError(notice);
  }, []);

  const showError = useCallback(
    (error: unknown) => {
      const message = error instanceof Error ? error.message : "Something went wrong. Please try again.";
      if (error instanceof AuthError) logout(message);
      else setAppError(message);
    },
    [logout]
  );

  const loadChats = useCallback(() => getChats(token).then(setChats).catch(showError), [token, showError]);

  const loadMessages = useCallback(
    async (chatId: string) => {
      setMessagesLoading(true);
      try {
        const page = await getChatMessages(chatId, token);
        if (selectedChatRef.current !== chatId) return; // user switched chats while this loaded
        setMessages(page.messages);
        setHasMore(page.hasMore);
      } catch (error) {
        showError(error);
      } finally {
        if (selectedChatRef.current === chatId) setMessagesLoading(false);
      }
    },
    [token, showError]
  );

  useEffect(() => {
    if (!isLoggedIn) return;
    Promise.all([getUsers(token), getChats(token)])
      .then(([usersList, chatList]) => {
        setUsers(usersList);
        setChats(chatList);
      })
      .catch(showError);
  }, [isLoggedIn, token, showError]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const socket = connectSocket(token);

    const onMessage = (incoming: Message) => {
      if (incoming.clientId) setOutbox((prev) => prev.filter((m) => m.clientId !== incoming.clientId));
      if (chatsRef.current.some((chat) => chat._id === incoming.chatId)) {
        setChats((prev) => withLastMessage(prev, incoming));
      } else {
        loadChats(); // first message in a chat someone else started
      }
      if (incoming.chatId === selectedChatRef.current) {
        setMessages((prev) => addMessage(prev, incoming));
      } else if (senderIdOf(incoming) !== currentUserId) {
        setUnread((prev) => ({ ...prev, [incoming.chatId]: (prev[incoming.chatId] || 0) + 1 }));
      }
    };
    // After a dropped connection, fetch anything sent while we were away.
    const onReconnect = () => {
      loadChats();
      if (selectedChatRef.current) loadMessages(selectedChatRef.current);
    };
    const onConnectError = (error: Error) => {
      if (error.message === "Unauthorized") logout("Your session expired. Please log in again.");
    };

    socket.on("messageReceived", onMessage);
    socket.on("connect_error", onConnectError);
    socket.io.on("reconnect", onReconnect);
    return () => {
      socket.off("messageReceived", onMessage);
      socket.off("connect_error", onConnectError);
      socket.io.off("reconnect", onReconnect);
      disconnectSocket();
    };
  }, [isLoggedIn, token, currentUserId, loadChats, loadMessages, logout]);

  useEffect(() => {
    selectedChatRef.current = selectedChatId;
    setMessages([]);
    setHasMore(false);
    if (!selectedChatId) return;
    setUnread((prev) => ({ ...prev, [selectedChatId]: 0 }));
    loadMessages(selectedChatId);
  }, [selectedChatId, loadMessages]);

  const handleAuthenticated = ({ token: newToken, user }: AuthResponse) => {
    localStorage.setItem("token", newToken);
    localStorage.setItem("user", JSON.stringify(user));
    setAppError("");
    setToken(newToken);
    setCurrentUser(user);
  };

  const handleStartChat = async (otherUserId: string) => {
    try {
      const chat = await createChat(otherUserId, token);
      setChats((prev) => [chat, ...prev.filter((c) => c._id !== chat._id)]);
      setSelectedChatId(chat._id);
    } catch (error) {
      showError(error);
    }
  };

  // Shows the message right away; the same clientId makes a retry safe.
  const handleSend = async (chatId: string, content: string, clientId = newClientId()) => {
    const draft: Message = {
      _id: clientId,
      clientId,
      chatId,
      content,
      senderId: currentUserId,
      createdAt: new Date().toISOString(),
      status: "sending",
    };
    setOutbox((prev) => [...prev.filter((m) => m.clientId !== clientId), draft]);
    try {
      const saved = await sendMessage({ chatId, content, clientId }, token);
      setOutbox((prev) => prev.filter((m) => m.clientId !== clientId));
      setChats((prev) => withLastMessage(prev, saved));
      if (selectedChatRef.current === chatId) setMessages((prev) => addMessage(prev, saved));
    } catch (error) {
      setOutbox((prev) => prev.map((m) => (m.clientId === clientId ? { ...m, status: "failed" } : m)));
      if (error instanceof AuthError) showError(error);
    }
  };

  // Returns true when older messages were added.
  const handleLoadOlder = async () => {
    const chatId = selectedChatId;
    const oldest = messages[0];
    if (!chatId || !oldest) return false;
    try {
      const page = await getChatMessages(chatId, token, oldest._id);
      if (selectedChatRef.current !== chatId || page.messages.length === 0) return false;
      setMessages((prev) => [...page.messages, ...prev]);
      setHasMore(page.hasMore);
      return true;
    } catch (error) {
      showError(error);
      return false;
    }
  };

  const totalUnread = Object.values(unread).reduce((sum, n) => sum + n, 0);
  useEffect(() => {
    document.title = totalUnread ? `(${totalUnread}) Chat` : "Chat";
  }, [totalUnread]);

  const selectedChat = useMemo(() => chats.find((chat) => chat._id === selectedChatId), [chats, selectedChatId]);
  const visibleMessages = useMemo(
    () => [...messages, ...outbox.filter((m) => m.chatId === selectedChatId)],
    [messages, outbox, selectedChatId]
  );

  if (!isLoggedIn || !currentUser) {
    return <AuthScreen onAuthenticated={handleAuthenticated} notice={appError} />;
  }

  return (
    <main className="app-shell">
      <h1 className="sr-only">Chats</h1>
      {appError && (
        <div className="error-banner" role="alert">
          <span>{appError}</span>
          <button type="button" onClick={() => setAppError("")} aria-label="Dismiss">
            <CloseIcon size={18} />
          </button>
        </div>
      )}
      <div className={`chat-layout${selectedChat ? " has-selection" : ""}`}>
        <Sidebar
          currentUser={currentUser}
          currentUserId={currentUserId}
          chats={chats}
          users={users}
          unread={unread}
          totalUnread={totalUnread}
          selectedChatId={selectedChatId}
          onSelectChat={setSelectedChatId}
          onStartChat={handleStartChat}
          onLogout={() => logout()}
        />
        <ChatWindow
          chat={selectedChat}
          messages={visibleMessages}
          currentUserId={currentUserId}
          isLoading={messagesLoading}
          hasMore={hasMore}
          onLoadOlder={handleLoadOlder}
          onSend={(text) => selectedChatId && handleSend(selectedChatId, text)}
          onRetry={(message) => handleSend(message.chatId, message.content, message.clientId)}
          onBack={() => setSelectedChatId(null)}
        />
      </div>
    </main>
  );
};

export default App;
