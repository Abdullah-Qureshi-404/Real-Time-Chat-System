/**
 * =========================================================
 * HELPERS: shared code for the backend tests
 *
 * PURPOSE:
 * Small functions that many test files use, so each test
 * stays short and easy to read.
 *
 * STATUS CODES used in the tests:
 *   200 = OK                 201 = created
 *   400 = bad request        401 = not logged in
 *   404 = not found          409 = already exists
 *   429 = too many requests
 *
 * You do not need to change this file to write a new test.
 * =========================================================
 */

import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../../src/app";
import User from "../../src/models/userModel";
import { signToken } from "../../src/middlewares/authMiddleware";

// "request(app)" sends a request to the backend without starting a real server.
export { app, request };

// The password every test user gets (8 or more characters).
export const TEST_PASSWORD = "Password123";

// A real-looking id that belongs to nobody.
export const UNKNOWN_ID = "000000000000000000000000";

// A test user: their id, name, email and login token.
export type TestUser = {
  id: string;
  name: string;
  email: string;
  token: string;
};


/** Makes an email that has never been used before, e.g. "sara.1712345678901.3@test.dev". */
let emailCounter = 0;
export function uniqueEmail(firstName: string) {
  emailCounter = emailCounter + 1;
  return firstName + "." + Date.now() + "." + emailCounter + "@test.dev";
}


/**
 * Creates a test user and returns { id, name, email, token }.
 * The user is saved straight to the database, so creating many
 * users does not hit the sign-up rate limit.
 */
export async function createTestUser(name: string): Promise<TestUser> {
  const firstName = name.split(" ")[0].toLowerCase();
  const hashedPassword = await bcrypt.hash(TEST_PASSWORD, 4);

  const user = await User.create({
    name: name,
    email: uniqueEmail(firstName),
    password: hashedPassword,
  });

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    token: signToken(user),
  };
}


/** The login header the website sends: "Authorization: Bearer <token>". */
export function loginHeader(user: TestUser) {
  return { Authorization: "Bearer " + user.token };
}


/** Opens (or reuses) the chat between two users and returns the chat. */
export async function openChat(user: TestUser, otherUser: TestUser) {
  const response = await request(app)
    .post("/api/chat")
    .set(loginHeader(user))
    .send({ userId: otherUser.id });

  return response.body.chat;
}


/** Sends a message and returns the server's answer. */
export function sendMessage(user: TestUser, chatId: string, text: string, clientId?: string) {
  return request(app)
    .post("/api/message")
    .set(loginHeader(user))
    .send({ chatId: chatId, content: text, clientId: clientId });
}


/** Pauses the test for a short time (in milliseconds). */
export function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
