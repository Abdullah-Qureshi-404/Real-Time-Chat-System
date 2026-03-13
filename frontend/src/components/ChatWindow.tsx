import { useEffect, useMemo, useRef } from "react";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import type { Chat, Message } from "../types/chat";

interface ChatWindowProps {
  selectedChat: Chat | undefined;
  messages: Message[];
  currentUserId: string;
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  isSending: boolean;
}

const ChatWindow = ({
  selectedChat,
  messages,
  currentUserId,
  onSendMessage,
  isLoading,
  isSending,
}: ChatWindowProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatName = useMemo(() => {
    if (!selectedChat) {
      return "";
    }
    const otherUser = selectedChat.participants.find((user) => user._id !== currentUserId);
    return otherUser?.name || "Unknown user";
  }, [selectedChat, currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView();
  }, [messages]);

  if (!selectedChat) {
    return (
      <section className="chat-window empty-state">
        <h2>Select a conversation</h2>
        <p>Choose a chat from the left panel or start a new one.</p>
      </section>
    );
  }

  const handleSend = (text: string) => {
    onSendMessage(text);
  };

  return (
    <section className="chat-window">
      <header className="chat-header">
        <h2>{chatName}</h2>
        <span>Active conversation</span>
      </header>

      <div className="chat-messages">
        {isLoading ? <p className="empty-copy">Loading messages...</p> : null}

        {!isLoading && messages.length === 0 ? (
          <p className="empty-copy">No messages yet. Start the conversation.</p>
        ) : null}

        {messages.map((msg) => (
          <MessageBubble key={msg._id} message={msg} currentUserId={currentUserId} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      <MessageInput onSend={handleSend} isSending={isSending} />
    </section>
  );
};

export default ChatWindow;