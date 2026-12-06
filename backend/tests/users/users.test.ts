/**
 * =========================================================
 * MODULE:   Users (backend)
 * FEATURE:  List of people you can chat with (GET /api/auth/users)
 *
 * PURPOSE:
 * Check that a logged-in user sees the other users, never
 * themselves, and never private details like email or password.
 * =========================================================
 */

import { app, request, createTestUser, loginHeader, TestUser } from "../helpers/test-helpers";

let amir: TestUser;
let bella: TestUser;

beforeAll(async () => {
  amir = await createTestUser("Amir Test");
  bella = await createTestUser("Bella Test");
  await createTestUser("Carlos Test");
});


describe("Users - People list", () => {

  /**
   * TEST CASE ID:  BE-USER-001
   * TITLE:         The people list shows other users but not yourself
   * MODULE:        Users
   * TEST DATA:     Amir's login token.
   * EXPECTED:      Bella is in the list. Amir is not.
   */
  test("BE-USER-001 - The people list shows other users but not yourself", async () => {
    // Step 1: Amir asks for the people list
    const response = await request(app).get("/api/auth/users").set(loginHeader(amir));

    // Step 2: Collect the ids in the list
    const userIds = response.body.users.map((user: any) => user._id);

    // Step 3: Bella is there, Amir is not
    expect(response.status).toBe(200);
    expect(userIds).toContain(bella.id);
    expect(userIds).not.toContain(amir.id);
  });


  /**
   * TEST CASE ID:  BE-USER-002
   * TITLE:         The people list only shows id and name (no email or password)
   * MODULE:        Users
   * PURPOSE:       Private details must stay private.
   * TEST DATA:     Amir's login token.
   * EXPECTED:      Every person in the list has only "_id" and "name".
   */
  test("BE-USER-002 - The people list only shows id and name (no email or password)", async () => {
    const response = await request(app).get("/api/auth/users").set(loginHeader(amir));

    for (const person of response.body.users) {
      expect(Object.keys(person).sort()).toEqual(["_id", "name"]);
    }
  });


  /**
   * TEST CASE ID:  BE-USER-003
   * TITLE:         The people list is sorted by name (A to Z)
   * MODULE:        Users
   * TEST DATA:     Amir's login token.
   * EXPECTED:      The names come back in alphabetical order.
   */
  test("BE-USER-003 - The people list is sorted by name (A to Z)", async () => {
    // Step 1: Get the names in the order the server sent them
    const response = await request(app).get("/api/auth/users").set(loginHeader(amir));
    const names = response.body.users.map((user: any) => user.name);

    // Step 2: Make a sorted copy and compare
    const sortedNames = [...names].sort();
    expect(names).toEqual(sortedNames);
  });

});
