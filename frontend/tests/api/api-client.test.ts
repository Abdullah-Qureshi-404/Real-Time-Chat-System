/**
 * =========================================================
 * MODULE:   API client (frontend)
 * FILE UNDER TEST: src/lib/api.ts
 *
 * PURPOSE:
 * Check that the website talks to the backend correctly:
 * the right address, the login token, and clear errors.
 *
 * HOW THESE TESTS WORK:
 * "fetch" (the browser's way to call a server) is replaced by
 * a fake, so we can see what was sent and decide the answer.
 * =========================================================
 */

import { AuthError, getChatMessages, getChats, login, sendMessage } from "../../src/lib/api";

// The fake "fetch".
const fakeFetch = jest.fn();
global.fetch = fakeFetch;

/** Makes the fake server answer the next request with this status and body. */
function serverAnswers(status: number, body: unknown) {
  fakeFetch.mockResolvedValueOnce({
    ok: status < 400,
    status: status,
    json: async () => body,
  });
}

beforeEach(() => {
  fakeFetch.mockReset();
});


describe("API client", () => {

  /**
   * TEST CASE ID:  FE-API-001
   * TITLE:         Log in sends the email and password to the backend
   * MODULE:        API client
   * TEST DATA:     a@test.dev / Password123
   * EXPECTED:      A POST to http://api.test/api/auth/login with the details as JSON.
   *                (http://api.test is the test backend address.)
   */
  test("FE-API-001 - Log in sends the email and password to the backend", async () => {
    // Step 1: Log in
    serverAnswers(200, { token: "t", user: { id: "u1" } });
    await login({ email: "a@test.dev", password: "Password123" });

    // Step 2: Check what was sent
    const [address, options] = fakeFetch.mock.calls[0];
    expect(address).toBe("http://api.test/api/auth/login");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ email: "a@test.dev", password: "Password123" });
  });


  /**
   * TEST CASE ID:  FE-API-002
   * TITLE:         Protected requests send the login token
   * MODULE:        API client
   * TEST DATA:     Token "token-123".
   * EXPECTED:      The header is "Authorization: Bearer token-123" and the chats come back.
   */
  test("FE-API-002 - Protected requests send the login token", async () => {
    serverAnswers(200, { chats: [{ _id: "c1" }] });

    const chats = await getChats("token-123");

    expect(chats).toEqual([{ _id: "c1" }]);
    expect(fakeFetch.mock.calls[0][1].headers.Authorization).toBe("Bearer token-123");
  });


  /**
   * TEST CASE ID:  FE-API-003
   * TITLE:         Loading older messages adds "before" to the address
   * MODULE:        API client
   * TEST DATA:     Chat "c1", before message "m5".
   * EXPECTED:      The address ends with /api/message/c1?before=m5
   */
  test('FE-API-003 - Loading older messages adds "before" to the address', async () => {
    serverAnswers(200, { messages: [], hasMore: false });

    await getChatMessages("c1", "token-123", "m5");

    expect(fakeFetch.mock.calls[0][0]).toBe("http://api.test/api/message/c1?before=m5");
  });


  /**
   * TEST CASE ID:  FE-API-004
   * TITLE:         Sending a message sends the clientId and returns the saved message
   * MODULE:        API client
   * TEST DATA:     Chat "c1", text "Hi", clientId "abc".
   * EXPECTED:      All three are sent, and the saved message comes back.
   */
  test("FE-API-004 - Sending a message sends the clientId and returns the saved message", async () => {
    serverAnswers(200, { data: { _id: "m1", content: "Hi" } });

    const savedMessage = await sendMessage({ chatId: "c1", content: "Hi", clientId: "abc" }, "token-123");

    expect(savedMessage).toEqual({ _id: "m1", content: "Hi" });
    expect(JSON.parse(fakeFetch.mock.calls[0][1].body)).toEqual({ chatId: "c1", content: "Hi", clientId: "abc" });
  });


  /**
   * TEST CASE ID:  FE-API-005
   * TITLE:         An expired login gives an AuthError (so the app logs out)
   * MODULE:        API client
   * TEST DATA:     The server answers 401 to a request with a token.
   * EXPECTED:      The error is an AuthError.
   */
  test("FE-API-005 - An expired login gives an AuthError (so the app logs out)", async () => {
    serverAnswers(401, { message: "Your session expired. Please log in again." });

    await expect(getChats("old-token")).rejects.toBeInstanceOf(AuthError);
  });


  /**
   * TEST CASE ID:  FE-API-006
   * TITLE:         A wrong password shows the server's message (not a logout)
   * MODULE:        API client
   * TEST DATA:     The server answers 401 to a log in (no token).
   * EXPECTED:      A normal error with "Invalid email or password."
   */
  test("FE-API-006 - A wrong password shows the server's message (not a logout)", async () => {
    serverAnswers(401, { message: "Invalid email or password." });

    await expect(login({ email: "a@test.dev", password: "wrong" })).rejects.toThrow("Invalid email or password.");
  });


  /**
   * TEST CASE ID:  FE-API-007
   * TITLE:         No internet connection gives a clear message
   * MODULE:        API client
   * TEST DATA:     fetch fails (the server can't be reached).
   * EXPECTED:      "Can't reach the server. Check your connection and try again."
   */
  test("FE-API-007 - No internet connection gives a clear message", async () => {
    fakeFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(getChats("t")).rejects.toThrow("Can't reach the server. Check your connection and try again.");
  });


  /**
   * TEST CASE ID:  FE-API-008
   * TITLE:         A server error without details gives a friendly message
   * MODULE:        API client
   * TEST DATA:     The server answers 500 with no JSON.
   * EXPECTED:      "Something went wrong. Please try again."
   */
  test("FE-API-008 - A server error without details gives a friendly message", async () => {
    fakeFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error("not JSON");
      },
    });

    await expect(getChats("t")).rejects.toThrow("Something went wrong. Please try again.");
  });

});
