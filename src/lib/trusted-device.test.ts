import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isDeviceTrusted, trustDevice } from "./trusted-device";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe("trusted-device", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {
      localStorage: createMemoryStorage(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns false for untrusted emails and true after trusting", () => {
    const now = 1_700_000_000_000;
    expect(isDeviceTrusted("student@eui.edu.eg", now)).toBe(false);

    trustDevice("  Student@EUI.edu.eg  ", now);

    expect(isDeviceTrusted("student@eui.edu.eg", now + 1000)).toBe(true);
    expect(isDeviceTrusted("other@eui.edu.eg", now + 1000)).toBe(false);
  });

  it("expires trusted devices after 30 days", () => {
    const now = 1_700_000_000_000;
    trustDevice("student@eui.edu.eg", now);

    const thirtyOneDaysMs = 31 * 24 * 60 * 60 * 1000;
    expect(isDeviceTrusted("student@eui.edu.eg", now + thirtyOneDaysMs)).toBe(
      false
    );
  });
});
