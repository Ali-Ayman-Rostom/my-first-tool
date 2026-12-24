import type { CampusEvent } from "./events";

const DEFAULT_DURATION_MS = 90 * 60 * 1000; // 1.5 hours

function formatUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function getEventTimeBounds(isoString: string): { start: Date; end: Date } {
  const parsed = new Date(isoString);
  const start = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const end = new Date(start.getTime() + DEFAULT_DURATION_MS);
  return { start, end };
}

export function buildGoogleCalendarUrl(event: CampusEvent): string {
  const { start, end } = getEventTimeBounds(event.date_time);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${formatUtcTimestamp(start)}/${formatUtcTimestamp(end)}`,
    details: `${event.description}\n\nOrganizer: ${event.organizer}\nEUI Campus Hub`,
    location: event.location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(event: CampusEvent): string {
  const { start, end } = getEventTimeBounds(event.date_time);
  const nowStamp = formatUtcTimestamp(new Date());

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EUI Campus Hub//University Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@eui-campus-hub`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${formatUtcTimestamp(start)}`,
    `DTEND:${formatUtcTimestamp(end)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(`${event.description}\n\nOrganizer: ${event.organizer}`)}`,
    `LOCATION:${escapeIcsText(event.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export function downloadEventIcs(event: CampusEvent): void {
  if (typeof window === "undefined") return;

  const content = buildIcsContent(event);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = window.URL.createObjectURL(blob);
  const safeSlug = event.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 50);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeSlug || "eui-event"}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
