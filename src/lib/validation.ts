export const EVENT_CATEGORIES = [
  "Workshop",
  "Seminar",
  "Club Activity",
  "Competition",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface CreateEventInput {
  title: string;
  description: string;
  category: string;
  organizer: string;
  date_time: string;
  location: string;
  capacity: number | string;
}

export interface ValidatedEventInput {
  title: string;
  description: string;
  category: EventCategory;
  organizer: string;
  date_time: string;
  location: string;
  capacity: number;
}

export type EventValidationErrors = Partial<
  Record<keyof CreateEventInput, string>
>;

export type ValidationResult =
  | { success: true; data: ValidatedEventInput }
  | { success: false; errors: EventValidationErrors; message: string };

export function isEventCategory(value: string): value is EventCategory {
  return (EVENT_CATEGORIES as readonly string[]).includes(value);
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export interface CreateRegistrationInput {
  event_id: string;
  student_name: string;
  student_email: string;
}

export interface ValidatedRegistrationInput {
  event_id: string;
  student_name: string;
  student_email: string;
}

export type RegistrationValidationErrors = Partial<
  Record<keyof CreateRegistrationInput, string>
>;

export type RegistrationValidationResult =
  | { success: true; data: ValidatedRegistrationInput }
  | {
      success: false;
      errors: RegistrationValidationErrors;
      message: string;
    };

export function validateRegistrationInput(
  input: CreateRegistrationInput
): RegistrationValidationResult {
  const errors: RegistrationValidationErrors = {};

  const eventId =
    typeof input.event_id === "string" ? input.event_id.trim() : "";
  if (!eventId || !isValidUuid(eventId)) {
    errors.event_id = "A valid event ID is required.";
  }

  const studentName =
    typeof input.student_name === "string" ? input.student_name.trim() : "";
  if (!studentName) {
    errors.student_name = "Name is required.";
  }

  const studentEmail =
    typeof input.student_email === "string"
      ? input.student_email.trim().toLowerCase()
      : "";
  if (!studentEmail) {
    errors.student_email = "University email is required.";
  } else if (!EMAIL_PATTERN.test(studentEmail)) {
    errors.student_email = "Please enter a valid email address.";
  }

  const errorMessages = Object.values(errors);
  if (errorMessages.length > 0) {
    return {
      success: false,
      errors,
      message: errorMessages.join(" "),
    };
  }

  return {
    success: true,
    data: {
      event_id: eventId,
      student_name: studentName,
      student_email: studentEmail,
    },
  };
}

export function validateEventInput(input: CreateEventInput): ValidationResult {
  const errors: EventValidationErrors = {};

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) {
    errors.title = "Title is required.";
  }

  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  if (!description) {
    errors.description = "Description is required.";
  }

  const category =
    typeof input.category === "string" ? input.category.trim() : "";
  if (!category) {
    errors.category = "Category is required.";
  } else if (!isEventCategory(category)) {
    errors.category = `Category must be one of: ${EVENT_CATEGORIES.join(", ")}.`;
  }

  const organizer =
    typeof input.organizer === "string" ? input.organizer.trim() : "";
  if (!organizer) {
    errors.organizer = "Organizer is required.";
  }

  const rawDateTime =
    typeof input.date_time === "string" ? input.date_time.trim() : "";
  let normalizedDateTime = "";
  if (!rawDateTime) {
    errors.date_time = "Date and time are required.";
  } else {
    const parsedDate = new Date(rawDateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.date_time = "Please enter a valid date and time.";
    } else {
      normalizedDateTime = parsedDate.toISOString();
    }
  }

  const location =
    typeof input.location === "string" ? input.location.trim() : "";
  if (!location) {
    errors.location = "Location is required.";
  }

  const rawCapacity = input.capacity;
  let parsedCapacity = NaN;
  if (typeof rawCapacity === "number") {
    parsedCapacity = rawCapacity;
  } else if (typeof rawCapacity === "string" && rawCapacity.trim() !== "") {
    parsedCapacity = Number(rawCapacity.trim());
  }

  if (
    !Number.isFinite(parsedCapacity) ||
    !Number.isInteger(parsedCapacity) ||
    parsedCapacity <= 0
  ) {
    errors.capacity = "Capacity must be a whole number greater than 0.";
  }

  const errorMessages = Object.values(errors);
  if (errorMessages.length > 0) {
    return {
      success: false,
      errors,
      message: errorMessages.join(" "),
    };
  }

  return {
    success: true,
    data: {
      title,
      description,
      category: category as EventCategory,
      organizer,
      date_time: normalizedDateTime,
      location,
      capacity: parsedCapacity,
    },
  };
}
