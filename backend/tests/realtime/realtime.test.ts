/**
 * =========================================================
 * MODULE:   Real-time (backend)
 * FEATURES: Live connection (Socket.IO), the "messageReceived" event
 *
 * PURPOSE:
 * Check that only logged-in users can open a live connection,
 * that new messages reach the right people instantly, and that
 * outsiders never receive them.
 *
 * TEST USERS: Amir + Dina have a chat. Bella is the outsider.
 * =========================================================
 */

import { createTestUser, openChat, sendMessage, wait, TestUser } from "../helpers/test-helpers";
import { startLiveServer, stopLiveServer, connectLive, disconnectAll, waitForMessage } from "../helpers/live-helpers";

let amir: TestUser;
let dina: TestUser;
let outsider: TestUser; // Bella
let chat: any; // Amir + Dina

beforeAll(async () => {
  await startLiveServer();
  amir = await createTestUser("Amir Test");
  dina = await createTestUser("Dina Test");
  outsider = await createTestUser("Bella Test");
  chat = await openChat(amir, dina);
});

// Close every live connection after each test, so tests do not affect each other.
afterEach(() => {
  disconnectAll();
});

afterAll(async () => {
  await stopLiveServer();
});


describe("Real-time - Connecting", () => {

  /**
   * TEST CASE ID:  BE-RT-001
   * TITLE:         A live connection without a login token is refused
   * MODULE:        Real-time
   * TEST DATA:     No token.
   * EXPECTED:      The connection is refused with "Unauthorized".
   */
  test("BE-RT-001 - A live connection without a login token is refused", async () => {
    const connection = await connectLive();

    expect(connection.connected).toBe(false);
    expect(connection.error).toBe("Unauthorized");
  });


  /**
   * TEST CASE ID:  BE-RT-002
   * TITLE:         A live connection with a fake token is refused
   * MODULE:        Real-time
   * TEST DATA:     Token "fake.token.value".
   * EXPECTED:      The connection is refused with "Unauthorized".
   */
  test("BE-RT-002 - A live connection with a fake token is refused", async () => {
    const connection = await connectLive("fake.token.value");

    expect(connection.connected).toBe(false);
    expect(connection.error).toBe("Unauthorized");
  });


  /**
   * TEST CASE ID:  BE-RT-003
   * TITLE:         A live connection with a valid token is accepted
   * MODULE:        Real-time
   * TEST DATA:     Amir's token.
   * EXPECTED:      The connection is accepted.
   */
  test("BE-RT-003 - A live connection with a valid token is accepted", async () => {
    const connection = await connectLive(amir.token);

    expect(connection.connected).toBe(true);
  });

});


describe("Real-time - Receiving messages", () => {

  /**
   * TEST CASE ID:  BE-RT-004
   * TITLE:         The other person receives a new message instantly
   * MODULE:        Real-time
   * TEST DATA:     Amir sends "Live hello".
   * EXPECTED:      Dina receives "messageReceived" with the same message id.
   */
  test("BE-RT-004 - The other person receives a new message instantly", async () => {
    // Step 1: Dina connects live
    const dinaConnection = await connectLive(dina.token);

    // Step 2: Amir sends a message
    const sent = await sendMessage(amir, chat._id, "Live hello");

    // Step 3: Dina should receive it
    const received = await waitForMessage(dinaConnection, "Live hello");
    expect(received).toBeDefined();
    expect(received._id).toBe(sent.body.data._id);
  });


  /**
   * TEST CASE ID:  BE-RT-005
   * TITLE:         The sender's other devices also receive the message
   * MODULE:        Real-time
   * PURPOSE:       Keeps a second tab or phone in sync.
   * TEST DATA:     Amir sends "Sync check".
   * EXPECTED:      Amir's live connection receives the message too.
   */
  test("BE-RT-005 - The sender's other devices also receive the message", async () => {
    const amirSecondDevice = await connectLive(amir.token);

    await sendMessage(amir, chat._id, "Sync check");

    const received = await waitForMessage(amirSecondDevice, "Sync check");
    expect(received).toBeDefined();
  });


  /**
   * TEST CASE ID:  BE-RT-006
   * TITLE:         A person outside the chat receives nothing
   * MODULE:        Real-time
   * TEST DATA:     Amir sends "Secret".
   * EXPECTED:      Bella (the outsider) receives no events at all.
   */
  test("BE-RT-006 - A person outside the chat receives nothing", async () => {
    // Step 1: Bella and Dina both connect live
    const outsiderConnection = await connectLive(outsider.token);
    const dinaConnection = await connectLive(dina.token);

    // Step 2: Amir sends a message, and we wait until Dina has it
    await sendMessage(amir, chat._id, "Secret");
    await waitForMessage(dinaConnection, "Secret");
    await wait(200);

    // Step 3: Bella got nothing
    expect(outsiderConnection.events.length).toBe(0);
  });


  /**
   * TEST CASE ID:  BE-RT-007
   * TITLE:         A live message includes the sender's name
   * MODULE:        Real-time
   * TEST DATA:     Amir sends "Name check".
   * EXPECTED:      The received message's sender name is "Amir Test".
   */
  test("BE-RT-007 - A live message includes the sender's name", async () => {
    const dinaConnection = await connectLive(dina.token);

    await sendMessage(amir, chat._id, "Name check");

    const received = await waitForMessage(dinaConnection, "Name check");
    expect(received.senderId.name).toBe("Amir Test");
  });

});
