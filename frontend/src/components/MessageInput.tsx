import { useState } from "react";
import type { KeyboardEvent } from "react";

interface MessageInputProps {
  onSend: (text: string) => void;
  isSending: boolean;
}

const MessageInput = ({ onSend, isSending }: MessageInputProps) => {
  const [message, setMessage] = useState("");

  const handleSend = () => {
    const text = message.trim();
    if (!text || isSending) return;
    onSend(text);
    setMessage("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="message-input-wrap">
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Type a message..."
        className="message-textarea"
        rows={2}
      />
      <button onClick={handleSend} className="send-button" disabled={isSending}>
        {isSending ? "Sending..." : "Send"}
      </button>
    </div>
  );
};

export default MessageInput;