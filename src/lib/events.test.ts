import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import {
  createEvent,
  deleteEvent,
  EventValidationError,
  getEventById,
  getEvents,
  isEventEnded,
  type CampusEvent,
} from "./events";
import {
  validateEventInput,
  validateSignInInput,
  validateSignUpInput,
  type CreateEventInput,
} from "./validation";

const VALID_INPUT: CreateEventInput = {
  title: "  Intro to TypeScript  ",
  description: "Hands-on workshop covering types and Next.js App Router.",
  category: "Workshop",
  organizer: "Computer Science Society",
  date_time: "2026-12-20T15:00:00.000Z",
  location: "Engineering Hall 204",
  capacity: "40",
};

const SAMPLE_EVENT: CampusEvent = {
  id: "11111111-1111-1111-1111-111111111111",
  title: "Intro to TypeScript",
  description: "Hands-on workshop covering types and Next.js App Router.",
  category: "Workshop",
  organizer: "Computer Science Society",
  date_time: "2026-12-20T15:00:00.000Z",
  location: "Engineering Hall 204",
  capacity: 40,
  target_majors: ["all"],
  created_at: "2026-12-15T20:00:00.000Z",
};

describe("validateEventInput", () => {
  it("accepts valid event input and normalizes values", () => {
    const result = validateEventInput(VALID_INPUT);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        title: "Intro to TypeScript",
        description: "Hands-on workshop covering types and Next.js App Router.",
        category: "Workshop",
        organizer: "Computer Science Society",
        date_time: "2026-12-20T15:00:00.000Z",
        location: "Engineering Hall 204",
        capacity: 40,
        target_majors: ["all"],
      });
    }
  });

  it("rejects empty required fields with clear field errors", () => {
    const result = validateEventInput({
      title: "   ",
      description: "",
      category: "",
      organizer: "",
      date_time: "",
      location: "",
      capacity: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.title).toBeDefined();
      expect(result.errors.description).toBeDefined();
      expect(result.errors.category).toBeDefined();
      expect(result.errors.organizer).toBeDefined();
      expect(result.errors.date_time).toBeDefined();
      expect(result.errors.location).toBeDefined();
      expect(result.errors.capacity).toBeDefined();
    }
  });

  it("rejects an invalid category", () => {
    const result = validateEventInput({
      ...VALID_INPUT,
      category: "Concert",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.category).toMatch(/Category must be one of/);
    }
  });

  it("rejects capacity <= 0, non-integers, and non-numeric values", () => {
    for (const invalidCapacity of [0, -10, 12.5, "0", "-3", "abc"]) {
      const result = validateEventInput({
        ...VALID_INPUT,
        capacity: invalidCapacity,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.capacity).toMatch(/greater than 0/);
      }
    }
  });

  it("rejects an invalid date_time value", () => {
    const result = validateEventInput({
      ...VALID_INPUT,
      date_time: "not-a-real-date",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.date_time).toMatch(/valid date and time/);
    }
  });
});

describe("createEvent", () => {
  it("throws EventValidationError and skips DB call when input is invalid", async () => {
    const from = vi.fn();
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      createEvent({ ...VALID_INPUT, title: "", capacity: 0 }, mockClient)
    ).rejects.toBeInstanceOf(EventValidationError);

    expect(from).not.toHaveBeenCalled();
  });

  it("inserts a validated event into Supabase and returns the created row", async () => {
    const single = vi
      .fn()
      .mockResolvedValue({ data: SAMPLE_EVENT, error: null });
    const select = vi.fn().mockReturnValue({ single });
    const insert = vi.fn().mockReturnValue({ select });
    const from = vi.fn().mockReturnValue({ insert });
    const mockClient = { from } as unknown as SupabaseClient;

    const created = await createEvent(VALID_INPUT, mockClient);

    expect(from).toHaveBeenCalledWith("events");
    expect(insert).toHaveBeenCalledWith({
      title: "Intro to TypeScript",
      description: "Hands-on workshop covering types and Next.js App Router.",
      category: "Workshop",
      organizer: "Computer Science Society",
      date_time: "2026-12-20T15:00:00.000Z",
      location: "Engineering Hall 204",
      capacity: 40,
      target_majors: ["all"],
    });
    expect(select).toHaveBeenCalledWith("*");
    expect(single).toHaveBeenCalled();
    expect(created).toEqual(SAMPLE_EVENT);
  });

  it("throws a descriptive error when Supabase insert fails", async () => {
    const single = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "duplicate or constraint violation" },
    });
    const select = vi.fn().mockReturnValue({ single });
    const insert = vi.fn().mockReturnValue({ select });
    const from = vi.fn().mockReturnValue({ insert });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(createEvent(VALID_INPUT, mockClient)).rejects.toThrow(
      /Failed to create event: duplicate or constraint violation/
    );
  });
});

describe("getEvents", () => {
  it("fetches all events ordered by date_time ASC", async () => {
    const order = vi
      .fn()
      .mockResolvedValue({ data: [SAMPLE_EVENT], error: null });
    const select = vi.fn().mockReturnValue({ order });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    const events = await getEvents(undefined, mockClient);

    expect(from).toHaveBeenCalledWith("events");
    expect(select).toHaveBeenCalledWith("*");
    expect(order).toHaveBeenCalledWith("date_time", { ascending: true });
    expect(events).toEqual([SAMPLE_EVENT]);
  });

  it("filters events by category when a valid category is supplied", async () => {
    const eq = vi.fn().mockResolvedValue({ data: [SAMPLE_EVENT], error: null });
    const order = vi.fn().mockReturnValue({ eq });
    const select = vi.fn().mockReturnValue({ order });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    const events = await getEvents("Workshop", mockClient);

    expect(order).toHaveBeenCalledWith("date_time", { ascending: true });
    expect(eq).toHaveBeenCalledWith("category", "Workshop");
    expect(events).toEqual([SAMPLE_EVENT]);
  });

  it("returns an empty array without querying DB for an unknown category", async () => {
    const from = vi.fn();
    const mockClient = { from } as unknown as SupabaseClient;

    const events = await getEvents("UnknownCategory", mockClient);

    expect(events).toEqual([]);
    expect(from).not.toHaveBeenCalled();
  });

  it("returns an empty array when no events exist", async () => {
    const order = vi.fn().mockResolvedValue({ data: [], error: null });
    const select = vi.fn().mockReturnValue({ order });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    const events = await getEvents("All", mockClient);

    expect(events).toEqual([]);
  });

  it("throws a descriptive error when Supabase fetch fails", async () => {
    const order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "connection refused" },
    });
    const select = vi.fn().mockReturnValue({ order });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(getEvents(undefined, mockClient)).rejects.toThrow(
      /Failed to fetch events: connection refused/
    );
  });
});

describe("getEventById", () => {
  it("returns null without querying DB when id is not a valid UUID", async () => {
    const from = vi.fn();
    const mockClient = { from } as unknown as SupabaseClient;

    const event = await getEventById("not-a-uuid", mockClient);

    expect(event).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  it("returns the matching event when found", async () => {
    const maybeSingle = vi
      .fn()
      .mockResolvedValue({ data: SAMPLE_EVENT, error: null });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    const event = await getEventById(SAMPLE_EVENT.id, mockClient);

    expect(from).toHaveBeenCalledWith("events");
    expect(select).toHaveBeenCalledWith("*");
    expect(eq).toHaveBeenCalledWith("id", SAMPLE_EVENT.id);
    expect(event).toEqual(SAMPLE_EVENT);
  });

  it("returns null when no event matches the UUID", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    const event = await getEventById(SAMPLE_EVENT.id, mockClient);

    expect(event).toBeNull();
  });

  it("throws a descriptive error when Supabase query fails", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "permission denied" },
    });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(getEventById(SAMPLE_EVENT.id, mockClient)).rejects.toThrow(
      /Failed to fetch event: permission denied/
    );
  });
});

describe("isEventEnded", () => {
  const referenceNow = new Date("2026-12-17T20:00:00.000Z");

  it("returns true when the event date is in the past or equal to now", () => {
    expect(isEventEnded("2026-12-17T19:59:59.000Z", referenceNow)).toBe(true);
    expect(isEventEnded("2026-12-17T20:00:00.000Z", referenceNow)).toBe(true);
  });

  it("returns false for future dates or invalid date strings", () => {
    expect(isEventEnded("2026-12-20T15:00:00.000Z", referenceNow)).toBe(false);
    expect(isEventEnded("not-a-date", referenceNow)).toBe(false);
  });
});

describe("target_majors validation & filtering", () => {
  it("normalizes target_majors and collapses to ['all'] when 'all' is selected", () => {
    const result = validateEventInput({
      ...VALID_INPUT,
      target_majors: ["cs", "all", "engineering"],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.target_majors).toEqual(["all"]);
    }
  });

  it("rejects empty target_majors array when explicitly passed", () => {
    const result = validateEventInput({
      ...VALID_INPUT,
      target_majors: [],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.target_majors).toMatch(/Select at least one/);
    }
  });

  it("filters events by student major using overlaps(['all', major])", async () => {
    const overlaps = vi
      .fn()
      .mockResolvedValue({ data: [SAMPLE_EVENT], error: null });
    const order = vi.fn().mockReturnValue({ overlaps });
    const select = vi.fn().mockReturnValue({ order });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    const events = await getEvents({ studentMajor: "cs" }, mockClient);

    expect(overlaps).toHaveBeenCalledWith("target_majors", ["all", "cs"]);
    expect(events).toEqual([SAMPLE_EVENT]);
  });
});

describe("deleteEvent", () => {
  it("deletes an event by valid UUID", async () => {
    const eq = vi.fn().mockResolvedValue({ error: null });
    const del = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ delete: del });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      deleteEvent(SAMPLE_EVENT.id, mockClient)
    ).resolves.toBeUndefined();
    expect(from).toHaveBeenCalledWith("events");
    expect(eq).toHaveBeenCalledWith("id", SAMPLE_EVENT.id);
  });

  it("rejects invalid UUID without querying DB", async () => {
    const from = vi.fn();
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(deleteEvent("bad-id", mockClient)).rejects.toThrow(
      /valid event ID/
    );
    expect(from).not.toHaveBeenCalled();
  });
});

describe("auth validation", () => {
  it("validates sign up input with required major", () => {
    const valid = validateSignUpInput({
      full_name: "Ali Rostom",
      email: "Ali@EUI.edu.eg",
      password: "password123",
      major: "cs",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("ali@eui.edu.eg");
      expect(valid.data.major).toBe("cs");
    }

    const validStudent = validateSignUpInput({
      full_name: "Ali Rostom",
      email: "ali@students.eui.edu.eg",
      password: "password123",
      major: "engineering",
    });
    expect(validStudent.success).toBe(true);

    const anyValidEmail = validateSignUpInput({
      full_name: "Ali Rostom",
      email: "ali@gmail.com",
      password: "password123",
      major: "cs",
    });
    expect(anyValidEmail.success).toBe(true);

    const invalid = validateSignUpInput({
      full_name: "",
      email: "bad-email",
      password: "123",
      major: "invalid_major",
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.errors.full_name).toBeDefined();
      expect(invalid.errors.email).toBeDefined();
      expect(invalid.errors.password).toBeDefined();
      expect(invalid.errors.major).toBeDefined();
    }
  });

  it("validates sign in input", () => {
    const invalid = validateSignInInput({ email: "", password: "" });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.errors.email).toBeDefined();
      expect(invalid.errors.password).toBeDefined();
    }
  });
});
