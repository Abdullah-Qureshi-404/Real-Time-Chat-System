import type { Message } from "../types/chat";

interface MessageBubbleProps {
  message: Message;
  currentUserId: string;
}

const MessageBubble = ({ message, currentUserId }: MessageBubbleProps) => {
  const senderId = typeof message.senderId === "string" ? message.senderId : message.senderId._id;
  const senderName = typeof message.senderId === "string" ? "User" : message.senderId.name;
  const isSender = senderId === currentUserId;

  return (
    <article className={`message-row ${isSender ? "mine" : "theirs"}`}>
      <div className="message-bubble">
        <p>{message.content}</p>
        <footer>
          <span>{isSender ? "You" : senderName}</span>
          <span>
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </footer>
      </div>
    </article>
  );
};

export default MessageBubble;