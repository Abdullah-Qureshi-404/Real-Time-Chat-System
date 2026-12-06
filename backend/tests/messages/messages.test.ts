/**
 * =========================================================
 * MODULE:   Messages (backend)
 * FEATURES: Send a message (POST /api/message),
 *           read chat history (GET /api/message/:chatId)
 *
 * PURPOSE:
 * Check that messages are saved correctly, that bad messages
 * are refused, that a repeated send never creates a duplicate,
 * and that history comes back in the right order and in pages.
 * =========================================================
 */

import { app, request, createTestUser, loginHeader, openChat, sendMessage, UNKNOWN_ID, TestUser } from "../helpers/test-helpers";
import Message from "../../src/models/messageModel";

let bella: TestUser;
let carlos: TestUser;
let dina: TestUser;
let chat: any; // the chat between Bella and Carlos

beforeAll(async () => {
  bella = await createTestUser("Bella Test");
  carlos = await createTestUser("Carlos Test");
  dina = await createTestUser("Dina Test");
  chat = await openChat(bella, carlos);
});

/** Reads a chat's history. "extra" can add a filter, e.g. "?before=<id>". */
function getHistory(user: TestUser, chatId: string, extra = "") {
  return request(app).get("/api/message/" + chatId + extra).set(loginHeader(user));
}


describe("Messages - Sending", () => {

  /**
   * TEST CASE ID:  BE-MSG-001
   * TITLE:         A valid message is saved and returned with the sender's name
   * MODULE:        Messages
   * TEST DATA:     "Hello Carlos!"
   * EXPECTED:      Status 200. The saved message has the same text,
   *                the chat id, and Bella's name as the sender.
   */
  test("BE-MSG-001 - A valid message is saved and returned with the sender's name", async () => {
    // Step 1: Bella sends a message
    const response = await sendMessage(bella, chat._id, "Hello Carlos!");

    // Step 2: Check the saved message
    const savedMessage = response.body.data;
    expect(response.status).toBe(200);
    expect(savedMessage.content).toBe("Hello Carlos!");
    expect(savedMessage.chatId).toBe(chat._id);
    expect(savedMessage.senderId.name).toBe("Bella Test");
  });


  /**
   * TEST CASE ID:  BE-MSG-002
   * TITLE:         Spaces at the start and end of a message are removed
   * MODULE:        Messages
   * TEST DATA:     "   Hello with spaces   "
   * EXPECTED:      The saved text is "Hello with spaces".
   */
  test("BE-MSG-002 - Spaces at the start and end of a message are removed", async () => {
    const response = await sendMessage(bella, chat._id, "   Hello with spaces   ");

    expect(response.body.data.content).toBe("Hello with spaces");
  });


  /**
   * TEST CASE ID:  BE-MSG-003
   * TITLE:         A message with only spaces is refused
   * MODULE:        Messages
   * TEST DATA:     "     " (only spaces)
   * EXPECTED:      Status 400 and "Messages must be 1 to 4000 characters."
   */
  test("BE-MSG-003 - A message with only spaces is refused", async () => {
    const response = await sendMessage(bella, chat._id, "     ");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Messages must be 1 to 4000 characters.");
  });


  /**
   * TEST CASE ID:  BE-MSG-004
   * TITLE:         A message without any text is refused
   * MODULE:        Messages
   * TEST DATA:     No "content" field at all.
   * EXPECTED:      Status 400 and "Messages must be 1 to 4000 characters."
   */
  test("BE-MSG-004 - A message without any text is refused", async () => {
    const response = await request(app)
      .post("/api/message")
      .set(loginHeader(bella))
      .send({ chatId: chat._id });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Messages must be 1 to 4000 characters.");
  });


  /**
   * TEST CASE ID:  BE-MSG-005
   * TITLE:         A message of exactly 4000 characters is accepted
   * MODULE:        Messages
   * TEST DATA:     4000 letters "a" (the maximum).
   * EXPECTED:      Status 200.
   */
  test("BE-MSG-005 - A message of exactly 4000 characters is accepted", async () => {
    const longText = "a".repeat(4000);

    const response = await sendMessage(bella, chat._id, longText);

    expect(response.status).toBe(200);
  });


  /**
   * TEST CASE ID:  BE-MSG-006
   * TITLE:         A message of 4001 characters is refused
   * MODULE:        Messages
   * TEST DATA:     4001 letters "a" (one over the maximum).
   * EXPECTED:      Status 400.
   */
  test("BE-MSG-006 - A message of 4001 characters is refused", async () => {
    const tooLongText = "a".repeat(4001);

    const response = await sendMessage(bella, chat._id, tooLongText);

    expect(response.status).toBe(400);
  });


  /**
   * TEST CASE ID:  BE-MSG-007
   * TITLE:         Sending to a badly formatted chat id is refused
   * MODULE:        Messages
   * TEST DATA:     chatId "abc".
   * EXPECTED:      Status 400 and "Invalid chat."
   */
  test("BE-MSG-007 - Sending to a badly formatted chat id is refused", async () => {
    const response = await sendMessage(bella, "abc", "Hello");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid chat.");
  });


  /**
   * TEST CASE ID:  BE-MSG-008
   * TITLE:         Sending to a chat that does not exist is refused
   * MODULE:        Messages
   * TEST DATA:     A valid-looking chat id that belongs to no chat.
   * EXPECTED:      Status 404 and "Chat not found."
   */
  test("BE-MSG-008 - Sending to a chat that does not exist is refused", async () => {
    const response = await sendMessage(bella, UNKNOWN_ID, "Hello");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Chat not found.");
  });


  /**
   * TEST CASE ID:  BE-MSG-009
   * TITLE:         Sending the same message twice (same clientId) saves it only once
   * MODULE:        Messages
   * PURPOSE:       When the app retries a failed send, the message must not appear twice.
   * TEST DATA:     The same text and the same clientId, sent two times.
   * EXPECTED:      Both answers have the same message id, and the
   *                chat history has that text only once.
   */
  test("BE-MSG-009 - Sending the same message twice (same clientId) saves it only once", async () => {
    // Step 1: Send the same message two times
    const firstSend = await sendMessage(bella, chat._id, "Retry test", "client-1");
    const secondSend = await sendMessage(bella, chat._id, "Retry test", "client-1");

    // Step 2: Both answers point to the same message
    expect(secondSend.body.data._id).toBe(firstSend.body.data._id);

    // Step 3: The history has the text only once
    const history = await getHistory(bella, chat._id);
    const copies = history.body.messages.filter((message: any) => message.content === "Retry test");
    expect(copies.length).toBe(1);
  });

});


describe("Messages - Chat history", () => {

  let dinaChat: any; // the chat between Bella and Dina, with exactly three messages
  const sentIds: string[] = [];

  beforeAll(async () => {
    dinaChat = await openChat(bella, dina);

    for (const text of ["First", "Second", "Third"]) {
      const response = await sendMessage(bella, dinaChat._id, text);
      sentIds.push(response.body.data._id);
    }
  });


  /**
   * TEST CASE ID:  BE-MSG-010
   * TITLE:         History comes back from oldest to newest
   * MODULE:        Messages
   * TEST DATA:     Bella's token.
   * EXPECTED:      The message ids are in the order they were sent.
   */
  test("BE-MSG-010 - History comes back from oldest to newest", async () => {
    const response = await getHistory(bella, dinaChat._id);
    const receivedIds = response.body.messages.map((message: any) => message._id);

    expect(receivedIds).toEqual(sentIds);
  });


  /**
   * TEST CASE ID:  BE-MSG-011
   * TITLE:         A short chat says there are no older messages to load
   * MODULE:        Messages
   * TEST DATA:     Bella's token.
   * EXPECTED:      "hasMore" is false.
   */
  test("BE-MSG-011 - A short chat says there are no older messages to load", async () => {
    const response = await getHistory(bella, dinaChat._id);

    expect(response.body.hasMore).toBe(false);
  });


  /**
   * TEST CASE ID:  BE-MSG-012
   * TITLE:         "before" returns only messages older than the given one
   * MODULE:        Messages
   * TEST DATA:     before = the id of the third message.
   * EXPECTED:      Only the first and second messages come back.
   */
  test('BE-MSG-012 - "before" returns only messages older than the given one', async () => {
    const thirdMessageId = sentIds[2];

    const response = await getHistory(bella, dinaChat._id, "?before=" + thirdMessageId);
    const receivedIds = response.body.messages.map((message: any) => message._id);

    expect(receivedIds).toEqual([sentIds[0], sentIds[1]]);
  });


  /**
   * TEST CASE ID:  BE-MSG-013
   * TITLE:         A badly formatted "before" value is refused
   * MODULE:        Messages
   * TEST DATA:     before = "abc"
   * EXPECTED:      Status 400 and "Invalid cursor."
   */
  test('BE-MSG-013 - A badly formatted "before" value is refused', async () => {
    const response = await getHistory(bella, dinaChat._id, "?before=abc");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid cursor.");
  });


  /**
   * TEST CASE ID:  BE-MSG-014
   * TITLE:         Reading history with a badly formatted chat id is refused
   * MODULE:        Messages
   * TEST DATA:     Chat id "abc".
   * EXPECTED:      Status 400 and "Invalid chat."
   */
  test("BE-MSG-014 - Reading history with a badly formatted chat id is refused", async () => {
    const response = await getHistory(bella, "abc");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid chat.");
  });


  /**
   * TEST CASE ID:  BE-MSG-015
   * TITLE:         A chat with more than 50 messages loads in pages of 50
   * MODULE:        Messages
   * TEST DATA:     51 messages saved straight to the database.
   * EXPECTED:      Page 1 has the newest 50 and hasMore = true.
   *                Page 2 has the 1 oldest message and hasMore = false.
   */
  test("BE-MSG-015 - A chat with more than 50 messages loads in pages of 50", async () => {
    // Step 1: Save 51 messages ("Message 1" is the oldest)
    const bigChat = await openChat(carlos, dina);
    for (let number = 1; number <= 51; number++) {
      await Message.create({ chatId: bigChat._id, senderId: carlos.id, content: "Message " + number });
    }

    // Step 2: The first page has the newest 50 messages
    const firstPage = await getHistory(carlos, bigChat._id);
    expect(firstPage.body.messages.length).toBe(50);
    expect(firstPage.body.hasMore).toBe(true);

    // Step 3: The next page has the last, oldest message
    const oldestOnFirstPage = firstPage.body.messages[0]._id;
    const secondPage = await getHistory(carlos, bigChat._id, "?before=" + oldestOnFirstPage);
    expect(secondPage.body.messages.length).toBe(1);
    expect(secondPage.body.messages[0].content).toBe("Message 1");
    expect(secondPage.body.hasMore).toBe(false);
  });

});
