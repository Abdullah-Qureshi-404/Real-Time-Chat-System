/**
 * =========================================================
 * MODULE:   Permissions (backend)
 * FEATURES: Login required, private chats
 *
 * PURPOSE:
 * Check that nobody can use the app without logging in, and
 * that a person who is NOT in a chat can never read or write
 * its messages.
 *
 * TEST USERS: Carlos + Dina have a chat. Amir is the outsider.
 * =========================================================
 */

import { app, request, createTestUser, loginHeader, openChat, sendMessage, TestUser } from "../helpers/test-helpers";
import Message from "../../src/models/messageModel";

let outsider: TestUser; // Amir
let carlos: TestUser;
let privateChat: any; // Carlos + Dina

beforeAll(async () => {
  outsider = await createTestUser("Amir Test");
  carlos = await createTestUser("Carlos Test");
  const dina = await createTestUser("Dina Test");

  privateChat = await openChat(carlos, dina);
  await sendMessage(carlos, privateChat._id, "This is private");
});


describe("Permissions - Login is required", () => {

  /**
   * TEST CASE ID:  BE-PERM-001
   * TITLE:         The chat list cannot be opened without a login token
   * MODULE:        Permissions
   * TEST DATA:     No token.
   * EXPECTED:      Status 401 and "Please log in to continue."
   */
  test("BE-PERM-001 - The chat list cannot be opened without a login token", async () => {
    const response = await request(app).get("/api/chat");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Please log in to continue.");
  });


  /**
   * TEST CASE ID:  BE-PERM-002
   * TITLE:         A login header in the wrong format is refused
   * MODULE:        Permissions
   * TEST DATA:     Header "Authorization: Token abc" (it must start with "Bearer").
   * EXPECTED:      Status 401.
   */
  test("BE-PERM-002 - A login header in the wrong format is refused", async () => {
    const response = await request(app).get("/api/chat").set({ Authorization: "Token abc" });

    expect(response.status).toBe(401);
  });


  /**
   * TEST CASE ID:  BE-PERM-003
   * TITLE:         A fake login token is refused
   * MODULE:        Permissions
   * TEST DATA:     Token "fake.token.value".
   * EXPECTED:      Status 401 and "Your session expired. Please log in again."
   */
  test("BE-PERM-003 - A fake login token is refused", async () => {
    const response = await request(app).get("/api/chat").set({ Authorization: "Bearer fake.token.value" });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Your session expired. Please log in again.");
  });


  /**
   * TEST CASE ID:  BE-PERM-004
   * TITLE:         The people list cannot be opened without a login token
   * MODULE:        Permissions
   * TEST DATA:     No token.
   * EXPECTED:      Status 401.
   */
  test("BE-PERM-004 - The people list cannot be opened without a login token", async () => {
    const response = await request(app).get("/api/auth/users");

    expect(response.status).toBe(401);
  });

});


describe("Permissions - Private chats", () => {

  /**
   * TEST CASE ID:  BE-PERM-005
   * TITLE:         A person in the chat can read its messages
   * MODULE:        Permissions
   * PURPOSE:       A normal case, to show the next tests fail for the right reason.
   * TEST DATA:     Carlos's token.
   * EXPECTED:      Status 200 and "This is private" is in the list.
   */
  test("BE-PERM-005 - A person in the chat can read its messages", async () => {
    const response = await request(app).get("/api/message/" + privateChat._id).set(loginHeader(carlos));
    const texts = response.body.messages.map((message: any) => message.content);

    expect(response.status).toBe(200);
    expect(texts).toContain("This is private");
  });


  /**
   * TEST CASE ID:  BE-PERM-006
   * TITLE:         An outsider cannot read someone else's chat
   * MODULE:        Permissions
   * TEST DATA:     Amir's token and the Carlos + Dina chat id.
   * EXPECTED:      Status 404 and "Chat not found." No messages are returned.
   */
  test("BE-PERM-006 - An outsider cannot read someone else's chat", async () => {
    const response = await request(app).get("/api/message/" + privateChat._id).set(loginHeader(outsider));

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Chat not found.");
    expect(response.body.messages).toBeUndefined();
  });


  /**
   * TEST CASE ID:  BE-PERM-007
   * TITLE:         An outsider cannot send a message into someone else's chat
   * MODULE:        Permissions
   * TEST DATA:     Amir's token, the Carlos + Dina chat id, "Let me in".
   * EXPECTED:      Status 404, and the message is not saved.
   */
  test("BE-PERM-007 - An outsider cannot send a message into someone else's chat", async () => {
    // Step 1: Amir tries to send a message
    const response = await sendMessage(outsider, privateChat._id, "Let me in");

    // Step 2: The server refuses it
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Chat not found.");

    // Step 3: Nothing was saved
    const savedCount = await Message.countDocuments({ content: "Let me in" });
    expect(savedCount).toBe(0);
  });


  /**
   * TEST CASE ID:  BE-PERM-008
   * TITLE:         An outsider does not see someone else's chat in their list
   * MODULE:        Permissions
   * TEST DATA:     Amir's token.
   * EXPECTED:      The Carlos + Dina chat is not in Amir's chat list.
   */
  test("BE-PERM-008 - An outsider does not see someone else's chat in their list", async () => {
    const response = await request(app).get("/api/chat").set(loginHeader(outsider));
    const chatIds = response.body.chats.map((chat: any) => chat._id);

    expect(chatIds).not.toContain(privateChat._id);
  });

});
