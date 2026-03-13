import ChatListItem from "./ChatListItem";
import type { Chat, User } from "../types/chat";

interface SidebarProps {
  chats: Chat[];
  users: User[];
  currentUserId: string;
  selectedChatId: string | null;
  onSelectChat: (id: string) => void;
  onStartChat: (otherUserId: string) => void;
}

const Sidebar = ({
  chats,
  users,
  currentUserId,
  selectedChatId,
  onSelectChat,
  onStartChat,
}: SidebarProps) => {
  const getOtherParticipantName = (chat: Chat) => {
    const otherUser = chat.participants.find((user) => user._id !== currentUserId);
    return otherUser?.name || "Unknown user";
  };

  const formatTime = (value?: string) => {
    if (!value) {
      return "";
    }
    return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <aside className="sidebar">
      <section className="sidebar-section">
        <h3>Conversations</h3>

        {chats.length === 0 ? <p className="empty-copy">No chats yet.</p> : null}

        {chats.map((chat) => (
          <ChatListItem
            key={chat._id}
            title={getOtherParticipantName(chat)}
            subtitle={chat.lastMessage?.content || "No messages yet"}
            timestamp={formatTime(chat.lastMessage?.createdAt || chat.updatedAt)}
            isSelected={selectedChatId === chat._id}
            onSelect={() => onSelectChat(chat._id)}
          />
        ))}
      </section>

      <section className="sidebar-section">
        <h3>Start New Chat</h3>
        <div className="user-list">
          {users
            .filter((user) => Boolean(user._id))
            .map((user) => (
              <button
                key={user._id}
                className="user-pill"
                onClick={() => onStartChat(user._id as string)}
                type="button"
              >
                {user.name}
              </button>
            ))}
        </div>
      </section>
    </aside>
  );
};

export default Sidebar;