import { getMongoConnectionState, tryConnectDB } from "@/lib/mongodb";
import { getRedisStatus } from "@/lib/redis";
import { successResponse } from "@/lib/api-response";

export async function GET() {
  await tryConnectDB();
  const mongo = getMongoConnectionState();
  const redis = await getRedisStatus();

  return successResponse({
    status: "ok",
    service: "brownie-buddies-api",
    timestamp: new Date().toISOString(),
    dependencies: {
      mongodb: mongo,
      redis,
    },
  });
}
