/**
 * =========================================================
 * MODULE:   General API (backend)
 * FEATURES: Health check, unknown addresses, broken requests
 *
 * PURPOSE:
 * Check that the server answers clearly even when a request
 * is wrong, and never shows internal error details.
 * =========================================================
 */

import { app, request } from "../helpers/test-helpers";


describe("API - General behaviour", () => {

  /**
   * TEST CASE ID:  BE-API-001
   * TITLE:         The health check says the server is running
   * MODULE:        General API
   * TEST DATA:     None.
   * EXPECTED:      GET /health answers status 200 with { ok: true }.
   */
  test("BE-API-001 - The health check says the server is running", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });


  /**
   * TEST CASE ID:  BE-API-002
   * TITLE:         An unknown address answers "Not found" as JSON
   * MODULE:        General API
   * TEST DATA:     GET /api/does-not-exist
   * EXPECTED:      Status 404 and { message: "Not found" }.
   */
  test('BE-API-002 - An unknown address answers "Not found" as JSON', async () => {
    const response = await request(app).get("/api/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: "Not found" });
  });


  /**
   * TEST CASE ID:  BE-API-003
   * TITLE:         A request with broken JSON is refused
   * MODULE:        General API
   * TEST DATA:     The text "{ this is not json" sent as JSON.
   * EXPECTED:      Status 400 and "Invalid request".
   */
  test("BE-API-003 - A request with broken JSON is refused", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set({ "Content-Type": "application/json" })
      .send("{ this is not json");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid request");
  });


  /**
   * TEST CASE ID:  BE-API-004
   * TITLE:         A request that is too large (over 20 KB) is refused
   * MODULE:        General API
   * TEST DATA:     A body of about 25 KB.
   * EXPECTED:      Status 400 and "Invalid request".
   */
  test("BE-API-004 - A request that is too large (over 20 KB) is refused", async () => {
    const hugeBody = { email: "big@test.dev", password: "x".repeat(25000) };

    const response = await request(app).post("/api/auth/login").send(hugeBody);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid request");
  });


  /**
   * TEST CASE ID:  BE-API-005
   * TITLE:         Error answers do not reveal internal details
   * MODULE:        General API
   * PURPOSE:       Internal details (like code paths) would help attackers.
   * TEST DATA:     A broken JSON request.
   * EXPECTED:      The answer contains only a "message" field.
   */
  test("BE-API-005 - Error answers do not reveal internal details", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set({ "Content-Type": "application/json" })
      .send("{ broken");

    expect(Object.keys(response.body)).toEqual(["message"]);
  });

});
