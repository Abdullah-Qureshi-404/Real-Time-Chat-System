import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { SendIcon } from "./Icon";

// On touch keyboards, Enter adds a new line; the Send button sends.
const isTouch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

const MessageInput = ({ onSend }: { onSend: (text: string) => void }) => {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };

  const handleSend = () => {
    const text = message.trim();
    if (!text) return;
    onSend(text);
    setMessage("");
    if (textareaRef.current) textareaRef.current.style.height = "";
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isTouch && e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        handleSend();
      }}
    >
      <label htmlFor="composer-input" className="sr-only">
        Message
      </label>
      <textarea
        id="composer-input"
        ref={textareaRef}
        rows={1}
        value={message}
        maxLength={4000}
        placeholder="Write a message"
        enterKeyHint={isTouch ? "enter" : "send"}
        onChange={(e) => {
          setMessage(e.target.value);
          resize();
        }}
        onKeyDown={handleKeyDown}
      />
      <button type="submit" className="send-button" disabled={!message.trim()} aria-label="Send message">
        <SendIcon size={22} />
      </button>
    </form>
  );
};

export default MessageInput;
