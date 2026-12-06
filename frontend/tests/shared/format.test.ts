/**
 * =========================================================
 * MODULE:   Shared helpers (frontend)
 * FILE UNDER TEST: src/lib/format.ts
 * FEATURES: Initials on avatars, avatar colors, dates and
 *           times in the chat list and chat window
 *
 * PURPOSE:
 * These small functions decide what the user sees: "AT" on an
 * avatar, "Today" or "Yesterday" above messages, the time in
 * the chat list. These tests check them on their own.
 * =========================================================
 */

import { initials, avatarTone, isSameDay, formatDay, formatListTime, senderIdOf } from "../../src/lib/format";

/** A date-time some days before now (0 = now, 1 = yesterday). */
function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}


describe("Shared helpers - Avatar initials", () => {

  /**
   * TEST CASE ID:  FE-UTIL-001
   * TITLE:         Initials use the first letter of the first two names
   * MODULE:        Shared helpers
   * TEST DATA:     "Sara Khan"
   * EXPECTED:      "SK"
   */
  test("FE-UTIL-001 - Initials use the first letter of the first two names", () => {
    expect(initials("Sara Khan")).toBe("SK");
  });


  /**
   * TEST CASE ID:  FE-UTIL-002
   * TITLE:         A one-word name gives one initial
   * MODULE:        Shared helpers
   * TEST DATA:     "Omar"
   * EXPECTED:      "O"
   */
  test("FE-UTIL-002 - A one-word name gives one initial", () => {
    expect(initials("Omar")).toBe("O");
  });


  /**
   * TEST CASE ID:  FE-UTIL-003
   * TITLE:         Long names and extra spaces still give two capital initials
   * MODULE:        Shared helpers
   * TEST DATA:     "  maria   gonzalez fernández  "
   * EXPECTED:      "MG"
   */
  test("FE-UTIL-003 - Long names and extra spaces still give two capital initials", () => {
    expect(initials("  maria   gonzalez fernández  ")).toBe("MG");
  });


  /**
   * TEST CASE ID:  FE-UTIL-004
   * TITLE:         An empty name shows a question mark
   * MODULE:        Shared helpers
   * TEST DATA:     "" (empty text)
   * EXPECTED:      "?"
   */
  test("FE-UTIL-004 - An empty name shows a question mark", () => {
    expect(initials("")).toBe("?");
  });

});


describe("Shared helpers - Avatar colors", () => {

  /**
   * TEST CASE ID:  FE-UTIL-005
   * TITLE:         Every name gets one of the five chat colors
   * MODULE:        Shared helpers
   * TEST DATA:     Several different names.
   * EXPECTED:      The color number is always 0, 1, 2, 3 or 4.
   */
  test("FE-UTIL-005 - Every name gets one of the five chat colors", () => {
    const names = ["Amir", "Bella Test", "Li", "Maria Gonzalez-Fernández", ""];

    for (const name of names) {
      expect([0, 1, 2, 3, 4]).toContain(avatarTone(name));
    }
  });


  /**
   * TEST CASE ID:  FE-UTIL-006
   * TITLE:         The same name always gets the same color
   * MODULE:        Shared helpers
   * TEST DATA:     "Omar Siddiqui", twice.
   * EXPECTED:      Both colors are the same.
   */
  test("FE-UTIL-006 - The same name always gets the same color", () => {
    expect(avatarTone("Omar Siddiqui")).toBe(avatarTone("Omar Siddiqui"));
  });

});


describe("Shared helpers - Dates and times", () => {

  /**
   * TEST CASE ID:  FE-UTIL-007
   * TITLE:         Two times on the same day count as the same day
   * MODULE:        Shared helpers
   * TEST DATA:     Today at 09:00 and today at 17:00.
   * EXPECTED:      true
   */
  test("FE-UTIL-007 - Two times on the same day count as the same day", () => {
    const morning = new Date();
    morning.setHours(9, 0, 0, 0);
    const evening = new Date();
    evening.setHours(17, 0, 0, 0);

    expect(isSameDay(morning.toISOString(), evening.toISOString())).toBe(true);
  });


  /**
   * TEST CASE ID:  FE-UTIL-008
   * TITLE:         Today and yesterday are different days
   * MODULE:        Shared helpers
   * TEST DATA:     Now, and 1 day ago.
   * EXPECTED:      false
   */
  test("FE-UTIL-008 - Today and yesterday are different days", () => {
    expect(isSameDay(daysAgo(0), daysAgo(1))).toBe(false);
  });


  /**
   * TEST CASE ID:  FE-UTIL-009
   * TITLE:         The date label for today's messages says "Today"
   * MODULE:        Shared helpers
   * TEST DATA:     The current time.
   * EXPECTED:      "Today"
   */
  test('FE-UTIL-009 - The date label for today\'s messages says "Today"', () => {
    expect(formatDay(daysAgo(0))).toBe("Today");
  });


  /**
   * TEST CASE ID:  FE-UTIL-010
   * TITLE:         The date label for yesterday's messages says "Yesterday"
   * MODULE:        Shared helpers
   * TEST DATA:     1 day ago.
   * EXPECTED:      "Yesterday"
   */
  test('FE-UTIL-010 - The date label for yesterday\'s messages says "Yesterday"', () => {
    expect(formatDay(daysAgo(1))).toBe("Yesterday");
  });


  /**
   * TEST CASE ID:  FE-UTIL-011
   * TITLE:         The chat list shows "Yesterday" for a message from yesterday
   * MODULE:        Shared helpers
   * TEST DATA:     1 day ago.
   * EXPECTED:      "Yesterday"
   */
  test('FE-UTIL-011 - The chat list shows "Yesterday" for a message from yesterday', () => {
    expect(formatListTime(daysAgo(1))).toBe("Yesterday");
  });


  /**
   * TEST CASE ID:  FE-UTIL-012
   * TITLE:         The chat list shows nothing when there is no date
   * MODULE:        Shared helpers
   * TEST DATA:     No date (undefined).
   * EXPECTED:      "" (empty text), and no error.
   */
  test("FE-UTIL-012 - The chat list shows nothing when there is no date", () => {
    expect(formatListTime(undefined)).toBe("");
  });

});


describe("Shared helpers - Message sender", () => {

  /**
   * TEST CASE ID:  FE-UTIL-013
   * TITLE:         The sender id is read when the sender is only an id
   * MODULE:        Shared helpers
   * TEST DATA:     A message whose senderId is the text "user-1".
   * EXPECTED:      "user-1"
   */
  test("FE-UTIL-013 - The sender id is read when the sender is only an id", () => {
    const message = { _id: "m1", chatId: "c1", content: "Hi", createdAt: daysAgo(0), senderId: "user-1" };

    expect(senderIdOf(message)).toBe("user-1");
  });


  /**
   * TEST CASE ID:  FE-UTIL-014
   * TITLE:         The sender id is read when the sender is a full person object
   * MODULE:        Shared helpers
   * TEST DATA:     senderId = { _id: "user-2", name: "Bella" }
   * EXPECTED:      "user-2"
   */
  test("FE-UTIL-014 - The sender id is read when the sender is a full person object", () => {
    const message = { _id: "m2", chatId: "c1", content: "Hi", createdAt: daysAgo(0), senderId: { _id: "user-2", name: "Bella" } };

    expect(senderIdOf(message)).toBe("user-2");
  });

});
