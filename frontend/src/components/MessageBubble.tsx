import { formatTime } from "../lib/format";
import type { Message } from "../types/chat";

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  continued: boolean;
  isLast: boolean;
  fresh?: boolean;
  onRetry: (message: Message) => void;
}

const MessageBubble = ({ message, isMine, continued, isLast, fresh = false, onRetry }: MessageBubbleProps) => {
  const classes = ["message-row", isMine ? "mine" : "theirs", continued && "continued", isLast && "tail", fresh && "fresh", message.status]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <div className="message-bubble">
        <p>{message.content}</p>
        <div className="message-meta">
          {message.status === "failed" ? (
            <>
              Not sent.
              <button type="button" className="retry-button" onClick={() => onRetry(message)}>
                Retry
              </button>
            </>
          ) : (
            <time dateTime={message.createdAt}>{message.status === "sending" ? "Sending…" : formatTime(message.createdAt)}</time>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
