import Appointment from "../models/Appointment.js";
import { BLOCKING_STATUSES, isBookingConflict } from "../utils/bookingIndex.js";
import { readBooking } from "../utils/bookingRules.js";
import { isValidDateString, todayInIst } from "../utils/istDate.js";
import { STATUSES, nextStatuses } from "../utils/statusRules.js";
import {
  canBeTracked,
  createTrackingSecret,
  readTrackingToken,
  secretMatches,
  trackingToken,
} from "../utils/trackingToken.js";
import { checkTurnstile } from "../utils/turnstile.js";

const PAGE_SIZE = 20;
const LIST_FIELDS = "patientName phone appointmentDate slot session status";
const DETAIL_FIELDS = `${LIST_FIELDS} age gender email reason existingPatient createdAt updatedAt`;

const refuse = (res, status, message) => res.status(status).json({ success: false, message });

// Logs only the error's name: its message can contain patient details.
function fail(res, action, error, message) {
  console.error(`${action} failed (${error?.name ?? "Error"})`);

  return refuse(res, 500, message);
}

const isId = (value) => /^[a-f0-9]{24}$/i.test(value);
const NOT_FOUND = "Appointment not found.";

// ---- public ------------------------------------------------------------------
const INVALID_BOOKING = "Invalid appointment details. Please check the form and try again.";
const CHECK_REFUSED = "The security check did not succeed. Please try again.";
const CHECK_UNAVAILABLE =
  "The security check is not available. Please reload the page or call the clinic.";

export const createAppointment = async (req, res) => {
  try {
    const booking = readBooking(req.body);

    if (!booking) return refuse(res, 400, INVALID_BOOKING);

    // After validation, so a mistyped form does not use up the visitor's token.
    const check = await checkTurnstile(req.body.turnstileToken);

    if (check === "refused") return refuse(res, 403, CHECK_REFUSED);
    if (check !== "passed") return refuse(res, 503, CHECK_UNAVAILABLE);

    const { secret, hash } = createTrackingSecret();
    const { _id } = await Appointment.create({ ...booking, trackingTokenHash: hash });

    // The saved record is not returned: it holds the hash and patient details.
    res.set("Cache-Control", "no-store, private");
    res.status(201).json({
      success: true,
      message: "Appointment created successfully",
      trackingToken: trackingToken(_id, secret),
    });
  } catch (error) {
    if (error?.name === "ValidationError") return refuse(res, 400, INVALID_BOOKING);

    if (isBookingConflict(error)) {
      return refuse(
        res,
        409,
        "We could not complete this booking. Please try another session or date, or contact the clinic."
      );
    }

    fail(res, "Appointment booking", error, "Appointment booking failed. Please try again.");
  }
};

export const trackAppointment = async (req, res) => {
  res.set("Cache-Control", "no-store, private");

  try {
    const token = readTrackingToken(req.body?.token);
    const appointment =
      token &&
      (await Appointment.findById(token.id)
        .select("status appointmentDate slot +trackingTokenHash")
        .lean());

    // One reply for every reason, so nothing can be learned from a wrong link.
    if (
      !appointment ||
      !secretMatches(token.secret, appointment.trackingTokenHash) ||
      !canBeTracked(appointment.appointmentDate)
    ) {
      return refuse(res, 404, "This tracking link is not valid or has expired.");
    }

    const { status, appointmentDate, slot } = appointment;
    res.status(200).json({ success: true, appointment: { status, appointmentDate, slot } });
  } catch (error) {
    fail(res, "Appointment tracking", error, "Could not load the appointment. Please try again.");
  }
};

// ---- admin -------------------------------------------------------------------
/** Turns the requested filters into a database filter, or returns null if any is invalid. */
function readListQuery({ page = "1", from, to, status, q }) {
  const search = typeof q === "string" ? q.trim() : q;

  const valid =
    /^[1-9]\d{0,5}$/.test(page) &&
    [page, from, to, status, q].every((value) => value === undefined || typeof value === "string") &&
    (from === undefined || isValidDateString(from)) &&
    (to === undefined || isValidDateString(to)) &&
    (status === undefined || STATUSES.includes(status)) &&
    (search === undefined || (search.length >= 2 && search.length <= 100));

  if (!valid) return null;

  const filter = {};
  if (from || to) {
    filter.appointmentDate = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  }
  if (status) filter.status = status;
  if (search) {
    const digits = search.replace(/\D/g, "");

    // Phones are stored as 10 digits, so spaces and a +91 prefix are ignored.
    if (digits.length >= 2 && /^[\d\s()+-]+$/.test(search)) {
      filter.phone = { $regex: digits.slice(-10) };
    } else {
      filter.patientName = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }
  }

  return { page: Number(page), filter };
}

async function sendList(res, filters) {
  try {
    const query = readListQuery(filters);

    if (!query) return refuse(res, 400, "Invalid filters.");

    const { page, filter } = query;
    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .select(LIST_FIELDS)
        // Slots are text: numeric ordering puts "8:00 AM" before "10:00 AM".
        .collation({ locale: "en", numericOrdering: true })
        .sort({ appointmentDate: 1, session: -1, slot: 1, _id: 1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      appointments,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      total,
    });
  } catch (error) {
    fail(res, "Appointment list", error, "Failed to fetch appointments");
  }
}

// URLs end up in server and proxy logs, so names and phones are only accepted
// in the body of a search, never in the address.
export const getAppointments = (req, res) =>
  "q" in req.query
    ? refuse(res, 400, "Send searches to POST /api/appointments/search.")
    : sendList(res, req.query);

export const searchAppointments = (req, res) => {
  const { page, ...filters } = req.body ?? {};

  return sendList(res, { ...filters, page: Number.isInteger(page) ? String(page) : page });
};

export const getStats = async (req, res) => {
  try {
    const [today, groups] = await Promise.all([
      Appointment.countDocuments({
        appointmentDate: todayInIst(),
        status: { $in: BLOCKING_STATUSES },
      }),
      Appointment.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);
    const counts = Object.fromEntries(
      STATUSES.map((status) => [status, groups.find((group) => group._id === status)?.count ?? 0])
    );

    res.status(200).json({ success: true, stats: { today, ...counts } });
  } catch (error) {
    fail(res, "Appointment statistics", error, "Failed to fetch statistics");
  }
};

export const getAppointment = async (req, res) => {
  try {
    const appointment = isId(req.params.id)
      ? await Appointment.findById(req.params.id).select(DETAIL_FIELDS).lean()
      : null;

    if (!appointment) return refuse(res, 404, NOT_FOUND);

    res.status(200).json({ success: true, appointment, nextStatuses: nextStatuses(appointment) });
  } catch (error) {
    fail(res, "Appointment details", error, "Failed to fetch the appointment");
  }
};

export const updateStatus = async (req, res) => {
  const CHANGED = "This appointment was changed elsewhere. Please check it and try again.";

  try {
    const { id } = req.params;
    const { from, to } = req.body ?? {};

    if (!STATUSES.includes(from) || !STATUSES.includes(to)) {
      return refuse(res, 400, "Invalid status.");
    }

    const current = isId(id) ? await Appointment.findById(id).select(DETAIL_FIELDS).lean() : null;

    if (!current) return refuse(res, 404, NOT_FOUND);
    if (current.status !== from) return refuse(res, 409, CHANGED);
    if (!nextStatuses(current).includes(to)) {
      return refuse(res, 400, "This status change is not allowed for this appointment.");
    }

    // Matching on `from` makes this safe if another request got here first.
    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, status: from },
      { $set: { status: to } },
      { returnDocument: "after" }
    )
      .select(DETAIL_FIELDS)
      .lean();

    if (!appointment) return refuse(res, 409, CHANGED);

    res.status(200).json({ success: true, appointment, nextStatuses: nextStatuses(appointment) });
  } catch (error) {
    if (isBookingConflict(error)) {
      return refuse(
        res,
        409,
        "This patient already has another active booking for that date and session."
      );
    }

    fail(res, "Status change", error, "Could not change the status. Please try again.");
  }
};

/** Gives the appointment a new link. Any earlier link stops working. */
export const createTrackingLink = async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = isId(id)
      ? await Appointment.findById(id).select("appointmentDate").lean()
      : null;

    if (!appointment) return refuse(res, 404, NOT_FOUND);
    if (!canBeTracked(appointment.appointmentDate)) {
      return refuse(res, 400, "This appointment is too old for a tracking link.");
    }

    const { secret, hash } = createTrackingSecret();
    const { matchedCount } = await Appointment.updateOne(
      { _id: id },
      { $set: { trackingTokenHash: hash } }
    );

    if (matchedCount === 0) return refuse(res, 404, NOT_FOUND);

    res.status(200).json({ success: true, trackingToken: trackingToken(appointment._id, secret) });
  } catch (error) {
    fail(res, "Tracking link", error, "Could not create the link. Please try again.");
  }
};
