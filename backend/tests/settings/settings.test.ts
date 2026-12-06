/**
 * =========================================================
 * MODULE:   Server settings (backend)
 * FILE UNDER TEST: src/config/env.ts
 *
 * PURPOSE:
 * Check that the server refuses to start when an important
 * setting is missing, instead of running in a broken state.
 * =========================================================
 */

/**
 * Loads src/config/env.ts again, without the setting "name".
 * (It also stops the real backend/.env file from being read.)
 */
function loadSettingsWithout(name: string) {
  const savedValue = process.env[name];
  delete process.env[name];

  try {
    jest.isolateModules(() => {
      jest.doMock("dotenv", () => ({ config: () => {} }));
      require("../../src/config/env");
    });
  } finally {
    process.env[name] = savedValue; // put the setting back for other tests
  }
}


describe("Server settings", () => {

  /**
   * TEST CASE ID:  BE-ENV-001
   * TITLE:         The server refuses to start without JWT_SECRET
   * MODULE:        Server settings
   * TEST DATA:     No JWT_SECRET.
   * EXPECTED:      Error "Missing required environment variable: JWT_SECRET".
   */
  test("BE-ENV-001 - The server refuses to start without JWT_SECRET", () => {
    expect(() => loadSettingsWithout("JWT_SECRET")).toThrow("Missing required environment variable: JWT_SECRET");
  });


  /**
   * TEST CASE ID:  BE-ENV-002
   * TITLE:         The server refuses to start without MONGO_URI
   * MODULE:        Server settings
   * TEST DATA:     No MONGO_URI.
   * EXPECTED:      Error "Missing required environment variable: MONGO_URI".
   */
  test("BE-ENV-002 - The server refuses to start without MONGO_URI", () => {
    expect(() => loadSettingsWithout("MONGO_URI")).toThrow("Missing required environment variable: MONGO_URI");
  });

});
