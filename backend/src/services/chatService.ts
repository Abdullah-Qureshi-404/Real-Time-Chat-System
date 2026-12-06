import Chat from "../models/chatModel";

// Returns the chat only if the user is one of its participants.
export const findChatForUser = (chatId: string, userId: string) =>
  Chat.findOne({ _id: chatId, participants: userId });
