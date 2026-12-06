/**
 * =========================================================
 * MODULE:   Chats (frontend)
 * FEATURES: Chat list, Search, Start a new chat, Unread badges
 *
 * PURPOSE:
 * Check that the chat list on the left shows the right chats,
 * that search works, that new chats can be started, and that
 * unread messages are counted.
 * =========================================================
 */

import { screen, within } from "@testing-library/react";
import {
  renderApp, openChat, findChatRow, receiveLiveMessage, fakeApi,
  makeMessage, makeChatWithBella, makeChatWithCarlos, ME_AS_SENDER, CARLOS, DINA,
} from "../helpers/test-helpers";

/** The list of people you can start a new chat with. */
function getPeopleList() {
  const heading = screen.getByRole("heading", { name: "Start a new chat" });
  return heading.nextElementSibling as HTMLElement;
}

/** The names of the chats in the list, from top to bottom. */
function getChatOrder() {
  const chatList = screen.getAllByRole("list")[0];
  const rows = within(chatList).getAllByRole("button");
  return rows.map((row) => row.textContent);
}


describe("Chats - Chat list", () => {

  /**
   * TEST CASE ID:  FE-CHAT-001
   * TITLE:         The chat list shows each chat's name and last message
   * MODULE:        Chats
   * TEST DATA:     A chat with Bella ("See you soon") and one with Carlos (empty).
   * EXPECTED:      Each row shows the name and the last message,
   *                or "No messages yet".
   */
  test("FE-CHAT-001 - The chat list shows each chat's name and last message", async () => {
    await renderApp();

    expect(findChatRow("Bella Stone")).toHaveTextContent("See you soon");
    expect(findChatRow("Carlos Ruiz")).toHaveTextContent("No messages yet");
  });


  /**
   * TEST CASE ID:  FE-CHAT-002
   * TITLE:         The newest conversation moves to the top
   * MODULE:        Chats
   * TEST DATA:     A new live message from Carlos.
   * EXPECTED:      Carlos's chat moves above Bella's.
   */
  test("FE-CHAT-002 - The newest conversation moves to the top", async () => {
    // Step 1: Bella is first at the start
    await renderApp();
    expect(getChatOrder()[0]).toContain("Bella Stone");

    // Step 2: Carlos sends a message
    receiveLiveMessage(makeMessage({ id: "m2", chatId: "c2", text: "Hey there", from: CARLOS, sentMinutesAgo: 0 }));

    // Step 3: Carlos is now first
    expect(getChatOrder()[0]).toContain("Carlos Ruiz");
  });


  /**
   * TEST CASE ID:  FE-CHAT-003
   * TITLE:         Your own last message starts with "You:"
   * MODULE:        Chats
   * TEST DATA:     A chat whose last message was sent by me: "On my way".
   * EXPECTED:      The row shows "You: On my way".
   */
  test('FE-CHAT-003 - Your own last message starts with "You:"', async () => {
    const chat = makeChatWithBella();
    chat.lastMessage = makeMessage({ id: "m1", chatId: "c1", text: "On my way", from: ME_AS_SENDER });

    await renderApp({ chats: [chat] });

    expect(findChatRow("Bella Stone")).toHaveTextContent("You: On my way");
  });


  /**
   * TEST CASE ID:  FE-CHAT-004
   * TITLE:         The open chat is highlighted
   * MODULE:        Chats
   * EXPECTED:      Only the open chat is marked as the current one.
   */
  test("FE-CHAT-004 - The open chat is highlighted", async () => {
    const user = await renderApp();

    await openChat(user, "Bella Stone");

    expect(findChatRow("Bella Stone")).toHaveAttribute("aria-current", "true");
    expect(findChatRow("Carlos Ruiz")).not.toHaveAttribute("aria-current");
  });


  /**
   * TEST CASE ID:  FE-CHAT-005
   * TITLE:         A brand-new account sees a helpful empty message
   * MODULE:        Chats
   * TEST DATA:     No chats at all.
   * EXPECTED:      "No chats yet. Pick someone below to start one."
   */
  test("FE-CHAT-005 - A brand-new account sees a helpful empty message", async () => {
    await renderApp({ chats: [] });

    expect(await screen.findByText("No chats yet. Pick someone below to start one.")).toBeInTheDocument();
  });

});


describe("Chats - Search", () => {

  /**
   * TEST CASE ID:  FE-CHAT-007
   * TITLE:         Search finds chats and people by name
   * MODULE:        Chats
   * TEST DATA:     "car", then "din".
   * EXPECTED:      "car" shows only Carlos's chat. "din" shows Dina in the people list.
   */
  test("FE-CHAT-007 - Search finds chats and people by name", async () => {
    const user = await renderApp();
    const searchBox = screen.getByLabelText("Search chats and people");

    // Step 1: Search "car"
    await user.type(searchBox, "car");
    expect(findChatRow("Carlos Ruiz")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bella Stone/ })).not.toBeInTheDocument();

    // Step 2: Search "din"
    await user.clear(searchBox);
    await user.type(searchBox, "din");
    expect(getPeopleList()).toHaveTextContent("Dina Ali");
  });


  /**
   * TEST CASE ID:  FE-CHAT-008
   * TITLE:         Search with no match shows a message
   * MODULE:        Chats
   * TEST DATA:     "zzz"
   * EXPECTED:      "No one matches that name."
   */
  test("FE-CHAT-008 - Search with no match shows a message", async () => {
    const user = await renderApp();

    await user.type(screen.getByLabelText("Search chats and people"), "zzz");

    expect(screen.getByText("No one matches that name.")).toBeInTheDocument();
  });


  /**
   * TEST CASE ID:  FE-CHAT-009
   * TITLE:         Keyboard shortcuts for search ("/" and Esc)
   * MODULE:        Chats
   * EXPECTED:      "/" puts the cursor in the search box. Esc empties it.
   */
  test('FE-CHAT-009 - Keyboard shortcuts for search ("/" and Esc)', async () => {
    const user = await renderApp();
    const searchBox = screen.getByLabelText("Search chats and people");

    // Step 1: Press "/"
    await user.keyboard("/");
    expect(searchBox).toHaveFocus();

    // Step 2: Type something, then press Esc
    await user.type(searchBox, "bel");
    await user.keyboard("{Escape}");
    expect(searchBox).toHaveValue("");
  });

});


describe("Chats - Start a new chat", () => {

  /**
   * TEST CASE ID:  FE-CHAT-010
   * TITLE:         Start a chat with someone new
   * MODULE:        Chats
   * TEST DATA:     Click "Dina Ali" in the people list.
   * EXPECTED:      The new chat with Dina opens.
   */
  test("FE-CHAT-010 - Start a chat with someone new", async () => {
    // Step 1: The fake server will create the chat
    const user = await renderApp();
    fakeApi.createChat.mockResolvedValue({ _id: "c3", participants: [ME_AS_SENDER, DINA], updatedAt: new Date().toISOString() });

    // Step 2: Click Dina
    await user.click(within(getPeopleList()).getByRole("button", { name: /Dina Ali/ }));

    // Step 3: The chat with Dina is open
    expect(await screen.findByRole("heading", { level: 2, name: "Dina Ali" })).toBeInTheDocument();
    expect(fakeApi.createChat).toHaveBeenCalledWith("u4", "token-123");
  });


  /**
   * TEST CASE ID:  FE-CHAT-011
   * TITLE:         People you already chat with are not offered again
   * MODULE:        Chats
   * EXPECTED:      The people list has Dina, but not Bella or Carlos.
   */
  test("FE-CHAT-011 - People you already chat with are not offered again", async () => {
    await renderApp();

    expect(getPeopleList()).toHaveTextContent("Dina Ali");
    expect(getPeopleList()).not.toHaveTextContent("Bella Stone");
    expect(getPeopleList()).not.toHaveTextContent("Carlos Ruiz");
  });

});


describe("Chats - Unread messages", () => {

  /**
   * TEST CASE ID:  FE-CHAT-012
   * TITLE:         A new message in another chat shows an unread badge
   * MODULE:        Chats
   * TEST DATA:     A live message from Bella while her chat is closed.
   * EXPECTED:      Bella's row shows "1 unread" and the tab title is "(1) Chat".
   */
  test("FE-CHAT-012 - A new message in another chat shows an unread badge", async () => {
    await renderApp();

    receiveLiveMessage(makeMessage({ id: "m2", chatId: "c1", text: "Are you there?" }));

    expect(findChatRow("Bella Stone")).toHaveTextContent("1 unread");
    expect(document.title).toBe("(1) Chat");
  });


  /**
   * TEST CASE ID:  FE-CHAT-013
   * TITLE:         Opening the chat clears its unread badge
   * MODULE:        Chats
   * EXPECTED:      After opening Bella's chat, the badge is gone.
   */
  test("FE-CHAT-013 - Opening the chat clears its unread badge", async () => {
    // Step 1: A message arrives, so there is a badge
    const user = await renderApp({ chats: [makeChatWithBella(), makeChatWithCarlos()] });
    receiveLiveMessage(makeMessage({ id: "m2", chatId: "c1", text: "Are you there?" }));

    // Step 2: Open the chat
    await openChat(user, "Bella Stone");

    // Step 3: The badge is gone
    expect(findChatRow("Bella Stone")).not.toHaveTextContent("unread");
    expect(document.title).toBe("Chat");
  });

});
