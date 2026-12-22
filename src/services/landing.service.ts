import type { PipelineStage } from "mongoose";
import {
  DEFAULT_BUSINESS_SETTINGS,
  GALLERY_ITEMS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  toProductVariations,
} from "@/constants/seed-data";
import { tryConnectDB } from "@/lib/mongodb";
import { CACHE_KEYS, CACHE_TTL, cacheGet, cacheSet } from "@/lib/redis";
import { BusinessSettings, Category, Product, Review } from "@/models";
import { mapProduct, type ProductSource } from "@/services/mappers";
import type {
  BusinessSettingsDTO,
  CategoryDTO,
  GalleryItemDTO,
  ProductDTO,
  ReviewDTO,
} from "@/types";

export interface LandingPayload {
  source: "mongodb" | "seed-fallback";
  settings: BusinessSettingsDTO;
  categories: CategoryDTO[];
  products: ProductDTO[];
  bestSellers: ProductDTO[];
  reviews: ReviewDTO[];
  averageRating: number;
  totalReviews: number;
  gallery: GalleryItemDTO[];
}

/** Seed data used only while MongoDB is not configured (for local preview). */
function buildFallbackPayload(): LandingPayload {
  const categories: CategoryDTO[] = SEED_CATEGORIES.map((c, idx) => ({
    ...c,
    id: `seed-cat-${idx + 1}`,
  }));

  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  const products: ProductDTO[] = SEED_PRODUCTS.map((p, idx) => {
    const cat = catBySlug.get(p.categorySlug);
    return {
      ...p,
      variations: toProductVariations(p.variations),
      id: `seed-prod-${idx + 1}`,
      categoryId: cat?.id ?? "seed-cat-1",
      categoryName: cat?.name ?? p.categoryName,
    };
  });

  const bestSellers = [...products]
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 6);

  const reviews: ReviewDTO[] = SEED_REVIEWS.map((r, idx) => ({
    ...r,
    id: `seed-rev-${idx + 1}`,
  }));

  const averageRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : 5;

  return {
    source: "seed-fallback",
    settings: DEFAULT_BUSINESS_SETTINGS,
    categories,
    products,
    bestSellers,
    reviews,
    averageRating,
    totalReviews: reviews.length,
    gallery: GALLERY_ITEMS,
  };
}

export async function getPublicSettings(): Promise<BusinessSettingsDTO> {
  const cached = await cacheGet<BusinessSettingsDTO>(CACHE_KEYS.SETTINGS);
  if (cached) return cached;

  const conn = await tryConnectDB();
  if (!conn) return DEFAULT_BUSINESS_SETTINGS;

  const doc = await BusinessSettings.findOne({ singletonKey: "default" }).lean();
  if (!doc) return DEFAULT_BUSINESS_SETTINGS;

  const dto: BusinessSettingsDTO = {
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
    openingHours:
      doc.openingHours && doc.openingHours.length === 7
        ? doc.openingHours
        : DEFAULT_BUSINESS_SETTINGS.openingHours,
  };

  await cacheSet(CACHE_KEYS.SETTINGS, dto, CACHE_TTL.SETTINGS);
  return dto;
}

export async function getPublicCategories(): Promise<CategoryDTO[]> {
  const cached = await cacheGet<CategoryDTO[]>(CACHE_KEYS.CATEGORIES);
  if (cached) return cached;

  const conn = await tryConnectDB();
  if (!conn) {
    return SEED_CATEGORIES.map((c, idx) => ({ ...c, id: `seed-cat-${idx + 1}` }));
  }

  const docs = await Category.find({ isActive: true, deletedAt: null })
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  const categories: CategoryDTO[] = docs.map((d) => ({
    id: d._id.toString(),
    name: d.name,
    slug: d.slug,
    description: d.description,
    image: d.image,
    sortOrder: d.sortOrder,
    isActive: d.isActive,
  }));

  await cacheSet(CACHE_KEYS.CATEGORIES, categories, CACHE_TTL.CATEGORIES);
  return categories;
}

export async function getPublicProducts(filters?: {
  categorySlug?: string;
  search?: string;
  bestSellersOnly?: boolean;
}): Promise<ProductDTO[]> {
  const conn = await tryConnectDB();
  if (!conn) {
    let items = buildFallbackPayload().products;
    if (filters?.categorySlug && filters.categorySlug !== "all") {
      items = items.filter((p) => p.categorySlug === filters.categorySlug);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (filters?.bestSellersOnly) {
      items = [...items].sort((a, b) => b.salesCount - a.salesCount).slice(0, 6);
    }
    return items;
  }

  const matchStage: Record<string, unknown> = { deletedAt: null };

  if (filters?.categorySlug && filters.categorySlug !== "all") {
    const categoryDoc = await Category.findOne({
      slug: filters.categorySlug,
      isActive: true,
      deletedAt: null,
    })
      .select("_id")
      .lean();
    if (!categoryDoc) return [];
    matchStage.category = categoryDoc._id;
  }

  if (filters?.search?.trim()) {
    const escaped = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    matchStage.$or = [{ name: regex }, { shortDescription: regex }, { tags: regex }];
  }

  const sortStage: Record<string, 1 | -1> = filters?.bestSellersOnly
    ? { salesCount: -1 }
    : { isFeatured: -1, salesCount: -1 };

  const pipeline: PipelineStage[] = [
    { $match: matchStage },
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    {
      $match: {
        categoryDoc: { $ne: [] },
        "categoryDoc.isActive": true,
        "categoryDoc.deletedAt": null,
      },
    },
    {
      $addFields: {
        category: { $arrayElemAt: ["$categoryDoc", 0] },
      },
    },
    { $sort: sortStage },
  ];

  if (filters?.bestSellersOnly) {
    pipeline.push({ $limit: 6 });
  }

  pipeline.push({
    $project: {
      __v: 0,
      categoryDoc: 0,
      "category.__v": 0,
      "category.description": 0,
      "category.image": 0,
      "category.sortOrder": 0,
      "category.isActive": 0,
      "category.createdAt": 0,
      "category.updatedAt": 0,
      "category.deletedAt": 0,
    },
  });

  const docs = await Product.aggregate<ProductSource>(pipeline);
  return docs.map((d) => mapProduct(d));
}

export async function getLandingData(): Promise<LandingPayload> {
  const cached = await cacheGet<LandingPayload>(CACHE_KEYS.PUBLIC_LANDING);
  if (cached) return cached;

  const conn = await tryConnectDB();
  if (!conn) {
    return buildFallbackPayload();
  }

  const [settings, categories, products, approvedReviews] = await Promise.all([
    getPublicSettings(),
    getPublicCategories(),
    getPublicProducts(),
    Review.find({ status: "approved", deletedAt: null })
      .sort({ createdAt: -1 })
      .limit(12)
      .lean(),
  ]);

  const reviews: ReviewDTO[] =
    approvedReviews.length > 0
      ? approvedReviews.map((r) => ({
          id: r._id.toString(),
          customerName: r.customerName,
          rating: r.rating,
          comment: r.comment,
          orderReference: r.orderReference,
          status: r.status,
          isVerified: r.isVerified,
          createdAt: r.createdAt.toISOString(),
        }))
      : SEED_REVIEWS.map((r, idx) => ({ ...r, id: `seed-rev-${idx + 1}` }));

  const averageRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : 5;

  const bestSellers = [...products].sort((a, b) => b.salesCount - a.salesCount).slice(0, 6);

  const payload: LandingPayload = {
    source: "mongodb",
    settings,
    categories,
    products,
    bestSellers,
    reviews,
    averageRating,
    totalReviews: reviews.length,
    gallery: GALLERY_ITEMS,
  };

  await cacheSet(CACHE_KEYS.PUBLIC_LANDING, payload, CACHE_TTL.PUBLIC_LANDING);
  return payload;
}
