import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { CampusEvent } from "./events";
import {
  calculateRemainingSeats,
  DuplicateRegistrationError,
  EventEndedError,
  EventFullError,
  EventNotFoundError,
  getRegistrationCount,
  getRegistrationCountsByEventIds,
  registerForEvent,
  RegistrationValidationError,
  type EventRegistration,
} from "./registrations";
import {
  validateRegistrationInput,
  type CreateRegistrationInput,
} from "./validation";

const EVENT_ID = "11111111-1111-1111-1111-111111111111";
const SECOND_EVENT_ID = "33333333-3333-3333-3333-333333333333";
const REFERENCE_NOW = new Date("2026-12-17T20:00:00.000Z");

const SAMPLE_EVENT: CampusEvent = {
  id: EVENT_ID,
  title: "Intro to TypeScript",
  description: "Hands-on workshop covering types and Next.js App Router.",
  category: "Workshop",
  organizer: "Computer Science Society",
  date_time: "2026-12-20T15:00:00.000Z",
  location: "Engineering Hall 204",
  capacity: 2,
  target_majors: ["all"],
  created_at: "2026-12-15T20:00:00.000Z",
};

const PAST_EVENT: CampusEvent = {
  ...SAMPLE_EVENT,
  date_time: "2026-12-16T15:00:00.000Z",
};

const VALID_INPUT: CreateRegistrationInput = {
  event_id: EVENT_ID,
  student_name: "  Alex Rivera  ",
  student_email: "  Alex.Rivera@University.EDU  ",
};

const SAMPLE_REGISTRATION: EventRegistration = {
  id: "22222222-2222-2222-2222-222222222222",
  event_id: EVENT_ID,
  student_name: "Alex Rivera",
  student_email: "alex.rivera@university.edu",
  created_at: "2026-12-17T20:00:00.000Z",
};

describe("validateRegistrationInput", () => {
  it("accepts valid input and normalizes name and email", () => {
    const result = validateRegistrationInput(VALID_INPUT);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        event_id: EVENT_ID,
        student_name: "Alex Rivera",
        student_email: "alex.rivera@university.edu",
      });
    }
  });

  it("rejects empty fields and invalid event ID", () => {
    const result = validateRegistrationInput({
      event_id: "invalid",
      student_name: "   ",
      student_email: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.event_id).toBeDefined();
      expect(result.errors.student_name).toBeDefined();
      expect(result.errors.student_email).toBeDefined();
    }
  });

  it("rejects malformed email addresses", () => {
    const result = validateRegistrationInput({
      ...VALID_INPUT,
      student_email: "not-an-email",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.student_email).toMatch(/valid email/);
    }
  });
});

describe("calculateRemainingSeats", () => {
  it("returns remaining seats and floors at zero", () => {
    expect(calculateRemainingSeats(10, 3)).toBe(7);
    expect(calculateRemainingSeats(2, 2)).toBe(0);
    expect(calculateRemainingSeats(2, 5)).toBe(0);
  });
});

describe("getRegistrationCount", () => {
  it("returns 0 without querying DB for an invalid UUID", async () => {
    const from = vi.fn();
    const mockClient = { from } as unknown as SupabaseClient;

    const count = await getRegistrationCount("bad-id", mockClient);

    expect(count).toBe(0);
    expect(from).not.toHaveBeenCalled();
  });

  it("returns the exact count of registrations for an event", async () => {
    const eq = vi.fn().mockResolvedValue({ count: 3, error: null });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    const count = await getRegistrationCount(EVENT_ID, mockClient);

    expect(from).toHaveBeenCalledWith("registrations");
    expect(select).toHaveBeenCalledWith("id", { count: "exact", head: true });
    expect(eq).toHaveBeenCalledWith("event_id", EVENT_ID);
    expect(count).toBe(3);
  });

  it("throws a descriptive error when Supabase count fails", async () => {
    const eq = vi.fn().mockResolvedValue({
      count: null,
      error: { message: "relation registrations does not exist" },
    });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(getRegistrationCount(EVENT_ID, mockClient)).rejects.toThrow(
      /Failed to count registrations: relation registrations does not exist/
    );
  });
});

describe("getRegistrationCountsByEventIds", () => {
  it("returns an empty map without querying DB when no valid UUIDs are provided", async () => {
    const from = vi.fn();
    const mockClient = { from } as unknown as SupabaseClient;

    const counts = await getRegistrationCountsByEventIds(
      ["not-a-uuid"],
      mockClient
    );

    expect(counts).toEqual({});
    expect(from).not.toHaveBeenCalled();
  });

  it("aggregates registration counts per event ID in a single query", async () => {
    const inFilter = vi.fn().mockResolvedValue({
      data: [
        { event_id: EVENT_ID },
        { event_id: EVENT_ID },
        { event_id: SECOND_EVENT_ID },
      ],
      error: null,
    });
    const select = vi.fn().mockReturnValue({ in: inFilter });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    const counts = await getRegistrationCountsByEventIds(
      [EVENT_ID, SECOND_EVENT_ID],
      mockClient
    );

    expect(from).toHaveBeenCalledWith("registrations");
    expect(select).toHaveBeenCalledWith("event_id");
    expect(inFilter).toHaveBeenCalledWith("event_id", [
      EVENT_ID,
      SECOND_EVENT_ID,
    ]);
    expect(counts).toEqual({
      [EVENT_ID]: 2,
      [SECOND_EVENT_ID]: 1,
    });
  });

  it("throws a descriptive error when batch count query fails", async () => {
    const inFilter = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "network timeout" },
    });
    const select = vi.fn().mockReturnValue({ in: inFilter });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      getRegistrationCountsByEventIds([EVENT_ID], mockClient)
    ).rejects.toThrow(/Failed to fetch registration counts: network timeout/);
  });
});

describe("registerForEvent", () => {
  it("throws RegistrationValidationError and skips DB when input is invalid", async () => {
    const from = vi.fn();
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      registerForEvent(
        { event_id: EVENT_ID, student_name: "", student_email: "bad" },
        mockClient,
        REFERENCE_NOW
      )
    ).rejects.toBeInstanceOf(RegistrationValidationError);

    expect(from).not.toHaveBeenCalled();
  });

  it("throws EventNotFoundError when the event does not exist", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      registerForEvent(VALID_INPUT, mockClient, REFERENCE_NOW)
    ).rejects.toBeInstanceOf(EventNotFoundError);
  });

  it("throws EventEndedError and skips insert when the event has already ended", async () => {
    const insert = vi.fn();
    const from = vi.fn((table: string) => {
      if (table === "events") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: PAST_EVENT, error: null }),
            }),
          }),
        };
      }
      return { insert };
    });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      registerForEvent(VALID_INPUT, mockClient, REFERENCE_NOW)
    ).rejects.toBeInstanceOf(EventEndedError);
    expect(insert).not.toHaveBeenCalled();
  });

  it("throws EventFullError and skips insert when remaining seats <= 0", async () => {
    const insert = vi.fn();
    const from = vi.fn((table: string) => {
      if (table === "events") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: SAMPLE_EVENT, error: null }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ count: 2, error: null }),
        }),
        insert,
      };
    });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      registerForEvent(VALID_INPUT, mockClient, REFERENCE_NOW)
    ).rejects.toBeInstanceOf(EventFullError);
    expect(insert).not.toHaveBeenCalled();
  });

  it("maps Postgres trigger EVENT_FULL (P0001) to EventFullError on concurrent race", async () => {
    const single = vi.fn().mockResolvedValue({
      data: null,
      error: {
        code: "P0001",
        hint: "EVENT_FULL",
        message: "Event is full",
      },
    });
    const insert = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({ single }),
    });
    const from = vi.fn((table: string) => {
      if (table === "events") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: SAMPLE_EVENT, error: null }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ count: 1, error: null }),
        }),
        insert,
      };
    });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      registerForEvent(VALID_INPUT, mockClient, REFERENCE_NOW)
    ).rejects.toBeInstanceOf(EventFullError);
  });

  it("maps Postgres trigger EVENT_ENDED (P0001) to EventEndedError", async () => {
    const single = vi.fn().mockResolvedValue({
      data: null,
      error: {
        code: "P0001",
        hint: "EVENT_ENDED",
        message: "Event has already ended",
      },
    });
    const insert = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({ single }),
    });
    const from = vi.fn((table: string) => {
      if (table === "events") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: SAMPLE_EVENT, error: null }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ count: 1, error: null }),
        }),
        insert,
      };
    });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      registerForEvent(VALID_INPUT, mockClient, REFERENCE_NOW)
    ).rejects.toBeInstanceOf(EventEndedError);
  });

  it("throws DuplicateRegistrationError on unique constraint violation (23505)", async () => {
    const single = vi.fn().mockResolvedValue({
      data: null,
      error: {
        code: "23505",
        message: "duplicate key value violates unique constraint",
      },
    });
    const insert = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({ single }),
    });
    const from = vi.fn((table: string) => {
      if (table === "events") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: SAMPLE_EVENT, error: null }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ count: 1, error: null }),
        }),
        insert,
      };
    });
    const mockClient = { from } as unknown as SupabaseClient;

    await expect(
      registerForEvent(VALID_INPUT, mockClient, REFERENCE_NOW)
    ).rejects.toBeInstanceOf(DuplicateRegistrationError);
  });

  it("inserts a normalized registration when seats are available", async () => {
    const single = vi
      .fn()
      .mockResolvedValue({ data: SAMPLE_REGISTRATION, error: null });
    const insertSelect = vi.fn().mockReturnValue({ single });
    const insert = vi.fn().mockReturnValue({ select: insertSelect });
    const from = vi.fn((table: string) => {
      if (table === "events") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: SAMPLE_EVENT, error: null }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ count: 1, error: null }),
        }),
        insert,
      };
    });
    const mockClient = { from } as unknown as SupabaseClient;

    const created = await registerForEvent(
      VALID_INPUT,
      mockClient,
      REFERENCE_NOW
    );

    expect(insert).toHaveBeenCalledWith({
      event_id: EVENT_ID,
      student_name: "Alex Rivera",
      student_email: "alex.rivera@university.edu",
    });
    expect(created).toEqual(SAMPLE_REGISTRATION);
  });
});
