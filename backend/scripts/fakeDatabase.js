// In-memory stand-in for the parts of MongoDB the appointment and login code uses.
// For tests only: it follows MongoDB's rules but does not prove the real ones work.
import express from "express";
import session from "express-session";
import helmet from "helmet";
import mongoose from "mongoose";
import { createSessionMiddleware } from "../config/session.js";
import errorHandler from "../middleware/errorHandler.js";
import Admin from "../models/Admin.js";
import Appointment from "../models/Appointment.js";
import appointmentRoutes from "../routes/appointmentRoutes.js";
import authRoutes from "../routes/authRoutes.js";
import { BLOCKING_STATUSES, BOOKING_INDEX_KEYS } from "../utils/bookingIndex.js";

const OPERATORS = {
  $in: (value, list) => list.includes(value),
  $gte: (value, limit) => typeof value === typeof limit && value >= limit,
  $lte: (value, limit) => typeof value === typeof limit && value <= limit,
  $regex: (value, pattern, { $options }) => typeof value === "string" && new RegExp(pattern, $options).test(value),
  $options: () => true,
};

const matches = (doc, filter) =>
  Object.entries(filter).every(([key, wanted]) => {
    const operators = wanted && typeof wanted === "object" ? Object.keys(wanted).filter((k) => k.startsWith("$")) : [];
    if (operators.length === 0) return String(doc[key]) === String(wanted);
    return operators.every((name) => OPERATORS[name](doc[key], wanted[name], wanted));
  });

function project(doc, projection = {}) {
  const wanted = Object.keys(projection).filter((key) => projection[key]);
  const hidden = Object.keys(projection).filter((key) => !projection[key]);
  return Object.fromEntries(
    Object.entries(doc).filter(([key]) => (wanted.length ? key === "_id" || wanted.includes(key) : !hidden.includes(key)))
  );
}

function sorted(docs, sort, collation) {
  const { compare } = new Intl.Collator(collation?.locale ?? "en", { numeric: collation?.numericOrdering === true });
  return [...docs].sort((a, b) => {
    for (const [key, direction] of sort instanceof Map ? sort : Object.entries(sort ?? {})) {
      const order = compare(String(a[key]), String(b[key]));
      if (order) return order * direction;
    }
    return 0;
  });
}

/** Replaces a model's collection. Anything not listed here fails loudly. */
function fakeCollection(model, state) {
  const guard = async () => {
    if (state.error) throw state.error;
    if (state.before) await state.before();
  };
  const store = (doc) => {
    const active = (d) => BLOCKING_STATUSES.includes(d.status);
    const keys = Object.keys(BOOKING_INDEX_KEYS);
    const clash = state.docs.some(
      (other) => String(other._id) !== String(doc._id) && active(doc) && active(other) && keys.every((key) => other[key] === doc[key])
    );
    if (state.unique && clash) {
      throw new mongoose.mongo.MongoServerError({
        message: `E11000 duplicate key { phone: "${doc.phone}" }`,
        code: 11000,
        keyPattern: BOOKING_INDEX_KEYS,
      });
    }
    const index = state.docs.findIndex((other) => String(other._id) === String(doc._id));
    if (index === -1) state.docs.push(doc);
    else state.docs[index] = doc;
  };
  const update = async (filter, change) => {
    await guard();
    const doc = state.docs.find((d) => matches(d, filter));
    if (doc) store({ ...doc, ...change.$set });
    return doc && state.docs.find((d) => String(d._id) === String(doc._id));
  };
  const find = (filter, { projection, sort, skip = 0, limit, collation } = {}) => {
    const found = sorted(state.docs.filter((doc) => matches(doc, filter)), sort, collation);
    return found.slice(skip, limit ? skip + limit : undefined).map((doc) => project(doc, projection));
  };

  Object.assign(model.collection, {
    insertOne: async (doc) => {
      await guard();
      store(doc);
      return { acknowledged: true, insertedId: doc._id };
    },
    find: (filter, options) => ({
      toArray: async () => {
        await guard();
        return find(filter, options);
      },
    }),
    findOne: async (filter, options) => {
      await guard();
      return find(filter, options)[0] ?? null;
    },
    findOneAndUpdate: async (filter, change, options) => {
      if (state.beforeUpdate) await state.beforeUpdate();
      const doc = await update(filter, change);
      return doc ? project(doc, options.projection) : null;
    },
    updateOne: async (filter, change) => {
      const doc = await update(filter, change);
      return { acknowledged: true, matchedCount: doc ? 1 : 0, modifiedCount: doc ? 1 : 0 };
    },
    countDocuments: async (filter) => {
      await guard();
      return state.docs.filter((doc) => matches(doc, filter)).length;
    },
    aggregate: (pipeline) => ({
      toArray: async () => {
        await guard();
        if (JSON.stringify(pipeline) !== '[{"$group":{"_id":"$status","count":{"$sum":1}}}]') {
          throw new Error("unexpected aggregate");
        }
        return Object.entries(Object.groupBy(state.docs, (doc) => doc.status)).map(([_id, docs]) => ({ _id, count: docs.length }));
      },
    }),
  });
}

/** The real routes and login on top of the stand-in. */
export function createFakeApp() {
  process.env.NODE_ENV = "test";
  process.env.SESSION_SECRET = "only-for-tests-only-for-tests-only-for-tests";
  delete process.env.COOKIE_SECURE;
  delete process.env.COOKIE_DOMAIN;
  delete process.env.COOKIE_SAMESITE;

  const appointments = { docs: [], unique: true };
  const admins = { docs: [] };
  fakeCollection(Appointment, appointments);
  fakeCollection(Admin, admins);

  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.json());
  app.use(createSessionMiddleware({ store: new session.MemoryStore() }));
  app.use("/api/auth", authRoutes);
  app.use("/api/appointments", appointmentRoutes);

  return { app, appointments, admins, finish: () => app.use(errorHandler) };
}
