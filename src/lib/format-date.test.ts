import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatTime } from "./format-date";

describe("format-date (Africa/Cairo)", () => {
  // 11:00 AM UTC in winter (EET, UTC+2) is 1:00 PM in Africa/Cairo
  const winterUtcIso = "2026-12-24T11:00:00.000Z";

  it("formats time in Africa/Cairo timezone instead of UTC", () => {
    expect(formatTime(winterUtcIso)).toBe("1:00 PM");
    expect(formatTime(winterUtcIso, { includeSeconds: true })).toBe(
      "1:00:00 PM"
    );
  });

  it("formats dates across default, short, and long variants", () => {
    expect(formatDate(winterUtcIso)).toBe("Thu, Dec 24, 2026");
    expect(formatDate(winterUtcIso, "short")).toBe("Dec 24");
    expect(formatDate(winterUtcIso, "long")).toBe("Thursday, December 24, 2026");
  });

  it("formats date+time with and without weekday/year", () => {
    expect(formatDateTime(winterUtcIso)).toBe("Dec 24, 2026, 1:00 PM");
    expect(formatDateTime(winterUtcIso, { includeWeekday: true })).toBe(
      "Thu, Dec 24, 2026, 1:00 PM"
    );
    expect(formatDateTime(winterUtcIso, { includeYear: false })).toBe(
      "Dec 24, 1:00 PM"
    );
  });

  it("rolls over to the next Cairo calendar day for late-night UTC timestamps", () => {
    // 23:30 UTC on Dec 24 is 1:30 AM on Dec 25 in Cairo (UTC+2)
    const lateUtcIso = "2026-12-24T23:30:00.000Z";
    expect(formatDate(lateUtcIso, "short")).toBe("Dec 25");
    expect(formatTime(lateUtcIso)).toBe("1:30 AM");
  });

  it("handles invalid and empty inputs gracefully", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
    expect(formatDateTime("not-a-date")).toBe("not-a-date");
    expect(formatTime("not-a-date")).toBe("");
    expect(formatTime(null)).toBe("");
    expect(formatTime(undefined)).toBe("");
  });
});
