/**
 * =========================================================
 * MODULE:   Rate limits (backend)
 * FEATURES: Log in limit (20 per 15 minutes), send limit (60 per minute)
 *
 * PURPOSE:
 * Check that the server blocks someone who tries too many
 * times, for example to guess a password or to spam messages.
 *
 * Each test file starts the app fresh, so the limits start at zero here.
 * =========================================================
 */

import { app, request, createTestUser, openChat, sendMessage } from "../helpers/test-helpers";


describe("Rate limits", () => {

  /**
   * TEST CASE ID:  BE-RATE-001
   * TITLE:         Too many log in attempts are blocked for a while
   * MODULE:        Rate limits
   * TEST DATA:     21 log in attempts with a wrong password.
   * EXPECTED:      Attempts 1 to 20 get 401 (wrong password).
   *                Attempt 21 gets 429 (too many requests).
   */
  test("BE-RATE-001 - Too many log in attempts are blocked for a while", async () => {
    const wrongLogin = { email: "someone@test.dev", password: "WrongPassword1" };

    // Step 1: Try to log in 20 times. Each one is just a wrong password.
    for (let attempt = 1; attempt <= 20; attempt++) {
      const response = await request(app).post("/api/auth/login").send(wrongLogin);
      expect(response.status).toBe(401);
    }

    // Step 2: The 21st attempt is blocked
    const blocked = await request(app).post("/api/auth/login").send(wrongLogin);
    expect(blocked.status).toBe(429);
  });


  /**
   * TEST CASE ID:  BE-RATE-002
   * TITLE:         Sending more than 60 messages in one minute is blocked
   * MODULE:        Rate limits
   * TEST DATA:     61 messages sent quickly.
   * EXPECTED:      Messages 1 to 60 are sent. Message 61 gets 429 and
   *                "You're sending messages too fast. Please slow down."
   */
  test("BE-RATE-002 - Sending more than 60 messages in one minute is blocked", async () => {
    const amir = await createTestUser("Amir Test");
    const bella = await createTestUser("Bella Test");
    const chat = await openChat(amir, bella);

    // Step 1: Send 60 messages. All of them are accepted.
    for (let number = 1; number <= 60; number++) {
      const response = await sendMessage(amir, chat._id, "Message " + number);
      expect(response.status).toBe(200);
    }

    // Step 2: Message 61 is blocked
    const blocked = await sendMessage(amir, chat._id, "One too many");
    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toBe("You're sending messages too fast. Please slow down.");
  });

});
