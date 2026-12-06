/**
 * SETUP: test settings, loaded before the app.
 *
 * These replace the values from backend/.env during tests.
 */

process.env.JWT_SECRET = "test-secret";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.DOTENV_CONFIG_QUIET = "true"; // hide dotenv's log line
