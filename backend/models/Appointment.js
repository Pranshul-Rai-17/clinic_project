import mongoose from "mongoose";
import { BOOKING_INDEX_KEYS, BOOKING_INDEX_OPTIONS } from "../utils/bookingIndex.js";
import { isValidDateString } from "../utils/istDate.js";

const appointmentSchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: true,
      trim: true,
    },

    age: {
      type: Number,
      required: true,
    },

    gender: {
      type: String,
      required: true,
    },

    phone: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      default: "",
    },

    appointmentDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidDateString,
        message: "appointmentDate must be a valid YYYY-MM-DD date",
      },
    },
    
    slot: {
      type: String,
      required: true,
      trim: true,
    },

    session: {
      type: String,
      enum: ["Morning", "Evening"],
      required: true,
    },

    reason: {
      type: String,
      required: true,
    },

    existingPatient: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Completed", "Cancelled"],
      default: "Pending",
    },

    // SHA-256 of the patient's private tracking secret; never sent to anyone.
    trackingTokenHash: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
    // Mongoose hides index build failures at startup, so this index is created
    // on purpose with: npm run index:bookings -- --apply
    autoIndex: false,
  }
);

appointmentSchema.index(BOOKING_INDEX_KEYS, BOOKING_INDEX_OPTIONS);

const Appointment = mongoose.model("Appointment", appointmentSchema);

export default Appointment;