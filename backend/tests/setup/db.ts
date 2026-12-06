/**
 * SETUP: gives every test file its own empty database.
 *
 * Before the tests in a file: connect to a new database.
 * After the tests in a file:  delete that database.
 */

import mongoose from "mongoose";

beforeAll(async () => {
  const databaseName = "test_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
  await mongoose.connect(process.env.MONGO_URI as string, { dbName: databaseName });

  // Wait until the unique indexes exist (some tests rely on them).
  for (const model of Object.values(mongoose.models)) {
    await model.init();
  }
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
