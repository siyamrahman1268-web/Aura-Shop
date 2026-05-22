export interface Product {
  id: string;
  title: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviewsCount: number;
  image: string;
  category: string;
  discount: number; // percentage, e.g. 35
  itemsLeft?: number;
  totalItems?: number;
  isFlashSale?: boolean;
  isFreeShipping?: boolean;
  tag?: string; // "Featured", "Best Seller", "Hot", etc.
}

export interface Category {
  id: string;
  name: string;
  icon: string; // lucide icon name
  image: string; // category photo
}

export interface PromoBanner {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  tagline: string;
  accentColor: string;
  buttonText: string;
  badge?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
