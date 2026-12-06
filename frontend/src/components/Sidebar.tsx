import { useEffect, useMemo, useRef, useState } from "react";
import { LogoutIcon } from "./Icon";
import { avatarTone, formatListTime, initials, senderIdOf } from "../lib/format";
import type { Chat, User } from "../types/chat";

interface SidebarProps {
  currentUser: User;
  currentUserId: string;
  chats: Chat[];
  users: User[];
  unread: Record<string, number>;
  totalUnread: number;
  selectedChatId: string | null;
  onSelectChat: (id: string) => void;
  onStartChat: (otherUserId: string) => void;
  onLogout: () => void;
}

const Avatar = ({ name, small = false }: { name: string; small?: boolean }) => (
  <span className={`avatar tone-${avatarTone(name)}${small ? " small" : ""}`} aria-hidden="true">
    {initials(name)}
  </span>
);

const Sidebar = ({ currentUser, currentUserId, chats, users, unread, totalUnread, selectedChatId, onSelectChat, onStartChat, onLogout }: SidebarProps) => {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" jumps to search from anywhere outside a text field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const q = query.trim().toLowerCase();
  const otherName = (chat: Chat) => chat.participants.find((p) => p._id !== currentUserId)?.name || "Unknown user";
  const visibleChats = chats.filter((chat) => otherName(chat).toLowerCase().includes(q));
  // People you don't have a chat with yet.
  const people = useMemo(() => {
    const inChats = new Set(chats.flatMap((chat) => chat.participants.map((p) => p._id)));
    return users.filter((user) => user._id && !inChats.has(user._id) && user.name.toLowerCase().includes(q));
  }, [users, chats, q]);

  return (
    <aside className="sidebar" aria-label="Conversations">
      <header className="sidebar-header">
        <h2 className="sidebar-title">
          Messages
          {totalUnread > 0 && (
            <span className="title-count">
              {totalUnread}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </h2>
        <Avatar name={currentUser.name} small />
        <button type="button" className="icon-button" onClick={onLogout} aria-label="Log out" title={`Log out ${currentUser.name}`}>
          <LogoutIcon size={18} />
        </button>
      </header>

      <div className="sidebar-search">
        <label htmlFor="sidebar-search" className="sr-only">
          Search chats and people
        </label>
        <input
          ref={searchRef}
          id="sidebar-search"
          className="input search"
          type="search"
          placeholder="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQuery("")}
          aria-keyshortcuts="/"
        />
        <kbd className="search-key" aria-hidden="true">/</kbd>
      </div>

      <div className="sidebar-scroll">
        {chats.length === 0 && <p className="empty-copy">No chats yet. Pick someone below to start one.</p>}
        <ul className="row-list">
          {visibleChats.map((chat) => {
            const name = otherName(chat);
            const last = chat.lastMessage;
            const count = unread[chat._id] || 0;
            const preview = last ? `${senderIdOf(last) === currentUserId ? "You: " : ""}${last.content}` : "No messages yet";
            return (
              <li key={chat._id}>
                <button
                  type="button"
                  className={`chat-row tone-${avatarTone(name)}${count ? " unread" : ""}`}
                  aria-current={chat._id === selectedChatId ? "true" : undefined}
                  onClick={() => onSelectChat(chat._id)}
                >
                  <Avatar name={name} />
                  <span className="chat-row-body">
                    <span className="chat-row-top">
                      <span className="chat-row-name">{name}</span>
                      <span className="chat-row-time">{formatListTime(last?.createdAt || chat.updatedAt)}</span>
                    </span>
                    <span className="chat-row-bottom">
                      <span className="chat-row-preview">{preview}</span>
                      {count > 0 && (
                        <span className="badge">
                          {count > 99 ? "99+" : count}
                          <span className="sr-only"> unread</span>
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <h3 className="section-title">Start a new chat</h3>
        <ul className="row-list">
          {people.map((user) => (
            <li key={user._id}>
              <button type="button" className="chat-row person" onClick={() => onStartChat(user._id as string)}>
                <Avatar name={user.name} small />
                <span className="chat-row-name">{user.name}</span>
              </button>
            </li>
          ))}
        </ul>
        {people.length === 0 && <p className="empty-copy">{q ? "No one matches that name." : "You're already chatting with everyone."}</p>}
      </div>
    </aside>
  );
};

export default Sidebar;
