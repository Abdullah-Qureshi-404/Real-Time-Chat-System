/**
 * SETUP: starts a temporary MongoDB before all backend tests.
 *
 * The database lives only in memory and is thrown away after the tests,
 * so the tests never touch your real data. The first run downloads MongoDB once.
 */

import { MongoMemoryServer } from "mongodb-memory-server";

export default async function startTestDatabase() {
  const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });

  // Keep it so globalTeardown.ts can stop it later.
  (globalThis as any).testMongo = mongo;

  // The app reads the database address from MONGO_URI.
  process.env.MONGO_URI = mongo.getUri();
}
