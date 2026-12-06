/**
 * =========================================================
 * MODULE:   Errors and accessibility (frontend)
 * FEATURES: Error banner, names for screen readers
 *
 * PURPOSE:
 * Check that errors are shown clearly and can be closed, and
 * that buttons and boxes have names a screen reader can say.
 *
 * NOTE: Screen sizes (phone/desktop layout) and reduced motion
 * can't be checked here. Check them by hand in the browser.
 * =========================================================
 */

import { screen } from "@testing-library/react";
import { renderApp, openChat, fakeApi } from "../helpers/test-helpers";


describe("Errors", () => {

  /**
   * TEST CASE ID:  FE-UI-004
   * TITLE:         An error banner appears and can be closed
   * MODULE:        Errors and accessibility
   * TEST DATA:     Starting a chat fails on the server.
   * EXPECTED:      A red banner shows the error. "Dismiss" closes it.
   */
  test("FE-UI-004 - An error banner appears and can be closed", async () => {
    // Step 1: The fake server will fail
    const user = await renderApp();
    fakeApi.createChat.mockRejectedValue(new Error("Something went wrong. Please try again."));

    // Step 2: Try to start a chat with Dina
    await user.click(screen.getByRole("button", { name: /Dina Ali/ }));

    // Step 3: The banner is shown
    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong. Please try again.");

    // Step 4: Close it
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

});


describe("Accessibility", () => {

  /**
   * TEST CASE ID:  FE-UI-006
   * TITLE:         A screen reader announces buttons with clear names
   * MODULE:        Errors and accessibility
   * EXPECTED:      The icon buttons, the search box, the message box and
   *                the message list all have clear names.
   */
  test("FE-UI-006 - A screen reader announces buttons with clear names", async () => {
    const user = await renderApp();
    await openChat(user, "Bella Stone");

    // Buttons that only show an icon still have a name
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to chats" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send message" })).toBeInTheDocument();

    // Boxes and lists have names too
    expect(screen.getByRole("searchbox", { name: "Search chats and people" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Message" })).toBeInTheDocument();
    expect(screen.getByRole("log", { name: "Messages" })).toBeInTheDocument();
  });

});
