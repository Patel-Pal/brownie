import type {
  BusinessSettingsDTO,
  CategoryDTO,
  GalleryItemDTO,
  ProductDTO,
  ProductVariation,
  ReviewDTO,
} from "@/types";

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettingsDTO = {
  storeName: "Brownie Buddies",
  tagline: "Freshly baked happiness in every bite.",
  address: "Shop 14, Artisan Cocoa Arcade, Koregaon Park Lane 6",
  city: "Pune, Maharashtra 411001",
  phone: "+91 98230 44812",
  whatsappNumber: "919823044812",
  email: "hello@browniebuddies.in",
  instagramUrl: "https://www.instagram.com/brownie_buddies_/",
  googleMapsUrl: "https://maps.google.com/?q=Koregaon+Park+Pune",
  gstNumber: "27AABCB9412K1Z5",
  gstEnabled: true,
  taxPercentage: 5,
  iceCreamEnabled: false,
  iceCreamPrice: 0,
  currencySymbol: "₹",
  receiptFooterMessage:
    "Thank you for sharing a little piece of brownie heaven with us! Follow @brownie_buddies_ on Instagram.",
  heroHeading: "A Little Piece of Brownie Heaven.",
  heroSubheading: "Freshly baked happiness in every bite.",
  openingHours: [
    { day: "Monday", open: "11:00 AM", close: "10:30 PM", isClosed: false },
    { day: "Tuesday", open: "11:00 AM", close: "10:30 PM", isClosed: false },
    { day: "Wednesday", open: "11:00 AM", close: "10:30 PM", isClosed: false },
    { day: "Thursday", open: "11:00 AM", close: "10:30 PM", isClosed: false },
    { day: "Friday", open: "11:00 AM", close: "11:30 PM", isClosed: false },
    { day: "Saturday", open: "10:30 AM", close: "11:30 PM", isClosed: false },
    { day: "Sunday", open: "10:30 AM", close: "11:00 PM", isClosed: false },
  ],
};

export const SEED_CATEGORIES: Omit<CategoryDTO, "id">[] = [
  {
    name: "Brownie Bowl",
    slug: "brownie-bowl",
    description: "Warm, moist brownies served in a bowl with rich chocolate toppings.",
    image:
      "https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=900&q=85",
    sortOrder: 1,
    isActive: true,
  },
  {
    name: "Strawberry Desserts",
    slug: "strawberry-desserts",
    description: "Fresh strawberries with liquid chocolate, served in glasses and bowls.",
    image:
      "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=85",
    sortOrder: 2,
    isActive: true,
  },
];

export interface SeedVariation {
  name: string;
  price: number;
  isAvailable: boolean;
}

export type SeedProduct = Omit<ProductDTO, "id" | "categoryId" | "categoryName" | "variations"> & {
  categoryName: string;
  variations: SeedVariation[];
};

/**
 * Derives how many portions a variation represents from its label,
 * e.g. "Box of 6 (Assorted)" → 6, "12 Piece Tower" → 12, "500 ML" → 1.
 */
export function derivePortionCount(variationName: string): number {
  const boxMatch = variationName.match(/Box of (\d+)/i);
  if (boxMatch) return Number(boxMatch[1]);
  const pieceMatch = variationName.match(/(\d+)\s*Piece/i);
  if (pieceMatch) return Number(pieceMatch[1]);
  return 1;
}

export function toProductVariations(variations: SeedVariation[]): ProductVariation[] {
  return variations.map((v) => ({ ...v, portionCount: derivePortionCount(v.name) }));
}

const BROWNIE_BOWL_IMAGE =
  "https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=900&q=85";
const STRAWBERRY_IMAGE =
  "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=85";

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    name: "Hot Chocolate Brownie",
    slug: "hot-chocolate-brownie",
    categorySlug: "brownie-bowl",
    categoryName: "Brownie Bowl",
    shortDescription: "Moist hot brownie with rich liquid chocolate topping.",
    description: "Moist hot brownie with rich liquid chocolate topping, served in a 500 ML bowl.",
    price: 100,
    images: [BROWNIE_BOWL_IMAGE],
    variations: [{ name: "500 ML", price: 100, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 10,
  },
  {
    name: "Triple Chocolate",
    slug: "triple-chocolate",
    categorySlug: "brownie-bowl",
    categoryName: "Brownie Bowl",
    shortDescription: "Moist hot chocolate brownie with white, milk and dark liquid chocolate.",
    description:
      "Moist hot chocolate brownie with rich liquid milk, white and dark chocolate topping, served in a 500 ML bowl.",
    price: 130,
    images: [BROWNIE_BOWL_IMAGE],
    variations: [{ name: "500 ML", price: 130, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 10,
  },
  {
    name: "Choco Chips",
    slug: "choco-chips",
    categorySlug: "brownie-bowl",
    categoryName: "Brownie Bowl",
    shortDescription: "Moist hot chocolate brownie with milk chocolate and choco chips topping.",
    description:
      "Moist hot chocolate brownie with rich milk liquid chocolate topping and choco chips, served in a 500 ML bowl.",
    price: 130,
    images: [BROWNIE_BOWL_IMAGE],
    variations: [{ name: "500 ML", price: 130, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 10,
  },
  {
    name: "Kit Kat",
    slug: "kit-kat",
    categorySlug: "brownie-bowl",
    categoryName: "Brownie Bowl",
    shortDescription: "Moist hot chocolate brownie with milk and dark liquid chocolate and Kit Kat.",
    description:
      "Moist hot chocolate brownie with rich milk and dark liquid chocolate topping and Kit Kat pieces, served in a 500 ML bowl.",
    price: 150,
    images: [BROWNIE_BOWL_IMAGE],
    variations: [{ name: "500 ML", price: 150, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 10,
  },
  {
    name: "Dry Fruits",
    slug: "dry-fruits",
    categorySlug: "brownie-bowl",
    categoryName: "Brownie Bowl",
    shortDescription: "Moist hot chocolate brownie with white liquid chocolate and dry fruits.",
    description:
      "Moist hot chocolate brownie with rich white liquid chocolate topping and dry fruits, served in a 500 ML bowl.",
    price: 150,
    images: [BROWNIE_BOWL_IMAGE],
    variations: [{ name: "500 ML", price: 150, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 10,
  },
  {
    name: "Red Velvet",
    slug: "red-velvet",
    categorySlug: "brownie-bowl",
    categoryName: "Brownie Bowl",
    shortDescription: "Moist hot red velvet brownie with rich spreader.",
    description: "Moist hot red velvet brownie with rich spreader, served in a 500 ML bowl.",
    price: 180,
    images: [BROWNIE_BOWL_IMAGE],
    variations: [{ name: "500 ML", price: 180, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 10,
  },
  {
    name: "Biscoff",
    slug: "biscoff",
    categorySlug: "brownie-bowl",
    categoryName: "Brownie Bowl",
    shortDescription: "Moist hot chocolate brownie with milk chocolate and Biscoff biscuit crust.",
    description:
      "Moist hot chocolate brownie with rich milk liquid chocolate topping and a Biscoff biscuit crust, served in a 500 ML bowl.",
    price: 180,
    images: [BROWNIE_BOWL_IMAGE],
    variations: [{ name: "500 ML", price: 180, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 10,
  },
  {
    name: "London Viral Strawberry Chocolate",
    slug: "london-viral-strawberry-chocolate",
    categorySlug: "strawberry-desserts",
    categoryName: "Strawberry Desserts",
    shortDescription: "Fresh strawberries with liquid milk chocolate.",
    description: "Fresh strawberries with liquid milk chocolate, served in a 300 ML portion.",
    price: 120,
    images: [STRAWBERRY_IMAGE],
    variations: [{ name: "300 ML", price: 120, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 8,
  },
  {
    name: "London Viral Strawberry Chocolate Bowl",
    slug: "london-viral-strawberry-chocolate-bowl",
    categorySlug: "strawberry-desserts",
    categoryName: "Strawberry Desserts",
    shortDescription: "Fresh strawberries with liquid chocolate in a bowl. Choose any two chocolates.",
    description:
      "Fresh strawberries with liquid chocolate in a 500 ML bowl. Choose any two of milk, white or dark chocolate.",
    price: 150,
    images: [STRAWBERRY_IMAGE],
    variations: [{ name: "500 ML", price: 150, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 8,
  },
  {
    name: "Premium Dessert Bowl",
    slug: "premium-dessert-bowl",
    categorySlug: "strawberry-desserts",
    categoryName: "Strawberry Desserts",
    shortDescription: "Moist hot brownie with rich liquid chocolate and fresh strawberries.",
    description:
      "Moist hot brownie with rich liquid chocolate and fresh strawberries topping, served in a 500 ML bowl.",
    price: 200,
    images: [STRAWBERRY_IMAGE],
    variations: [{ name: "500 ML", price: 200, isAvailable: true }],
    dietaryType: "veg",
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    salesCount: 0,
    tags: [],
    preparationTimeMins: 10,
  },
];

export const SEED_REVIEWS: Omit<ReviewDTO, "id">[] = [
  {
    customerName: "Ananya Deshmukh",
    customerEmail: "ananya.d@example.com",
    rating: 5,
    comment:
      "The Lotus Biscoff brownie is unreal — crisp crinkly top and genuinely fudgy inside without feeling overly sweet. Ordered the Buddy Box of 6 for my sister's birthday and everyone asked where it was from!",
    orderReference: "BB-2026-1042",
    status: "approved",
    isVerified: true,
    createdAt: "2026-11-18T14:22:00.000Z",
  },
  {
    customerName: "Rohan Kulkarni",
    customerPhone: "+91 98221 55104",
    rating: 5,
    comment:
      "Hands down the best eggless Belgian brownies in town. You can actually taste the real butter and dark chocolate. Pair the Triple Chocolate Overload warm with their hot chocolate.",
    orderReference: "BB-2026-1089",
    status: "approved",
    isVerified: true,
    createdAt: "2026-11-22T18:10:00.000Z",
  },
  {
    customerName: "Meera Nair",
    customerEmail: "meera.nair@example.com",
    rating: 5,
    comment:
      "Warm ambiance, spotless service, and the sizzling skillet brownie sundae came out bubbling in 10 minutes. Love that everything is baked fresh in small batches.",
    status: "approved",
    isVerified: true,
    createdAt: "2026-11-26T16:45:00.000Z",
  },
  {
    customerName: "Siddharth Joshi",
    customerEmail: "sid.joshi@example.com",
    rating: 4,
    comment:
      "Super rich Hazelnut Nutella Praline and lovely gift packaging. Arrived warm and intact — definitely our weekend dessert ritual now.",
    orderReference: "BB-2026-1114",
    status: "approved",
    isVerified: true,
    createdAt: "2026-11-30T19:30:00.000Z",
  },
];

export const GALLERY_ITEMS: GalleryItemDTO[] = [
  {
    id: "gal-1",
    title: "Glossy Crinkle Fresh From The Oven",
    caption: "Small-batch 55% Belgian couverture squares cooling on wire racks.",
    imageUrl:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1000&q=85",
    category: "Signature Bakes",
    aspect: "tall",
  },
  {
    id: "gal-2",
    title: "Molten Ganache Drizzle",
    caption: "Hand-poured warm dark ganache over our Triple Chocolate slabs.",
    imageUrl:
      "https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=1000&q=85",
    category: "Craftsmanship",
    aspect: "square",
  },
  {
    id: "gal-3",
    title: "Keepsake Gift Boxes",
    caption: "Curated Buddy Boxes tied with satin ribbon for every celebration.",
    imageUrl:
      "https://images.unsplash.com/photo-1515037893149-de7f840978e2?auto=format&fit=crop&w=1000&q=85",
    category: "Gifting",
    aspect: "wide",
  },
  {
    id: "gal-4",
    title: "Caramel & Biscoff Swirls",
    caption: "House-cooked amber caramel folded into rich cocoa fudge.",
    imageUrl:
      "https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=1000&q=85",
    category: "Premium",
    aspect: "tall",
  },
  {
    id: "gal-5",
    title: "Warm Skillet Indulgence",
    caption: "Madagascar vanilla bean gelato melting over a crisp-edged brookie.",
    imageUrl:
      "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=1000&q=85",
    category: "Dine-In",
    aspect: "square",
  },
  {
    id: "gal-6",
    title: "Velvet Drinking Chocolate",
    caption: "Steamed real couverture paired with fresh afternoon bakes.",
    imageUrl:
      "https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=1000&q=85",
    category: "Beverages",
    aspect: "wide",
  },
];
