const STORAGE_KEY = "eui_trusted_emails";
const TRUST_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface TrustedDeviceEntry {
  email: string;
  expiresAt: number;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function readEntries(now: number = Date.now()): TrustedDeviceEntry[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const valid: TrustedDeviceEntry[] = [];
    for (const item of parsed) {
      if (typeof item === "string" && item.trim()) {
        valid.push({
          email: normalizeEmail(item),
          expiresAt: now + TRUST_DURATION_MS,
        });
      } else if (
        item &&
        typeof item === "object" &&
        "email" in item &&
        typeof (item as { email: unknown }).email === "string"
      ) {
        const entry = item as { email: string; expiresAt?: unknown };
        const expiresAt =
          typeof entry.expiresAt === "number"
            ? entry.expiresAt
            : now + TRUST_DURATION_MS;
        if (expiresAt > now) {
          valid.push({
            email: normalizeEmail(entry.email),
            expiresAt,
          });
        }
      }
    }

    return valid;
  } catch {
    return [];
  }
}

function writeEntries(entries: TrustedDeviceEntry[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function isDeviceTrusted(
  email: string,
  now: number = Date.now()
): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;

  const entries = readEntries(now);
  return entries.some(
    (entry) => entry.email === normalized && entry.expiresAt > now
  );
}

export function trustDevice(email: string, now: number = Date.now()): void {
  const normalized = normalizeEmail(email);
  if (!normalized) return;

  const entries = readEntries(now).filter((entry) => entry.email !== normalized);
  entries.push({
    email: normalized,
    expiresAt: now + TRUST_DURATION_MS,
  });

  writeEntries(entries);
}
