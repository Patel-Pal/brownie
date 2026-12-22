import { connectDB } from "@/lib/mongodb";
import { CACHE_KEYS, cacheDelete } from "@/lib/redis";
import type { UpdateBusinessSettingsInput } from "@/lib/validations/settings";
import { BusinessSettings } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import type { BusinessSettingsDTO, SessionUser } from "@/types";

export async function updateBusinessSettings(
  input: UpdateBusinessSettingsInput,
  actor: SessionUser,
  ipAddress?: string
): Promise<BusinessSettingsDTO> {
  await connectDB();

  const doc = await BusinessSettings.findOneAndUpdate(
    { singletonKey: "default" },
    {
      $set: {
        ...input,
        updatedBy: actor.id,
      },
    },
    { upsert: true, new: true }
  ).lean();

  await cacheDelete(CACHE_KEYS.SETTINGS, CACHE_KEYS.PUBLIC_LANDING);

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "settings.updated",
    entityType: "BusinessSettings",
    entityId: doc._id.toString(),
    ipAddress,
  });

  return {
    storeName: doc.storeName,
    tagline: doc.tagline,
    logoUrl: doc.logoUrl,
    address: doc.address,
    city: doc.city,
    phone: doc.phone,
    whatsappNumber: doc.whatsappNumber,
    email: doc.email,
    instagramUrl: doc.instagramUrl,
    googleMapsUrl: doc.googleMapsUrl,
    gstNumber: doc.gstNumber,
    gstEnabled: doc.gstEnabled !== false,
    taxPercentage: doc.taxPercentage,
    iceCreamEnabled: doc.iceCreamEnabled === true,
    iceCreamPrice: doc.iceCreamPrice ?? 0,
    currencySymbol: doc.currencySymbol,
    receiptFooterMessage: doc.receiptFooterMessage,
    heroHeading: doc.heroHeading,
    heroSubheading: doc.heroSubheading,
    openingHours: doc.openingHours,
  };
}
