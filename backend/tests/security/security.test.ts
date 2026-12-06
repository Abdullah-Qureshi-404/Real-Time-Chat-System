/**
 * =========================================================
 * MODULE:   Security (backend)
 * FEATURES: Login tokens, stored passwords
 *
 * PURPOSE:
 * Check that old login tokens stop working and that passwords
 * are never saved as plain text in the database.
 * =========================================================
 */

import jwt from "jsonwebtoken";
import { app, request, createTestUser, uniqueEmail, TEST_PASSWORD } from "../helpers/test-helpers";
import User from "../../src/models/userModel";


describe("Security", () => {

  /**
   * TEST CASE ID:  BE-SEC-001
   * TITLE:         An expired login token is refused
   * MODULE:        Security
   * TEST DATA:     A token that expired one minute ago.
   * EXPECTED:      Status 401 and "Your session expired. Please log in again."
   */
  test("BE-SEC-001 - An expired login token is refused", async () => {
    // Step 1: Make a token that expired one minute ago
    const amir = await createTestUser("Amir Test");
    const oneMinuteAgo = Math.floor(Date.now() / 1000) - 60;
    const expiredToken = jwt.sign({ id: amir.id, email: amir.email, exp: oneMinuteAgo }, "test-secret");

    // Step 2: Try to use it
    const response = await request(app).get("/api/chat").set({ Authorization: "Bearer " + expiredToken });

    // Step 3: It is refused
    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Your session expired. Please log in again.");
  });


  /**
   * TEST CASE ID:  BE-SEC-002
   * TITLE:         Passwords are stored scrambled (hashed), not as plain text
   * MODULE:        Security
   * PURPOSE:       If the database leaks, real passwords must not be readable.
   * TEST DATA:     A new account with the password "Password123".
   * EXPECTED:      The saved password is not "Password123" and looks
   *                like a bcrypt hash (it starts with "$2").
   */
  test("BE-SEC-002 - Passwords are stored scrambled (hashed), not as plain text", async () => {
    // Step 1: Sign up
    const email = uniqueEmail("hash");
    await request(app).post("/api/auth/signup").send({ name: "Hash Check", email: email, password: TEST_PASSWORD });

    // Step 2: Read the saved user straight from the database
    const savedUser = await User.findOne({ email: email });

    // Step 3: The password is scrambled
    expect(savedUser?.password).not.toBe(TEST_PASSWORD);
    expect(savedUser?.password.startsWith("$2")).toBe(true);
  });

});
