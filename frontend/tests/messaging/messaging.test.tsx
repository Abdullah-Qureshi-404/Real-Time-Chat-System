/**
 * =========================================================
 * MODULE:   Messaging (frontend)
 * FEATURES: Reading a chat, sending messages, older messages
 *
 * PURPOSE:
 * Check the open chat on the right: messages are shown,
 * new messages can be sent, failed ones can be retried,
 * and older messages can be loaded.
 * =========================================================
 */

import { fireEvent, screen } from "@testing-library/react";
import { renderApp, openChat, receiveLiveMessage, fakeApi, makeMessage, ME_AS_SENDER } from "../helpers/test-helpers";

/** The box where you type a message. */
function getMessageBox() {
  return screen.getByLabelText("Message");
}

/** The send button. */
function getSendButton() {
  return screen.getByRole("button", { name: "Send message" });
}


describe("Messaging - Reading a chat", () => {

  /**
   * TEST CASE ID:  FE-MSG-001
   * TITLE:         Opening a chat shows its messages
   * MODULE:        Messaging
   * TEST DATA:     The fake server has "Hello" and "How are you?".
   * EXPECTED:      Both messages are shown.
   */
  test("FE-MSG-001 - Opening a chat shows its messages", async () => {
    // Step 1: The fake server has two messages
    const user = await renderApp();
    fakeApi.getChatMessages.mockResolvedValue({
      messages: [
        makeMessage({ id: "m1", chatId: "c1", text: "Hello" }),
        makeMessage({ id: "m2", chatId: "c1", text: "How are you?" }),
      ],
      hasMore: false,
    });

    // Step 2: Open Bella's chat
    await openChat(user, "Bella Stone");

    // Step 3: The messages are shown
    expect(await screen.findByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("How are you?")).toBeInTheDocument();
  });


  /**
   * TEST CASE ID:  FE-MSG-002
   * TITLE:         A loading animation shows while messages load
   * MODULE:        Messaging
   * TEST DATA:     The fake server never answers.
   * EXPECTED:      The "Loading messages" placeholder is shown.
   */
  test("FE-MSG-002 - A loading animation shows while messages load", async () => {
    const user = await renderApp();
    fakeApi.getChatMessages.mockReturnValue(new Promise(() => {})); // never answers

    await openChat(user, "Bella Stone");

    expect(screen.getByLabelText("Loading messages")).toBeInTheDocument();
  });


  /**
   * TEST CASE ID:  FE-MSG-003
   * TITLE:         Messages sent close together are grouped
   * MODULE:        Messaging
   * TEST DATA:     Two messages from Bella, 1 minute apart.
   * EXPECTED:      The second message is joined to the first (class "continued").
   */
  test("FE-MSG-003 - Messages sent close together are grouped", async () => {
    const user = await renderApp();
    fakeApi.getChatMessages.mockResolvedValue({
      messages: [
        makeMessage({ id: "m1", chatId: "c1", text: "First", sentMinutesAgo: 3 }),
        makeMessage({ id: "m2", chatId: "c1", text: "Second", sentMinutesAgo: 2 }),
      ],
      hasMore: false,
    });

    await openChat(user, "Bella Stone");
    const secondMessage = await screen.findByText("Second");
    const firstMessage = screen.getByText("First");

    expect(secondMessage.closest(".message-row")).toHaveClass("continued");
    expect(firstMessage.closest(".message-row")).not.toHaveClass("continued");
  });


  /**
   * TEST CASE ID:  FE-MSG-005
   * TITLE:         A new chat shows a welcome screen with quick starters
   * MODULE:        Messaging
   * TEST DATA:     Carlos's chat, which has no messages.
   * EXPECTED:      "Say hello to Carlos" is shown. Clicking "Hi Carlos!" sends it.
   */
  test("FE-MSG-005 - A new chat shows a welcome screen with quick starters", async () => {
    // Step 1: Open the empty chat
    const user = await renderApp();
    fakeApi.sendMessage.mockResolvedValue(makeMessage({ id: "m9", chatId: "c2", text: "Hi Carlos!", from: ME_AS_SENDER }));
    await openChat(user, "Carlos Ruiz");

    // Step 2: The welcome screen is shown
    expect(await screen.findByRole("heading", { name: "Say hello to Carlos" })).toBeInTheDocument();

    // Step 3: Click a quick starter, it is sent
    await user.click(screen.getByRole("button", { name: "Hi Carlos!" }));
    expect(fakeApi.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ chatId: "c2", content: "Hi Carlos!" }),
      "token-123"
    );
  });

});


describe("Messaging - Sending messages", () => {

  /**
   * TEST CASE ID:  FE-MSG-006
   * TITLE:         Send a message with the Enter key
   * MODULE:        Messaging
   * TEST DATA:     "Hello Bella" then Enter.
   * EXPECTED:      The message is sent and shown, and the box is emptied.
   */
  test("FE-MSG-006 - Send a message with the Enter key", async () => {
    // Step 1: Open Bella's chat
    const user = await renderApp();
    fakeApi.sendMessage.mockResolvedValue(makeMessage({ id: "m9", chatId: "c1", text: "Hello Bella", from: ME_AS_SENDER }));
    await openChat(user, "Bella Stone");

    // Step 2: Type and press Enter
    await user.type(getMessageBox(), "Hello Bella{Enter}");

    // Step 3: It was sent, shown, and the box is empty
    expect(fakeApi.sendMessage).toHaveBeenCalledWith(
      { chatId: "c1", content: "Hello Bella", clientId: expect.any(String) },
      "token-123"
    );
    expect(await screen.findByText("Hello Bella")).toBeInTheDocument();
    expect(getMessageBox()).toHaveValue("");
  });


  /**
   * TEST CASE ID:  FE-MSG-007
   * TITLE:         Shift + Enter makes a new line instead of sending
   * MODULE:        Messaging
   * TEST DATA:     "Line 1", Shift + Enter, "Line 2".
   * EXPECTED:      The box has two lines. Nothing is sent.
   */
  test("FE-MSG-007 - Shift + Enter makes a new line instead of sending", async () => {
    const user = await renderApp();
    await openChat(user, "Bella Stone");

    await user.type(getMessageBox(), "Line 1{Shift>}{Enter}{/Shift}Line 2");

    expect(getMessageBox()).toHaveValue("Line 1\nLine 2");
    expect(fakeApi.sendMessage).not.toHaveBeenCalled();
  });


  /**
   * TEST CASE ID:  FE-MSG-008
   * TITLE:         The send button is disabled when the box is empty
   * MODULE:        Messaging
   * TEST DATA:     Empty box, then only spaces, then "Hi".
   * EXPECTED:      Disabled, still disabled, then enabled.
   */
  test("FE-MSG-008 - The send button is disabled when the box is empty", async () => {
    const user = await renderApp();
    await openChat(user, "Bella Stone");

    // Step 1: Empty box
    expect(getSendButton()).toBeDisabled();

    // Step 2: Only spaces
    await user.type(getMessageBox(), "   ");
    expect(getSendButton()).toBeDisabled();

    // Step 3: Real text
    await user.type(getMessageBox(), "Hi");
    expect(getSendButton()).toBeEnabled();
  });


  /**
   * TEST CASE ID:  FE-MSG-009
   * TITLE:         The message box stops at 4000 characters
   * MODULE:        Messaging
   * EXPECTED:      The box does not accept more than 4000 characters.
   */
  test("FE-MSG-009 - The message box stops at 4000 characters", async () => {
    const user = await renderApp();
    await openChat(user, "Bella Stone");

    expect(getMessageBox()).toHaveAttribute("maxLength", "4000");
  });


  /**
   * TEST CASE ID:  FE-MSG-010
   * TITLE:         A failed send can be retried and is not sent twice
   * MODULE:        Messaging
   * TEST DATA:     The first send fails, the retry works.
   * EXPECTED:      "Not sent." and a Retry button appear. After Retry the
   *                message is shown once, and both tries used the same clientId.
   */
  test("FE-MSG-010 - A failed send can be retried and is not sent twice", async () => {
    // Step 1: The first send fails, the second one works
    const user = await renderApp();
    fakeApi.sendMessage
      .mockRejectedValueOnce(new Error("Can't reach the server."))
      .mockResolvedValueOnce(makeMessage({ id: "m9", chatId: "c1", text: "Retry me", from: ME_AS_SENDER }));
    await openChat(user, "Bella Stone");

    // Step 2: Send the message, it fails
    await user.type(getMessageBox(), "Retry me{Enter}");
    expect(await screen.findByText(/Not sent/)).toBeInTheDocument();

    // Step 3: Press Retry, it works and is shown only once
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Retry me")).toBeInTheDocument();
    expect(screen.queryByText(/Not sent/)).not.toBeInTheDocument();
    expect(screen.getAllByText("Retry me").length).toBe(1);

    // Step 4: Both tries used the same clientId (so the server can't save it twice)
    const firstTry = fakeApi.sendMessage.mock.calls[0][0];
    const secondTry = fakeApi.sendMessage.mock.calls[1][0];
    expect(secondTry.clientId).toBe(firstTry.clientId);
  });

});


describe("Messaging - Older messages and scrolling", () => {

  /**
   * TEST CASE ID:  FE-MSG-011
   * TITLE:         Load earlier messages in a long chat
   * MODULE:        Messaging
   * TEST DATA:     Page 1 has "Newer message" (more exist). Page 2 has "Older message".
   * EXPECTED:      "Load earlier messages" adds "Older message", then the button goes away.
   */
  test("FE-MSG-011 - Load earlier messages in a long chat", async () => {
    // Step 1: The fake server has two pages
    const user = await renderApp();
    fakeApi.getChatMessages
      .mockResolvedValueOnce({ messages: [makeMessage({ id: "m5", chatId: "c1", text: "Newer message" })], hasMore: true })
      .mockResolvedValueOnce({ messages: [makeMessage({ id: "m1", chatId: "c1", text: "Older message", sentMinutesAgo: 30 })], hasMore: false });
    await openChat(user, "Bella Stone");

    // Step 2: Click "Load earlier messages"
    await user.click(await screen.findByRole("button", { name: "Load earlier messages" }));

    // Step 3: The older message is shown and the button is gone
    expect(await screen.findByText("Older message")).toBeInTheDocument();
    expect(fakeApi.getChatMessages).toHaveBeenLastCalledWith("c1", "token-123", "m5");
    expect(screen.queryByRole("button", { name: "Load earlier messages" })).not.toBeInTheDocument();
  });


  /**
   * TEST CASE ID:  FE-MSG-012
   * TITLE:         "New messages" button when you are reading older messages
   * MODULE:        Messaging
   * TEST DATA:     The user scrolled up, then a new message arrives.
   * EXPECTED:      A "New messages" button appears. Clicking it hides it.
   */
  test('FE-MSG-012 - "New messages" button when you are reading older messages', async () => {
    // Step 1: Open a chat with one message
    const user = await renderApp();
    fakeApi.getChatMessages.mockResolvedValue({ messages: [makeMessage({ id: "m1", chatId: "c1", text: "Hello" })], hasMore: false });
    await openChat(user, "Bella Stone");
    await screen.findByText("Hello");

    // Step 2: Pretend the user scrolled to the top of a long list
    const messageList = screen.getByRole("log");
    Object.defineProperty(messageList, "scrollHeight", { configurable: true, value: 2000 });
    Object.defineProperty(messageList, "clientHeight", { configurable: true, value: 500 });
    messageList.scrollTop = 0;
    fireEvent.scroll(messageList);

    // Step 3: A new message arrives, the button appears
    receiveLiveMessage(makeMessage({ id: "m2", chatId: "c1", text: "Are you there?" }));
    const newMessagesButton = await screen.findByRole("button", { name: /New messages/ });

    // Step 4: Click it, it goes away
    await user.click(newMessagesButton);
    expect(screen.queryByRole("button", { name: /New messages/ })).not.toBeInTheDocument();
  });

});
