// Define the Message interface
interface Message {
  id: number;
  sender: string;
  text: string;
  time: string;
}

// Define the Chat interface
export interface Chat {
  id: number;
  user: string;
  status: string;
  lastMessage: string;
  timestamp: string;
  messages: Message[];
}

// Export the mock data
export const mockChats: Chat[] = [
  {
    id: 1,
    user: "Alice",
    status: "Online",
    lastMessage: "Hey, how are you?",
    timestamp: "10:30 AM",
    messages: [
      { id: 1, sender: "Alice", text: "Hello!", time: "10:00 AM" },
      { id: 2, sender: "Me", text: "Hi Alice!", time: "10:05 AM" },
    ],
  },
  {
    id: 2,
    user: "Bob",
    status: "Offline",
    lastMessage: "See you tomorrow!",
    timestamp: "Yesterday",
    messages: [
      { id: 1, sender: "Bob", text: "Let’s meet up.", time: "9:00 PM" },
    ],
  },
];