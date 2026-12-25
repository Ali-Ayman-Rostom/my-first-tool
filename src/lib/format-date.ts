export const CAMPUS_LOCALE = "en-US";
export const CAMPUS_TIME_ZONE = "Africa/Cairo";

export type DateInput = Date | string | number | null | undefined;
export type DateVariant = "default" | "short" | "long";

export interface FormatDateTimeOptions {
  includeWeekday?: boolean;
  includeYear?: boolean;
}

export interface FormatTimeOptions {
  includeSeconds?: boolean;
}

function toValidDate(input: DateInput): Date | null {
  if (input === null || input === undefined || input === "") {
    return null;
  }

  const parsed = input instanceof Date ? input : new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const dateFormatters: Record<DateVariant, Intl.DateTimeFormat> = {
  default: new Intl.DateTimeFormat(CAMPUS_LOCALE, {
    timeZone: CAMPUS_TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }),
  short: new Intl.DateTimeFormat(CAMPUS_LOCALE, {
    timeZone: CAMPUS_TIME_ZONE,
    month: "short",
    day: "numeric",
  }),
  long: new Intl.DateTimeFormat(CAMPUS_LOCALE, {
    timeZone: CAMPUS_TIME_ZONE,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }),
};

const timeFormatter = new Intl.DateTimeFormat(CAMPUS_LOCALE, {
  timeZone: CAMPUS_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

const timeWithSecondsFormatter = new Intl.DateTimeFormat(CAMPUS_LOCALE, {
  timeZone: CAMPUS_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});

const dateTimeFormatter = new Intl.DateTimeFormat(CAMPUS_LOCALE, {
  timeZone: CAMPUS_TIME_ZONE,
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const dateTimeWithWeekdayFormatter = new Intl.DateTimeFormat(CAMPUS_LOCALE, {
  timeZone: CAMPUS_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const dateTimeNoYearFormatter = new Intl.DateTimeFormat(CAMPUS_LOCALE, {
  timeZone: CAMPUS_TIME_ZONE,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const dateTimeWeekdayNoYearFormatter = new Intl.DateTimeFormat(CAMPUS_LOCALE, {
  timeZone: CAMPUS_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(
  input: DateInput,
  variant: DateVariant = "default"
): string {
  const parsed = toValidDate(input);
  if (!parsed) {
    return typeof input === "string" ? input : "";
  }

  return dateFormatters[variant].format(parsed);
}

export function formatTime(
  input: DateInput,
  options: FormatTimeOptions = {}
): string {
  const parsed = toValidDate(input);
  if (!parsed) {
    return "";
  }

  return options.includeSeconds
    ? timeWithSecondsFormatter.format(parsed)
    : timeFormatter.format(parsed);
}

export function formatDateTime(
  input: DateInput,
  options: FormatDateTimeOptions = {}
): string {
  const parsed = toValidDate(input);
  if (!parsed) {
    return typeof input === "string" ? input : "";
  }

  const { includeWeekday = false, includeYear = true } = options;

  if (includeWeekday && includeYear) {
    return dateTimeWithWeekdayFormatter.format(parsed);
  }
  if (includeWeekday && !includeYear) {
    return dateTimeWeekdayNoYearFormatter.format(parsed);
  }
  if (!includeWeekday && !includeYear) {
    return dateTimeNoYearFormatter.format(parsed);
  }
  return dateTimeFormatter.format(parsed);
}
