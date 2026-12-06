import { Fragment, useLayoutEffect, useRef, useState } from "react";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import { ArrowDownIcon, BackIcon } from "./Icon";
import { avatarTone, formatDay, initials, isSameDay, senderIdOf } from "../lib/format";
import type { Chat, Message } from "../types/chat";

const GROUP_GAP_MS = 5 * 60 * 1000;
const NEAR_BOTTOM_PX = 120;

// Same sender, same day, within a few minutes: show as one group.
const sameGroup = (a?: Message, b?: Message) =>
  !!a &&
  !!b &&
  senderIdOf(a) === senderIdOf(b) &&
  isSameDay(a.createdAt, b.createdAt) &&
  Math.abs(Date.parse(b.createdAt) - Date.parse(a.createdAt)) < GROUP_GAP_MS;

interface ChatWindowProps {
  chat: Chat | undefined;
  messages: Message[];
  currentUserId: string;
  isLoading: boolean;
  hasMore: boolean;
  onLoadOlder: () => Promise<boolean>;
  onSend: (text: string) => void;
  onRetry: (message: Message) => void;
  onBack: () => void;
}

const ChatWindow = ({ chat, messages, currentUserId, isLoading, hasMore, onLoadOlder, onSend, onRetry, onBack }: ChatWindowProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const restoreFromBottom = useRef<number | null>(null);
  const seenIds = useRef(new Set<string>()); // messages already on screen, so only new arrivals animate
  const [showJump, setShowJump] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const chatId = chat?._id;

  useLayoutEffect(() => {
    nearBottom.current = true;
    restoreFromBottom.current = null;
    seenIds.current = new Set();
    setShowJump(false);
  }, [chatId]);

  // Stick to the bottom for new messages unless the user scrolled up to read history.
  useLayoutEffect(() => {
    const el = listRef.current;
    const firstLoad = seenIds.current.size === 0;
    messages.forEach((m) => seenIds.current.add(m._id));
    if (firstLoad && messages.length > 0) seenIds.current.add("__loaded__");
    if (!el) return;
    if (restoreFromBottom.current !== null) {
      el.scrollTop = el.scrollHeight - restoreFromBottom.current;
      restoreFromBottom.current = null;
      return;
    }
    const last = messages[messages.length - 1];
    if (nearBottom.current || (last && senderIdOf(last) === currentUserId)) {
      el.scrollTop = el.scrollHeight;
      setShowJump(false);
    } else {
      setShowJump(true);
    }
  }, [messages, currentUserId]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    if (nearBottom.current) setShowJump(false);
  };

  const jumpToLatest = () => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    setShowJump(false);
  };

  const handleLoadOlder = async () => {
    const el = listRef.current;
    if (!el) return;
    setLoadingOlder(true);
    restoreFromBottom.current = el.scrollHeight - el.scrollTop; // keep the reader's place
    if (!(await onLoadOlder())) restoreFromBottom.current = null;
    setLoadingOlder(false);
  };

  if (!chat) {
    return (
      <section className="chat-window empty">
        <span className="empty-icon" aria-hidden="true" />
        <h2>Select a conversation</h2>
        <p>Choose a chat from the list or start a new one.</p>
      </section>
    );
  }

  const other = chat.participants.find((p) => p._id !== currentUserId);
  const name = other?.name || "Unknown user";
  const firstName = name.split(" ")[0];
  const loaded = seenIds.current.has("__loaded__");

  return (
    <section className={`chat-window tone-${avatarTone(name)}`} aria-label={`Conversation with ${name}`}>
      <header className="chat-header">
        <button type="button" className="back-button" onClick={onBack} aria-label="Back to chats">
          <BackIcon size={24} />
        </button>
        <span className="avatar" aria-hidden="true">
          {initials(name)}
        </span>
        <div className="chat-title">
          <h2>{name}</h2>
          {other?.email && <p>{other.email}</p>}
        </div>
      </header>

      <div className="chat-body">
        <div className="message-list" ref={listRef} onScroll={handleScroll} role="log" aria-label="Messages">
          {hasMore && (
            <button type="button" className="ghost-button load-older" onClick={handleLoadOlder} disabled={loadingOlder}>
              {loadingOlder ? "Loading…" : "Load earlier messages"}
            </button>
          )}

          {messages.length === 0 && isLoading && (
            <div className="skeleton" aria-label="Loading messages">
              {["w60", "w40 mine", "w70 mine", "w50"].map((cls) => (
                <span key={cls} className={`skeleton-bubble ${cls}`} />
              ))}
            </div>
          )}

          {messages.length === 0 && !isLoading && (
            <div className="first-message">
              <span className="avatar large" aria-hidden="true">
                {initials(name)}
              </span>
              <h3>Say hello to {firstName}</h3>
              <p>This is the start of your conversation.</p>
              <div className="starters">
                {[`Hi ${firstName}!`, "How's it going?", "Got a minute?"].map((text) => (
                  <button key={text} type="button" className="starter" onClick={() => onSend(text)}>
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, i) => {
            const prev = messages[i - 1];
            const newDay = !prev || !isSameDay(prev.createdAt, message.createdAt);
            const isMine = senderIdOf(message) === currentUserId;
            return (
              <Fragment key={message._id}>
                {newDay && (
                  <div className="day-divider">
                    <span>{formatDay(message.createdAt)}</span>
                  </div>
                )}
                <MessageBubble
                  message={message}
                  isMine={isMine}
                  continued={!newDay && sameGroup(prev, message)}
                  isLast={!sameGroup(message, messages[i + 1])}
                  fresh={loaded && !isMine && !seenIds.current.has(message._id) && i >= messages.length - 3}
                  onRetry={onRetry}
                />
              </Fragment>
            );
          })}
        </div>
        {showJump && (
          <button type="button" className="jump-button" onClick={jumpToLatest}>
            New messages <ArrowDownIcon size={16} />
          </button>
        )}
      </div>

      <MessageInput key={chat._id} onSend={onSend} />
    </section>
  );
};

export default ChatWindow;
