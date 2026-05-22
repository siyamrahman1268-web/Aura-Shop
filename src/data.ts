import { Product, Category, PromoBanner } from "./types";

export const CATEGORIES: Category[] = [
  {
    id: "electronics",
    name: "Electronics & Devices",
    icon: "Smartphone",
    image: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&q=80&w=400&h=400"
  },
  {
    id: "traditional-wear",
    name: "Traditional Wear (Saree/Panjabi)",
    icon: "Shirt",
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400&h=400"
  },
  {
    id: "groceries",
    name: "AuraMart Groceries & Essentials",
    icon: "Wine",
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=400&h=400"
  },
  {
    id: "appliances",
    name: "Home Appliances & Living",
    icon: "Home",
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=400&h=400"
  },
  {
    id: "beauty",
    name: "Beauty & Personal Grooming",
    icon: "Sparkles",
    image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=400&h=400"
  }
];

export const PROMO_BANNERS: PromoBanner[] = [
  {
    id: "banner-1",
    imageUrl: "https://images.unsplash.com/photo-1540959733332-eab4deceeaf7?auto=format&fit=crop&q=80&w=1200&h=450",
    title: "Boishakhi Fest 1433 🎉",
    subtitle: "Up to 65% OFF Local Designers",
    tagline: "Celebrate with premium hand-woven sarees, premium cotton design Panjabis, and local treats.",
    accentColor: "from-red-600 via-orange-500 to-amber-500",
    buttonText: "Shop Boishakhi Deals",
    badge: "1st Baishakh Special"
  },
  {
    id: "banner-2",
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=1200&h=450",
    title: "Eid Bazaar Tech Bash",
    subtitle: "Exclusive Audios & Mobile Offers",
    tagline: "Unleash pristine highfidelity soundscapes. Zero-interest EMI on bKash/Nagad checkout.",
    accentColor: "from-purple-600 to-indigo-700",
    buttonText: "Claim Eid Voucher",
    badge: "Eid Mubarak Offer"
  },
  {
    id: "banner-3",
    imageUrl: "https://images.unsplash.com/photo-1601597111158-2fceff270190?auto=format&fit=crop&q=80&w=1200&h=450",
    title: "Winter & Summer Clearance",
    subtitle: "Air Conditioners & Deep Freezers",
    tagline: "Fastest delivery to Dhaka & Chittagong within 48 hours. Secure Cash on Delivery (COD).",
    accentColor: "from-cyan-600 to-teal-700",
    buttonText: "Check Appliances",
    badge: "Limited Sourcing"
  }
];

export const FLASH_SALE_PRODUCTS: Product[] = [
  {
    id: "fs-1",
    title: "Aura Premium Hybrid Active ANC Headphone (Dhaka Wireless)",
    price: 3200,
    originalPrice: 5500,
    rating: 4.8,
    reviewsCount: 142,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=400&h=400",
    category: "electronics",
    discount: 41,
    itemsLeft: 4,
    totalItems: 12,
    isFlashSale: true,
    isFreeShipping: true,
    tag: "Boishakhi Deal"
  },
  {
    id: "fs-2",
    title: "Hand-crafted Jamdani Silk Elegant Saree (Royal Crimson Red)",
    price: 7800,
    originalPrice: 12000,
    rating: 4.9,
    reviewsCount: 88,
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400&h=400",
    category: "traditional-wear",
    discount: 35,
    itemsLeft: 2,
    totalItems: 10,
    isFlashSale: true,
    isFreeShipping: true,
    tag: "100% Cotton"
  },
  {
    id: "fs-3",
    title: "Premium Handcrafted Men's Kabli Panjabi Set - Ivory White",
    price: 2450,
    originalPrice: 3800,
    rating: 4.7,
    reviewsCount: 54,
    image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=400&h=400",
    category: "traditional-wear",
    discount: 35,
    itemsLeft: 5,
    totalItems: 15,
    isFlashSale: true,
    isFreeShipping: false,
    tag: "Selling Fast"
  },
  {
    id: "fs-4",
    title: "Xiaomi Mi Smart TV Controller & 4K Streaming Android Stick",
    price: 4200,
    originalPrice: 5999,
    rating: 4.6,
    reviewsCount: 228,
    image: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&q=80&w=400&h=400",
    category: "electronics",
    discount: 30,
    itemsLeft: 9,
    totalItems: 20,
    isFlashSale: true,
    isFreeShipping: true,
    tag: "Free Shipping"
  },
  {
    id: "fs-5",
    title: "AuraMart Pure Mustard Oil (Ghani Shorishar Tel) - 5 Litres",
    price: 1150,
    originalPrice: 1450,
    rating: 4.9,
    reviewsCount: 312,
    image: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400&h=400",
    category: "groceries",
    discount: 20,
    itemsLeft: 12,
    totalItems: 25,
    isFlashSale: true,
    isFreeShipping: false,
    tag: "Pure Cooking"
  },
  {
    id: "fs-6",
    title: "Sleek Digital Rice Cooker with Steamer basket (1.8 Litres)",
    price: 3600,
    originalPrice: 5000,
    rating: 4.5,
    reviewsCount: 67,
    image: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&q=80&w=400&h=400",
    category: "appliances",
    discount: 28,
    itemsLeft: 3,
    totalItems: 12,
    isFlashSale: true,
    isFreeShipping: true,
    tag: "Warranty"
  }
];

export const JUST_FOR_YOU_PRODUCTS: Product[] = [
  {
    id: "jfy-1",
    title: "Aura Premium 1.5 Ton Split Inverter Air Conditioner (5 Year Warranty)",
    price: 48500,
    originalPrice: 62000,
    rating: 4.8,
    reviewsCount: 153,
    image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=400&h=400",
    category: "appliances",
    discount: 21,
    isFreeShipping: true,
    tag: "Authorized OEM"
  },
  {
    id: "jfy-2",
    title: "Premium Tangail Handloom Cotton Saree with Golden Zari work",
    price: 3400,
    originalPrice: 5500,
    rating: 4.7,
    reviewsCount: 104,
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400&h=400",
    category: "traditional-wear",
    discount: 38,
    isFreeShipping: true,
    tag: "Boishakhi Special"
  },
  {
    id: "jfy-3",
    title: "AuraMart Premium Chinigura Rice (Chinigura Chal) - 5kg Sack",
    price: 720,
    originalPrice: 850,
    rating: 4.9,
    reviewsCount: 520,
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=400&h=400",
    category: "groceries",
    discount: 15,
    isFreeShipping: false,
    tag: "Polao Sourcing"
  },
  {
    id: "jfy-4",
    title: "Philips Sonicare Rechargeable Power Electric Toothbrush",
    price: 2650,
    originalPrice: 3800,
    rating: 4.6,
    reviewsCount: 89,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=400&h=400",
    category: "beauty",
    discount: 30,
    isFreeShipping: true,
    tag: "Fast Shipping"
  },
  {
    id: "jfy-5",
    title: "Aura Professional Cold-Pressed Moroccan Argan Hair Oil Set",
    price: 1450,
    originalPrice: 2200,
    rating: 4.7,
    reviewsCount: 76,
    image: "https://images.unsplash.com/photo-1608248597481-496100c8c836?auto=format&fit=crop&q=80&w=400&h=400",
    category: "beauty",
    discount: 34,
    isFreeShipping: true
  },
  {
    id: "jfy-6",
    title: "Anker Soundcore Life Q20 Active Noise Cancelling Headphone",
    price: 5200,
    originalPrice: 7500,
    rating: 4.8,
    reviewsCount: 341,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=400&h=400",
    category: "electronics",
    discount: 30,
    isFreeShipping: true,
    tag: "Authentic"
  },
  {
    id: "jfy-7",
    title: "Chittagong Teak Wood Minimalist Coffee Table (Solid Sejob Wood)",
    price: 15500,
    originalPrice: 22000,
    rating: 4.9,
    reviewsCount: 23,
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=400&h=400",
    category: "appliances",
    discount: 29,
    isFreeShipping: false,
    tag: "Solid Wood"
  },
  {
    id: "jfy-8",
    title: "Sells Premium Semi-Stitched Georgette Eid Salwar Kameez Suit",
    price: 4200,
    originalPrice: 6500,
    rating: 4.5,
    reviewsCount: 92,
    image: "https://images.unsplash.com/photo-1583391265517-35bbadd01209?auto=format&fit=crop&q=80&w=400&h=400",
    category: "traditional-wear",
    discount: 35,
    isFreeShipping: true,
    tag: "Festive wear"
  },
  {
    id: "jfy-9",
    title: "Organic Premium Darjeeling Loose Tea Leaves (Grand Selection) - 500g",
    price: 650,
    originalPrice: 900,
    rating: 4.8,
    reviewsCount: 145,
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=400&h=400",
    category: "groceries",
    discount: 27,
    isFreeShipping: false
  },
  {
    id: "jfy-10",
    title: "L'Oreal Paris Revitalift Hyaluronic Acid Plumping Serum",
    price: 1950,
    originalPrice: 2800,
    rating: 4.8,
    reviewsCount: 221,
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=400&h=400",
    category: "beauty",
    discount: 30,
    isFreeShipping: true,
    tag: "VIP Grooming"
  }
];
