/**
 * =========================================================
 * MODULE:   Authentication (backend)
 * FEATURES: Sign up (POST /api/auth/signup), Log in (POST /api/auth/login)
 *
 * PURPOSE:
 * Check that people can create an account and log in, and
 * that wrong or missing details are refused with a clear message.
 *
 * HOW THESE TESTS WORK:
 * Each test sends a request to the backend and checks the
 * answer: the status code and the message.
 * =========================================================
 */

import { app, request, createTestUser, uniqueEmail, loginHeader, TEST_PASSWORD, TestUser } from "../helpers/test-helpers";

let amir: TestUser;
let bella: TestUser;
let carlos: TestUser;

// Before all tests: create three users that already have accounts.
beforeAll(async () => {
  amir = await createTestUser("Amir Test");
  bella = await createTestUser("Bella Test");
  carlos = await createTestUser("Carlos Test");
});


describe("Authentication - Sign up", () => {

  /**
   * TEST CASE ID:  BE-AUTH-001
   * TITLE:         Sign up works with valid details
   * MODULE:        Authentication
   * PURPOSE:       A new person must be able to create an account.
   * TEST DATA:     A new name, a new email, a password with 8+ characters.
   * EXPECTED:      Status 201. The answer has a login token and the
   *                user's name, but never the password.
   */
  test("BE-AUTH-001 - Sign up works with valid details", async () => {
    // Step 1: Prepare a brand-new user
    const newUser = { name: "Sara Test", email: uniqueEmail("sara"), password: TEST_PASSWORD };

    // Step 2: Send the sign-up request
    const response = await request(app).post("/api/auth/signup").send(newUser);

    // Step 3: Check the answer
    expect(response.status).toBe(201);
    expect(response.body.token).toBeTruthy();
    expect(response.body.user.name).toBe("Sara Test");
    expect(response.body.user.password).toBeUndefined();
  });


  /**
   * TEST CASE ID:  BE-AUTH-002
   * TITLE:         A new user cannot make themselves an admin
   * MODULE:        Authentication
   * PURPOSE:       Nobody should be able to give themselves extra rights.
   * TEST DATA:     Valid sign-up details plus role: "admin".
   * EXPECTED:      The account is created with the normal role "user".
   */
  test("BE-AUTH-002 - A new user cannot make themselves an admin", async () => {
    // Step 1: Sign up and ask for the admin role
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Admin Hopeful", email: uniqueEmail("hopeful"), password: TEST_PASSWORD, role: "admin" });

    // Step 2: The role must still be "user"
    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("user");
  });


  /**
   * TEST CASE ID:  BE-AUTH-003
   * TITLE:         Sign up is refused for an email that is already used
   * MODULE:        Authentication
   * PURPOSE:       One email can only belong to one account.
   * TEST DATA:     The same email as Amir's account.
   * EXPECTED:      Status 409 and "An account with this email already exists."
   */
  test("BE-AUTH-003 - Sign up is refused for an email that is already used", async () => {
    // Step 1: Try to sign up again with Amir's email
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Second Owner", email: amir.email, password: TEST_PASSWORD });

    // Step 2: The server refuses it
    expect(response.status).toBe(409);
    expect(response.body.message).toBe("An account with this email already exists.");
  });


  /**
   * TEST CASE ID:  BE-AUTH-004
   * TITLE:         Emails are not case-sensitive (uppercase copy is refused)
   * MODULE:        Authentication
   * PURPOSE:       "BELLA@..." and "bella@..." are the same email.
   * TEST DATA:     Bella's email written in CAPITAL letters.
   * EXPECTED:      Status 409.
   */
  test("BE-AUTH-004 - Emails are not case-sensitive (uppercase copy is refused)", async () => {
    // Step 1: Sign up with Bella's email in capital letters
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Case Copy", email: bella.email.toUpperCase(), password: TEST_PASSWORD });

    // Step 2: The server refuses it
    expect(response.status).toBe(409);
  });


  /**
   * TEST CASE ID:  BE-AUTH-005
   * TITLE:         Sign up is refused when the password is too short (7 characters)
   * MODULE:        Authentication
   * TEST DATA:     Password "Pass123" (one below the minimum of 8).
   * EXPECTED:      Status 400 and "Password must be at least 8 characters."
   */
  test("BE-AUTH-005 - Sign up is refused when the password is too short (7 characters)", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Short Password", email: uniqueEmail("short"), password: "Pass123" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Password must be at least 8 characters.");
  });


  /**
   * TEST CASE ID:  BE-AUTH-006
   * TITLE:         Sign up works when the password is exactly 8 characters
   * MODULE:        Authentication
   * TEST DATA:     Password "Pass1234" (exactly the minimum).
   * EXPECTED:      Status 201.
   */
  test("BE-AUTH-006 - Sign up works when the password is exactly 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Exact Length", email: uniqueEmail("exact"), password: "Pass1234" });

    expect(response.status).toBe(201);
  });


  /**
   * TEST CASE ID:  BE-AUTH-007
   * TITLE:         Sign up is refused when the email is not valid
   * MODULE:        Authentication
   * TEST DATA:     Email "not-an-email".
   * EXPECTED:      Status 400 and "Enter a valid email address."
   */
  test("BE-AUTH-007 - Sign up is refused when the email is not valid", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Bad Email", email: "not-an-email", password: TEST_PASSWORD });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Enter a valid email address.");
  });


  /**
   * TEST CASE ID:  BE-AUTH-008
   * TITLE:         Sign up is refused when the name is too short (2 characters)
   * MODULE:        Authentication
   * TEST DATA:     Name "Al" (the minimum is 3 characters).
   * EXPECTED:      Status 400 and "Name must be 3 to 50 characters."
   */
  test("BE-AUTH-008 - Sign up is refused when the name is too short (2 characters)", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Al", email: uniqueEmail("al"), password: TEST_PASSWORD });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Name must be 3 to 50 characters.");
  });

});


describe("Authentication - Log in", () => {

  /**
   * TEST CASE ID:  BE-AUTH-009
   * TITLE:         Log in works with the correct email and password
   * MODULE:        Authentication
   * TEST DATA:     Carlos's email and password.
   * EXPECTED:      Status 200, a login token and Carlos's email.
   */
  test("BE-AUTH-009 - Log in works with the correct email and password", async () => {
    // Step 1: Log in as Carlos
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: carlos.email, password: TEST_PASSWORD });

    // Step 2: Check the answer
    expect(response.status).toBe(200);
    expect(response.body.token).toBeTruthy();
    expect(response.body.user.email).toBe(carlos.email);
  });


  /**
   * TEST CASE ID:  BE-AUTH-010
   * TITLE:         Log in is refused with a wrong password
   * MODULE:        Authentication
   * TEST DATA:     Carlos's email with the password "WrongPassword1".
   * EXPECTED:      Status 401 and "Invalid email or password."
   */
  test("BE-AUTH-010 - Log in is refused with a wrong password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: carlos.email, password: "WrongPassword1" });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password.");
  });


  /**
   * TEST CASE ID:  BE-AUTH-011
   * TITLE:         An unknown email gives the same message as a wrong password
   * MODULE:        Authentication
   * PURPOSE:       The message must not tell attackers which emails have accounts.
   * TEST DATA:     An email that has never signed up.
   * EXPECTED:      Status 401 and "Invalid email or password."
   */
  test("BE-AUTH-011 - An unknown email gives the same message as a wrong password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: uniqueEmail("nobody"), password: TEST_PASSWORD });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password.");
  });


  /**
   * TEST CASE ID:  BE-AUTH-012
   * TITLE:         Log in is refused when the password is missing
   * MODULE:        Authentication
   * TEST DATA:     An email and no password.
   * EXPECTED:      Status 400 and "Enter your password."
   */
  test("BE-AUTH-012 - Log in is refused when the password is missing", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: uniqueEmail("nopassword") });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Enter your password.");
  });


  /**
   * TEST CASE ID:  BE-AUTH-013
   * TITLE:         The login token opens protected pages
   * MODULE:        Authentication
   * TEST DATA:     Amir's login token.
   * EXPECTED:      GET /api/chat answers with status 200.
   */
  test("BE-AUTH-013 - The login token opens protected pages", async () => {
    const response = await request(app).get("/api/chat").set(loginHeader(amir));

    expect(response.status).toBe(200);
  });

});
