import { BLOCKING_STATUSES, canBeActive } from "./bookingIndex.js";
import { isValidDateString, todayInIst } from "./istDate.js";

const TRANSITIONS = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Completed", "Cancelled"],
  Completed: ["Confirmed"], // undoes a wrong click
  Cancelled: ["Pending"],
};

export const STATUSES = Object.keys(TRANSITIONS);

/** The statuses a record may move to today. `doc` must be a plain object. */
export function nextStatuses(doc) {
  if (!STATUSES.includes(doc.status)) return [];

  const date = isValidDateString(doc.appointmentDate) ? doc.appointmentDate : null;
  const today = todayInIst();

  return TRANSITIONS[doc.status].filter((to) => {
    if (to === "Completed") return date !== null && date <= today;
    if (!BLOCKING_STATUSES.includes(doc.status)) {
      return date !== null && date >= today && canBeActive(doc);
    }
    return true;
  });
}
