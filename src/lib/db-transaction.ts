import mongoose, { type ClientSession } from "mongoose";
import { connectDB } from "@/lib/mongodb";

/**
 * Runs `work` inside a MongoDB multi-document transaction.
 * Used for stock movements, recipe default switching and other multi-write operations.
 */
export async function runInTransaction<T>(
  work: (session: ClientSession) => Promise<T>
): Promise<T> {
  await connectDB();
  const session = await mongoose.startSession();
  try {
    let result: T | undefined;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result as T;
  } finally {
    await session.endSession();
  }
}
