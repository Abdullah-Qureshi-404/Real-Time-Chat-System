/**
 * SETUP: stops the temporary MongoDB after all backend tests.
 */

export default async function stopTestDatabase() {
  await (globalThis as any).testMongo.stop();
}
