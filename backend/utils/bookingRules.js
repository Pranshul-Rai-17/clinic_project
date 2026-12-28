import {
  addDays,
  isValidDateString,
  todayInIst,
  tomorrowInIst,
  weekdayOfDateString,
} from "./istDate.js";

// These rules mirror the booking form in src/pages/Appointment.jsx.
// npm run test:dates fails if the slot lists stop matching.
const WEEKDAY_SLOTS = ["7:30 AM", "8:00 AM", "8:30 AM", "8:00 PM", "8:30 PM", "9:00 PM"];
const SUNDAY_SLOTS = ["8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM", "10:00 AM"];
const MAX_DAYS_AHEAD = 365;

const GENDERS = ["Male", "Female", "Other"];
export const PHONE_PATTERN = /^[6-9]\d{9}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_REASON_WORDS = 2;
const MAX_REASON_WORDS = 200;

// YYYY-MM-DD strings sort in date order, so they can be compared directly.
export function isBookableDate(date, now = Date.now()) {
  return (
    isValidDateString(date) &&
    date >= tomorrowInIst(now) &&
    date <= addDays(todayInIst(now), MAX_DAYS_AHEAD)
  );
}

export function slotsForDate(date) {
  return weekdayOfDateString(date) === 0 ? SUNDAY_SLOTS : WEEKDAY_SLOTS;
}

export function sessionForSlot(slot) {
  return slot.endsWith("AM") ? "Morning" : "Evening";
}

const isName = (value) => typeof value === "string" && value.trim().length >= 2;

const isAge = (value) => Number.isInteger(value) && value >= 1 && value <= 120;

const isPhone = (value) => typeof value === "string" && PHONE_PATTERN.test(value);

const isOptionalEmail = (value) =>
  value === undefined || value === "" || (typeof value === "string" && EMAIL_PATTERN.test(value));

// Every listed reason, in English and Hindi, is itself at least two words,
// so the form's limits for a typed reason cover both cases.
function isReason(value) {
  if (typeof value !== "string") return false;

  const words = value.split(/\s+/).filter(Boolean).length;

  return words >= MIN_REASON_WORDS && words <= MAX_REASON_WORDS;
}

/**
 * Turns a public request body into the exact fields to save, or returns null
 * if anything is invalid. Fields not listed here are never passed on.
 */
export function readBooking(body) {
  const {
    patientName,
    age,
    gender,
    phone,
    email,
    appointmentDate,
    slot,
    reason,
    existingPatient,
  } = body ?? {};

  const valid =
    isName(patientName) &&
    isAge(age) &&
    GENDERS.includes(gender) &&
    isPhone(phone) &&
    isOptionalEmail(email) &&
    isBookableDate(appointmentDate) &&
    slotsForDate(appointmentDate).includes(slot) &&
    isReason(reason) &&
    typeof existingPatient === "boolean";

  if (!valid) return null;

  return {
    patientName: patientName.trim(),
    age,
    gender,
    phone,
    email: email ?? "",
    appointmentDate,
    slot,
    session: sessionForSlot(slot),
    reason: reason.trim(),
    existingPatient,
    status: "Pending",
  };
}
