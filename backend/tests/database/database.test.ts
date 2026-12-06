/**
 * =========================================================
 * MODULE:   Database (backend)
 * FEATURE:  Indexes on the Chat and Message collections
 *
 * PURPOSE:
 * Indexes keep the database fast and stop duplicates.
 * Check that the important ones exist.
 * =========================================================
 */

import Chat from "../../src/models/chatModel";
import Message from "../../src/models/messageModel";


describe("Database", () => {

  /**
   * TEST CASE ID:  BE-DB-001
   * TITLE:         The database has the indexes that keep chats fast and unique
   * MODULE:        Database
   * EXPECTED:      - Chat: a UNIQUE index on pairKey (one chat per pair of people)
   *                - Chat: an index on participants + updatedAt (fast chat list)
   *                - Message: an index on chatId + _id (fast history)
   *                - Message: a UNIQUE index on senderId + clientId (no duplicate sends)
   */
  test("BE-DB-001 - The database has the indexes that keep chats fast and unique", async () => {
    // Step 1: Read the indexes from the database
    const chatIndexes = await Chat.collection.indexes();
    const messageIndexes = await Message.collection.indexes();

    // Step 2: Look for each important index
    const pairKeyIndex = chatIndexes.find((index) => index.key.pairKey === 1);
    const chatListIndex = chatIndexes.find((index) => index.key.participants === 1 && index.key.updatedAt === -1);
    const historyIndex = messageIndexes.find((index) => index.key.chatId === 1 && index.key._id === -1);
    const noDuplicateIndex = messageIndexes.find((index) => index.key.senderId === 1 && index.key.clientId === 1);

    // Step 3: They all exist, and the two "unique" ones are unique
    expect(pairKeyIndex?.unique).toBe(true);
    expect(chatListIndex).toBeDefined();
    expect(historyIndex).toBeDefined();
    expect(noDuplicateIndex?.unique).toBe(true);
  });

});
