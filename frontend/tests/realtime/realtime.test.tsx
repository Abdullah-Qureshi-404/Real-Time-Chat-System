/**
 * =========================================================
 * MODULE:   Real-time (frontend)
 * FEATURES: Live messages, Reconnecting
 *
 * PURPOSE:
 * Check that messages appear without refreshing the page,
 * that two tabs stay in sync, and that nothing is lost when
 * the connection drops and comes back.
 *
 * HOW THESE TESTS WORK:
 * The live connection is fake. receiveLiveMessage() pretends
 * the server sent a message, and reconnect() pretends the
 * connection came back.
 * =========================================================
 */

import { screen, waitFor, within } from "@testing-library/react";
import {
  renderApp, openChat, findChatRow, receiveLiveMessage, reconnect, refuseLiveConnection,
  fakeApi, fakeSocket, makeMessage, ME_AS_SENDER, CARLOS,
} from "../helpers/test-helpers";


describe("Real-time - Live messages", () => {

  /**
   * TEST CASE ID:  FE-RT-001
   * TITLE:         A message appears for the other person without refreshing
   * MODULE:        Real-time
   * TEST DATA:     A live message "Live hello" from Bella.
   * EXPECTED:      It appears in the open chat.
   */
  test("FE-RT-001 - A message appears for the other person without refreshing", async () => {
    // Step 1: Open Bella's chat
    const user = await renderApp();
    await openChat(user, "Bella Stone");

    // Step 2: Bella sends a live message
    receiveLiveMessage(makeMessage({ id: "m2", chatId: "c1", text: "Live hello" }));

    // Step 3: It appears in the message list
    const messageList = screen.getByRole("log");
    expect(await within(messageList).findByText("Live hello")).toBeInTheDocument();
  });


  /**
   * TEST CASE ID:  FE-RT-002
   * TITLE:         The same user in two tabs sees the same messages
   * MODULE:        Real-time
   * TEST DATA:     A message I sent from my other tab, received twice.
   * EXPECTED:      It is shown once, and it does not count as unread.
   */
  test("FE-RT-002 - The same user in two tabs sees the same messages", async () => {
    const user = await renderApp();
    await openChat(user, "Bella Stone");

    // Step 1: My other tab sent a message, and it arrives twice
    const fromMyOtherTab = makeMessage({ id: "m3", chatId: "c1", text: "Sent from my phone", from: ME_AS_SENDER });
    receiveLiveMessage(fromMyOtherTab);
    receiveLiveMessage(fromMyOtherTab);

    // Step 2: It is shown only once
    const messageList = screen.getByRole("log");
    expect(within(messageList).getAllByText("Sent from my phone").length).toBe(1);

    // Step 3: My own message in another chat is not "unread"
    receiveLiveMessage(makeMessage({ id: "m4", chatId: "c2", text: "Note to Carlos", from: ME_AS_SENDER }));
    expect(findChatRow("Carlos Ruiz")).not.toHaveTextContent("unread");
  });


  /**
   * TEST CASE ID:  FE-RT-003
   * TITLE:         A chat started by someone else appears live
   * MODULE:        Real-time
   * TEST DATA:     A live message in a chat the app does not know yet.
   * EXPECTED:      The app loads the chat list again to get the new chat.
   */
  test("FE-RT-003 - A chat started by someone else appears live", async () => {
    await renderApp();

    receiveLiveMessage(makeMessage({ id: "m5", chatId: "c9", text: "Hi, new chat!", from: CARLOS }));

    await waitFor(() => expect(fakeApi.getChats).toHaveBeenCalledTimes(2));
  });


  /**
   * TEST CASE ID:  FE-RT-005
   * TITLE:         The live connection uses the login token
   * MODULE:        Real-time
   * EXPECTED:      connectSocket is called with the saved token.
   */
  test("FE-RT-005 - The live connection uses the login token", async () => {
    await renderApp();

    expect(fakeSocket.connectSocket).toHaveBeenCalledWith("token-123");
  });


  /**
   * TEST CASE ID:  FE-RT-006
   * TITLE:         A refused live connection logs the user out with a message
   * MODULE:        Real-time
   * TEST DATA:     The server refuses the connection ("Unauthorized").
   * EXPECTED:      The log in screen shows "Your session expired. Please log in again."
   */
  test("FE-RT-006 - A refused live connection logs the user out with a message", async () => {
    await renderApp();

    refuseLiveConnection();

    expect(await screen.findByRole("status")).toHaveTextContent("Your session expired. Please log in again.");
  });

});


describe("Real-time - Reconnecting", () => {

  /**
   * TEST CASE ID:  FE-RT-004
   * TITLE:         Messages sent while you were offline appear when you reconnect
   * MODULE:        Real-time
   * TEST DATA:     After reconnecting, the server has "Sent while you were away".
   * EXPECTED:      The app loads the chats and messages again and shows it.
   */
  test("FE-RT-004 - Messages sent while you were offline appear when you reconnect", async () => {
    // Step 1: Open Bella's chat
    const user = await renderApp();
    await openChat(user, "Bella Stone");

    // Step 2: While offline, a message was saved on the server
    fakeApi.getChatMessages.mockResolvedValue({
      messages: [makeMessage({ id: "m6", chatId: "c1", text: "Sent while you were away" })],
      hasMore: false,
    });

    // Step 3: The connection comes back
    reconnect();

    // Step 4: The missed message is shown
    expect(await screen.findByText("Sent while you were away")).toBeInTheDocument();
    expect(fakeApi.getChats).toHaveBeenCalledTimes(2);
  });

});
