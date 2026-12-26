import mongoose from "mongoose";

const SESSION_COLLECTION = "sessions";

export async function destroyAllSessionsForAdmin(adminId) {
  const result = await mongoose.connection
    .collection(SESSION_COLLECTION)
    .deleteMany({
      "session.adminId": String(adminId),
    });

  return result.deletedCount;
}