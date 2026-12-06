/**
 * =========================================================
 * MODULE:   Chats (backend)
 * FEATURES: Start a chat (POST /api/chat), list my chats (GET /api/chat)
 *
 * PURPOSE:
 * Check that two people always share exactly one chat, that
 * wrong requests are refused, and that the chat list is correct.
 * =========================================================
 */

import { app, request, createTestUser, loginHeader, openChat, sendMessage, UNKNOWN_ID, TestUser } from "../helpers/test-helpers";

let amir: TestUser;
let bella: TestUser;
let carlos: TestUser;

beforeAll(async () => {
  amir = await createTestUser("Amir Test");
  bella = await createTestUser("Bella Test");
  carlos = await createTestUser("Carlos Test");
});

/** Gets a user's chat list (newest first). */
async function getChatList(user: TestUser) {
  const response = await request(app).get("/api/chat").set(loginHeader(user));
  return response.body.chats;
}


describe("Chats - Start a chat", () => {

  /**
   * TEST CASE ID:  BE-CHAT-001
   * TITLE:         Starting a chat returns a chat with both people in it
   * MODULE:        Chats
   * TEST DATA:     Amir's token and Bella's id.
   * EXPECTED:      Status 200. The chat's participants are Amir and Bella.
   */
  test("BE-CHAT-001 - Starting a chat returns a chat with both people in it", async () => {
    // Step 1: Amir starts a chat with Bella
    const response = await request(app)
      .post("/api/chat")
      .set(loginHeader(amir))
      .send({ userId: bella.id });

    // Step 2: Collect the ids of the people in the chat
    const participantIds = response.body.chat.participants.map((person: any) => person._id);

    // Step 3: Both Amir and Bella are in it
    expect(response.status).toBe(200);
    expect(participantIds).toContain(amir.id);
    expect(participantIds).toContain(bella.id);
  });


  /**
   * TEST CASE ID:  BE-CHAT-002
   * TITLE:         The same two people always get the same chat
   * MODULE:        Chats
   * TEST DATA:     Amir opens a chat with Bella, then Bella opens one with Amir.
   * EXPECTED:      Both get the same chat id.
   */
  test("BE-CHAT-002 - The same two people always get the same chat", async () => {
    const chatStartedByAmir = await openChat(amir, bella);
    const chatStartedByBella = await openChat(bella, amir);

    expect(chatStartedByBella._id).toBe(chatStartedByAmir._id);
  });


  /**
   * TEST CASE ID:  BE-CHAT-003
   * TITLE:         Two "start chat" clicks at the same moment still make only one chat
   * MODULE:        Chats
   * TEST DATA:     Two requests sent at the same time.
   * EXPECTED:      Both answers have the same chat id.
   */
  test('BE-CHAT-003 - Two "start chat" clicks at the same moment still make only one chat', async () => {
    // Step 1: Send both requests at the same time
    const [firstChat, secondChat] = await Promise.all([openChat(amir, carlos), openChat(amir, carlos)]);

    // Step 2: Only one chat was made
    expect(firstChat._id).toBe(secondChat._id);
  });


  /**
   * TEST CASE ID:  BE-CHAT-004
   * TITLE:         You cannot start a chat with yourself
   * MODULE:        Chats
   * TEST DATA:     Amir's own id.
   * EXPECTED:      Status 400 and "You can't start a chat with yourself."
   */
  test("BE-CHAT-004 - You cannot start a chat with yourself", async () => {
    const response = await request(app)
      .post("/api/chat")
      .set(loginHeader(amir))
      .send({ userId: amir.id });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("You can't start a chat with yourself.");
  });


  /**
   * TEST CASE ID:  BE-CHAT-005
   * TITLE:         Starting a chat with a user who does not exist is refused
   * MODULE:        Chats
   * TEST DATA:     A valid-looking id that belongs to nobody.
   * EXPECTED:      Status 404 and "User not found."
   */
  test("BE-CHAT-005 - Starting a chat with a user who does not exist is refused", async () => {
    const response = await request(app)
      .post("/api/chat")
      .set(loginHeader(amir))
      .send({ userId: UNKNOWN_ID });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("User not found.");
  });


  /**
   * TEST CASE ID:  BE-CHAT-006
   * TITLE:         Starting a chat with a badly formatted user id is refused
   * MODULE:        Chats
   * TEST DATA:     userId "abc".
   * EXPECTED:      Status 400 and "Invalid user."
   */
  test("BE-CHAT-006 - Starting a chat with a badly formatted user id is refused", async () => {
    const response = await request(app)
      .post("/api/chat")
      .set(loginHeader(amir))
      .send({ userId: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid user.");
  });


  /**
   * TEST CASE ID:  BE-CHAT-007
   * TITLE:         Starting a chat without a user id is refused
   * MODULE:        Chats
   * TEST DATA:     An empty body.
   * EXPECTED:      Status 400.
   */
  test("BE-CHAT-007 - Starting a chat without a user id is refused", async () => {
    const response = await request(app).post("/api/chat").set(loginHeader(amir)).send({});

    expect(response.status).toBe(400);
  });

});


describe("Chats - My chat list", () => {

  /**
   * TEST CASE ID:  BE-CHAT-008
   * TITLE:         My chat list contains the chats I am part of
   * MODULE:        Chats
   * TEST DATA:     Amir's token.
   * EXPECTED:      The Amir + Bella chat is in Amir's list.
   */
  test("BE-CHAT-008 - My chat list contains the chats I am part of", async () => {
    // Step 1: Make sure the chat exists
    const chat = await openChat(amir, bella);

    // Step 2: Get Amir's chat list and collect the ids
    const chatList = await getChatList(amir);
    const chatIds = chatList.map((item: any) => item._id);

    // Step 3: The chat is in the list
    expect(chatIds).toContain(chat._id);
  });


  /**
   * TEST CASE ID:  BE-CHAT-009
   * TITLE:         The chat with the newest message moves to the top of the list
   * MODULE:        Chats
   * TEST DATA:     One new message in each chat, one after the other.
   * EXPECTED:      After each message, that chat is first in Amir's list.
   */
  test("BE-CHAT-009 - The chat with the newest message moves to the top of the list", async () => {
    const chatWithBella = await openChat(amir, bella);
    const chatWithCarlos = await openChat(amir, carlos);

    // Step 1: Message Bella, then her chat should be first
    await sendMessage(amir, chatWithBella._id, "Hi Bella");
    let chatList = await getChatList(amir);
    expect(chatList[0]._id).toBe(chatWithBella._id);

    // Step 2: Message Carlos, then his chat should be first
    await sendMessage(amir, chatWithCarlos._id, "Hi Carlos");
    chatList = await getChatList(amir);
    expect(chatList[0]._id).toBe(chatWithCarlos._id);
  });


  /**
   * TEST CASE ID:  BE-CHAT-010
   * TITLE:         Each chat in the list shows its last message
   * MODULE:        Chats
   * TEST DATA:     The message "Last message".
   * EXPECTED:      The chat's lastMessage has that text and the sender's name.
   */
  test("BE-CHAT-010 - Each chat in the list shows its last message", async () => {
    // Step 1: Send a message
    const chat = await openChat(amir, carlos);
    await sendMessage(amir, chat._id, "Last message");

    // Step 2: Find the same chat in Amir's list
    const chatList = await getChatList(amir);
    const sameChat = chatList.find((item: any) => item._id === chat._id);

    // Step 3: Check its last message
    expect(sameChat.lastMessage.content).toBe("Last message");
    expect(sameChat.lastMessage.senderId.name).toBe("Amir Test");
  });

});
