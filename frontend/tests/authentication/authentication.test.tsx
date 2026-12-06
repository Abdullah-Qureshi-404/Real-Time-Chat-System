/**
 * =========================================================
 * MODULE:   Authentication (frontend)
 * FEATURES: Log in, Sign up, Log out, staying logged in
 *
 * PURPOSE:
 * Check the log in and sign up screen: the forms, the error
 * messages, and what happens to the saved login.
 *
 * HOW THESE TESTS WORK:
 * The app is shown in a test browser. The server is fake,
 * so each test decides what the "server" answers.
 * =========================================================
 */

import { screen } from "@testing-library/react";
import { AuthError } from "../../src/lib/api";
import { renderApp, fakeApi, fakeSocket, ME } from "../helpers/test-helpers";


describe("Authentication - Log in", () => {

  /**
   * TEST CASE ID:  FE-AUTH-001
   * TITLE:         Log in with the correct email and password
   * MODULE:        Authentication
   * TEST DATA:     amir@test.dev / Password123
   * EXPECTED:      The chat screen opens and the login is saved.
   */
  test("FE-AUTH-001 - Log in with the correct email and password", async () => {
    // Step 1: Open the app (not logged in yet)
    const user = await renderApp({ loggedIn: false });
    fakeApi.login.mockResolvedValue({ token: "token-abc", user: ME });

    // Step 2: Fill in the form and press "Log in"
    await user.type(screen.getByLabelText("Email"), "amir@test.dev");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    // Step 3: The chat screen opens
    expect(await screen.findByRole("heading", { name: /Messages/ })).toBeInTheDocument();

    // Step 4: The right details were sent and the login was saved
    expect(fakeApi.login).toHaveBeenCalledWith({ email: "amir@test.dev", password: "Password123" });
    expect(localStorage.getItem("token")).toBe("token-abc");
  });


  /**
   * TEST CASE ID:  FE-AUTH-002
   * TITLE:         Log in with a wrong password shows an error
   * MODULE:        Authentication
   * TEST DATA:     amir@test.dev / WrongPassword1
   * EXPECTED:      "Invalid email or password." is shown and the user
   *                stays on the log in screen.
   */
  test("FE-AUTH-002 - Log in with a wrong password shows an error", async () => {
    // Step 1: The fake server will refuse the password
    const user = await renderApp({ loggedIn: false });
    fakeApi.login.mockRejectedValue(new Error("Invalid email or password."));

    // Step 2: Try to log in
    await user.type(screen.getByLabelText("Email"), "amir@test.dev");
    await user.type(screen.getByLabelText("Password"), "WrongPassword1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    // Step 3: The error is shown and we are still on the log in screen
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });


  /**
   * TEST CASE ID:  FE-AUTH-003
   * TITLE:         Log in with an empty email is blocked
   * MODULE:        Authentication
   * TEST DATA:     Nothing typed in the email box.
   * EXPECTED:      The email box is required and marked as invalid.
   */
  test("FE-AUTH-003 - Log in with an empty email is blocked", async () => {
    await renderApp({ loggedIn: false });

    const emailBox = screen.getByLabelText("Email");
    expect(emailBox).toBeRequired();
    expect(emailBox).toBeInvalid();
  });

});


describe("Authentication - Sign up", () => {

  /**
   * TEST CASE ID:  FE-AUTH-004
   * TITLE:         Create a new account
   * MODULE:        Authentication
   * TEST DATA:     Amir Khan / amir@test.dev / Password123
   * EXPECTED:      The account is created and the chat screen opens.
   */
  test("FE-AUTH-004 - Create a new account", async () => {
    // Step 1: Open the sign up form
    const user = await renderApp({ loggedIn: false });
    fakeApi.signup.mockResolvedValue({ token: "token-new", user: ME });
    await user.click(screen.getByRole("button", { name: "New here? Create an account" }));

    // Step 2: Fill in the form and press "Create account"
    await user.type(screen.getByLabelText("Full name"), "Amir Khan");
    await user.type(screen.getByLabelText("Email"), "amir@test.dev");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    // Step 3: The chat screen opens
    expect(await screen.findByRole("heading", { name: /Messages/ })).toBeInTheDocument();
    expect(fakeApi.signup).toHaveBeenCalledWith({ name: "Amir Khan", email: "amir@test.dev", password: "Password123" });
  });


  /**
   * TEST CASE ID:  FE-AUTH-005
   * TITLE:         Sign up asks for a password of at least 8 characters
   * MODULE:        Authentication
   * EXPECTED:      The password box needs 8+ characters and shows the
   *                hint "At least 8 characters."
   */
  test("FE-AUTH-005 - Sign up asks for a password of at least 8 characters", async () => {
    const user = await renderApp({ loggedIn: false });
    await user.click(screen.getByRole("button", { name: "New here? Create an account" }));

    expect(screen.getByLabelText("Password")).toHaveAttribute("minLength", "8");
    expect(screen.getByText("At least 8 characters.")).toBeInTheDocument();
  });


  /**
   * TEST CASE ID:  FE-AUTH-006
   * TITLE:         Sign up with an email that is already used shows an error
   * MODULE:        Authentication
   * TEST DATA:     An email the fake server says already exists.
   * EXPECTED:      "An account with this email already exists." is shown.
   */
  test("FE-AUTH-006 - Sign up with an email that is already used shows an error", async () => {
    const user = await renderApp({ loggedIn: false });
    fakeApi.signup.mockRejectedValue(new Error("An account with this email already exists."));
    await user.click(screen.getByRole("button", { name: "New here? Create an account" }));

    await user.type(screen.getByLabelText("Full name"), "Amir Khan");
    await user.type(screen.getByLabelText("Email"), "amir@test.dev");
    await user.type(screen.getByLabelText("Password"), "Password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("An account with this email already exists.");
  });


  /**
   * TEST CASE ID:  FE-AUTH-007
   * TITLE:         Switch between Log in and Sign up
   * MODULE:        Authentication
   * EXPECTED:      The title and the "Full name" box change with the mode.
   */
  test("FE-AUTH-007 - Switch between Log in and Sign up", async () => {
    // Step 1: Log in mode has no "Full name" box
    const user = await renderApp({ loggedIn: false });
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();

    // Step 2: Switch to sign up
    await user.click(screen.getByRole("button", { name: "New here? Create an account" }));
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toBeInTheDocument();

    // Step 3: Switch back to log in
    await user.click(screen.getByRole("button", { name: "Already have an account? Log in" }));
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });


  /**
   * TEST CASE ID:  FE-AUTH-008
   * TITLE:         Show and hide the password
   * MODULE:        Authentication
   * EXPECTED:      "Show" makes the password readable, "Hide" hides it again.
   */
  test("FE-AUTH-008 - Show and hide the password", async () => {
    const user = await renderApp({ loggedIn: false });
    const passwordBox = screen.getByLabelText("Password");

    // Step 1: Hidden at the start
    expect(passwordBox).toHaveAttribute("type", "password");

    // Step 2: Press "Show"
    await user.click(screen.getByRole("button", { name: "Show" }));
    expect(passwordBox).toHaveAttribute("type", "text");

    // Step 3: Press "Hide"
    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(passwordBox).toHaveAttribute("type", "password");
  });

});


describe("Authentication - Log out and session", () => {

  /**
   * TEST CASE ID:  FE-AUTH-009
   * TITLE:         Stay logged in after refreshing the page
   * MODULE:        Authentication
   * PRECONDITIONS: A login is saved in the browser.
   * EXPECTED:      The chat screen opens without logging in again.
   */
  test("FE-AUTH-009 - Stay logged in after refreshing the page", async () => {
    await renderApp({ loggedIn: true });

    expect(screen.getByRole("heading", { name: /Messages/ })).toBeInTheDocument();
    expect(fakeApi.login).not.toHaveBeenCalled();
    expect(fakeApi.getChats).toHaveBeenCalledWith("token-123");
  });


  /**
   * TEST CASE ID:  FE-AUTH-010
   * TITLE:         Log out
   * MODULE:        Authentication
   * EXPECTED:      The log in screen is shown, the saved login is removed
   *                and the live connection is closed.
   */
  test("FE-AUTH-010 - Log out", async () => {
    // Step 1: Press "Log out"
    const user = await renderApp();
    await user.click(screen.getByRole("button", { name: "Log out" }));

    // Step 2: Back on the log in screen
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();

    // Step 3: The saved login is gone and the live connection is closed
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    expect(fakeSocket.disconnectSocket).toHaveBeenCalled();
  });


  /**
   * TEST CASE ID:  FE-AUTH-011
   * TITLE:         An invalid or expired session sends you back to log in
   * MODULE:        Authentication
   * TEST DATA:     The fake server says the saved login has expired.
   * EXPECTED:      The log in screen shows "Your session expired. Please log in again."
   */
  test("FE-AUTH-011 - An invalid or expired session sends you back to log in", async () => {
    // Step 1: The fake server will say the login expired
    fakeApi.getChats.mockRejectedValueOnce(new AuthError("Your session expired. Please log in again."));

    // Step 2: Open the app with the old login
    await renderApp({ chats: [] });

    // Step 3: The user is sent back to log in, with a message
    expect(await screen.findByRole("status")).toHaveTextContent("Your session expired. Please log in again.");
    expect(localStorage.getItem("token")).toBeNull();
  });

});
