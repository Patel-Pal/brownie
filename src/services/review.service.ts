import crypto from "crypto";
import { SEED_REVIEWS } from "@/constants/seed-data";
import { connectDB, isMongoConfigured, tryConnectDB } from "@/lib/mongodb";
import { CACHE_KEYS, cacheDelete } from "@/lib/redis";
import type { CreateReviewInput } from "@/lib/validations/review";
import { Review } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import type { ReviewDTO, SessionUser } from "@/types";
import { sanitizeText } from "@/utils/format";

export async function listApprovedReviews(): Promise<ReviewDTO[]> {
  const conn = await tryConnectDB();
  if (!conn) {
    return SEED_REVIEWS.map((r, idx) => ({ ...r, id: `seed-rev-${idx + 1}` }));
  }

  const docs = await Review.find({ status: "approved", deletedAt: null })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return docs.map((r) => ({
    id: r._id.toString(),
    customerName: r.customerName,
    rating: r.rating,
    comment: r.comment,
    orderReference: r.orderReference,
    status: r.status,
    isVerified: r.isVerified,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function listAllReviewsForAdmin(): Promise<ReviewDTO[]> {
  if (!isMongoConfigured()) return [];
  await connectDB();

  const docs = await Review.find({ deletedAt: null })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return docs.map((r) => ({
    id: r._id.toString(),
    customerName: r.customerName,
    customerEmail: r.customerEmail,
    customerPhone: r.customerPhone,
    rating: r.rating,
    comment: r.comment,
    orderReference: r.orderReference,
    status: r.status,
    isVerified: r.isVerified,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function submitCustomerReview(
  input: CreateReviewInput,
  ipAddress: string
): Promise<ReviewDTO> {
  if (!isMongoConfigured()) {
    throw new Error(
      "Database is not connected yet. Configure MONGODB_URI to store customer reviews."
    );
  }

  await connectDB();

  const normalizedEmail = input.customerEmail?.trim().toLowerCase() || undefined;
  const normalizedPhone = input.customerPhone?.trim() || undefined;

  // Duplicate submission guard within 24 hours for same email or phone
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const duplicateQuery: Record<string, unknown>[] = [];
  if (normalizedEmail) duplicateQuery.push({ customerEmail: normalizedEmail });
  if (normalizedPhone) duplicateQuery.push({ customerPhone: normalizedPhone });

  if (duplicateQuery.length > 0) {
    const recent = await Review.findOne({
      $or: duplicateQuery,
      createdAt: { $gte: cutoff },
      deletedAt: null,
    }).lean();

    if (recent) {
      throw new Error(
        "DUPLICATE_REVIEW:You have already submitted a review within the last 24 hours. Thank you for your feedback!"
      );
    }
  }

  const ipHash = crypto.createHash("sha256").update(ipAddress).digest("hex");

  const doc = await Review.create({
    customerName: sanitizeText(input.customerName),
    customerEmail: normalizedEmail,
    customerPhone: normalizedPhone,
    rating: input.rating,
    comment: sanitizeText(input.comment),
    orderReference: input.orderReference?.trim() || undefined,
    status: "pending",
    isVerified: Boolean(input.orderReference?.trim()),
    ipHash,
  });

  return {
    id: doc._id.toString(),
    customerName: doc.customerName,
    rating: doc.rating,
    comment: doc.comment,
    orderReference: doc.orderReference,
    status: doc.status,
    isVerified: doc.isVerified,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function moderateReview(
  reviewId: string,
  status: "approved" | "rejected" | "pending",
  actor: SessionUser,
  ipAddress?: string
): Promise<ReviewDTO | null> {
  await connectDB();

  const doc = await Review.findOneAndUpdate(
    { _id: reviewId, deletedAt: null },
    {
      $set: {
        status,
        moderatedBy: actor.id,
        moderatedAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  if (!doc) return null;

  await cacheDelete(CACHE_KEYS.PUBLIC_LANDING);

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: `review.${status}`,
    entityType: "Review",
    entityId: doc._id.toString(),
    metadata: { status },
    ipAddress,
  });

  return {
    id: doc._id.toString(),
    customerName: doc.customerName,
    customerEmail: doc.customerEmail,
    customerPhone: doc.customerPhone,
    rating: doc.rating,
    comment: doc.comment,
    orderReference: doc.orderReference,
    status: doc.status,
    isVerified: doc.isVerified,
    createdAt: doc.createdAt.toISOString(),
  };
}
