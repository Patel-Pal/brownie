import { config as loadEnv } from "dotenv";
import mongoose from "mongoose";

loadEnv({ path: ".env.local" });
loadEnv();
import { ROLE_DEFINITIONS } from "../src/constants/permissions";
import {
  DEFAULT_BUSINESS_SETTINGS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  toProductVariations,
} from "../src/constants/seed-data";
import { hashPassword } from "../src/lib/password";
import {
  BusinessSettings,
  Category,
  Product,
  Review,
  Role,
  User,
} from "../src/models";
import type { RoleSlug } from "../src/types";

const DEFAULT_STAFF: {
  name: string;
  email: string;
  phone: string;
  role: RoleSlug;
  password: string;
}[] = [
  {
    name: "Aarav Mehta (Founder & Admin)",
    email: "admin@browniebuddies.in",
    phone: "+91 98230 10001",
    role: "admin",
    password: process.env.SEED_ADMIN_PASSWORD || "Brownie@123",
  },
  {
    name: "Kabir Sharma (Floor Waiter)",
    email: "waiter@browniebuddies.in",
    phone: "+91 98230 10002",
    role: "waiter",
    password: process.env.SEED_STAFF_PASSWORD || "Brownie@123",
  },
  {
    name: "Chef Rhea Verma (Head Pastry Chef)",
    email: "chef@browniebuddies.in",
    phone: "+91 98230 10003",
    role: "chef",
    password: process.env.SEED_STAFF_PASSWORD || "Brownie@123",
  },
];

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Error: MONGODB_URI is not set in environment.");
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(uri);
  console.log("Connected.");

  // 1. Seed Roles
  const roleMap = new Map<RoleSlug, mongoose.Types.ObjectId>();
  for (const slug of Object.keys(ROLE_DEFINITIONS) as RoleSlug[]) {
    const def = ROLE_DEFINITIONS[slug];
    const roleDoc = await Role.findOneAndUpdate(
      { slug },
      {
        $set: {
          name: def.name,
          description: def.description,
          permissions: def.permissions,
          isSystem: true,
        },
      },
      { upsert: true, returnDocument: "after" }
    );
    roleMap.set(slug, roleDoc._id);
  }
  console.log(`Seeded ${roleMap.size} roles.`);

  // 1b. Retire the old "reception" role: billing now happens on the waiter screen.
  // Users are soft-deleted and deactivated (reversible); the role document is removed.
  // Raw collection calls are used because "reception" is no longer part of the typed role enum.
  const retiredUsers = await User.collection.updateMany(
    { role: "reception", deletedAt: null },
    { $set: { isActive: false, deletedAt: new Date() } }
  );
  const retiredRoles = await Role.collection.deleteMany({ slug: "reception" });
  if (retiredUsers.modifiedCount > 0 || retiredRoles.deletedCount > 0) {
    console.log(
      `Retired reception role: ${retiredUsers.modifiedCount} user(s) deactivated, ${retiredRoles.deletedCount} role document(s) removed.`
    );
  }

  // 2. Seed Staff Users
  for (const staff of DEFAULT_STAFF) {
    const existing = await User.findOne({ email: staff.email });
    if (!existing) {
      const passwordHash = await hashPassword(staff.password);
      await User.create({
        name: staff.name,
        email: staff.email,
        phone: staff.phone,
        passwordHash,
        role: staff.role,
        roleRef: roleMap.get(staff.role),
        isActive: true,
      });
    }
  }
  console.log(`Verified ${DEFAULT_STAFF.length} default staff accounts.`);

  // 3. Seed Categories
  const categoryMap = new Map<string, mongoose.Types.ObjectId>();
  for (const cat of SEED_CATEGORIES) {
    const catDoc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $set: cat },
      { upsert: true, returnDocument: "after" }
    );
    categoryMap.set(cat.slug, catDoc._id);
  }
  console.log(`Seeded ${categoryMap.size} menu categories.`);

  // 4. Seed Products
  const productMap = new Map<string, mongoose.Types.ObjectId>();
  for (const prod of SEED_PRODUCTS) {
    const categoryId = categoryMap.get(prod.categorySlug);
    if (!categoryId) continue;

    const productDoc = await Product.findOneAndUpdate(
      { slug: prod.slug },
      {
        $set: {
          name: prod.name,
          slug: prod.slug,
          category: categoryId,
          shortDescription: prod.shortDescription,
          description: prod.description,
          price: prod.price,
          images: prod.images,
          variations: toProductVariations(prod.variations),
          dietaryType: prod.dietaryType,
          isAvailable: prod.isAvailable,
          isFeatured: prod.isFeatured,
          isBestSeller: prod.isBestSeller,
          salesCount: prod.salesCount,
          tags: prod.tags,
          preparationTimeMins: prod.preparationTimeMins,
          deletedAt: null,
        },
      },
      { upsert: true, returnDocument: "after" }
    );
    productMap.set(prod.slug, productDoc._id);
  }
  console.log(`Seeded ${productMap.size} menu products.`);

  // 5. Ingredients and recipes are intentionally not seeded; they are managed from the admin UI.

  // 6. Seed Approved Reviews (only if collection is empty)
  const existingReviews = await Review.countDocuments();
  if (existingReviews === 0) {
    await Review.insertMany(
      SEED_REVIEWS.map((r) => ({
        customerName: r.customerName,
        customerEmail: r.customerEmail,
        customerPhone: r.customerPhone,
        rating: r.rating,
        comment: r.comment,
        orderReference: r.orderReference,
        status: r.status,
        isVerified: r.isVerified,
        createdAt: new Date(r.createdAt),
      }))
    );
    console.log(`Seeded ${SEED_REVIEWS.length} customer reviews.`);
  } else {
    console.log(`Skipped reviews (${existingReviews} already exist).`);
  }

  // 7. Seed Business Settings
  await BusinessSettings.findOneAndUpdate(
    { singletonKey: "default" },
    { $setOnInsert: { singletonKey: "default", ...DEFAULT_BUSINESS_SETTINGS } },
    { upsert: true, returnDocument: "after" }
  );
  console.log("Verified BusinessSettings singleton.");

  console.log("\nSeed completed successfully!");
  console.log("Demo Login Credentials (password: Brownie@123):");
  console.log("  Admin:     admin@browniebuddies.in");
  console.log("  Waiter:    waiter@browniebuddies.in");
  console.log("  Chef:      chef@browniebuddies.in");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
