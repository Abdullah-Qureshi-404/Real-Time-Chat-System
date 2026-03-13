interface ChatListItemProps {
  title: string;
  subtitle: string;
  timestamp: string;
  isSelected: boolean;
  onSelect: () => void;
}

const ChatListItem = ({ title, subtitle, timestamp, isSelected, onSelect }: ChatListItemProps) => {
  return (
    <div
      className={`chat-list-item ${isSelected ? "selected" : ""}`}
      onClick={onSelect}
    >
      <div className="chat-list-title-row">
        <h4>{title}</h4>
        <span>{timestamp}</span>
      </div>
      <p>{subtitle}</p>
    </div>
  );
};

export default ChatListItem;