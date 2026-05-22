import React from "react";
import { Star, Heart, ShoppingCart, Eye, Truck, MapPin } from "lucide-react";
import { Product } from "../types";

interface ProductCardProps {
  key?: React.Key;
  product: Product;
  isWishlisted: boolean;
  onAddToCart: (product: Product, quantity?: number) => void;
  onToggleWishlist: (product: Product) => void;
  onQuickView: (product: Product) => void;
}

export default function ProductCard({
  product,
  isWishlisted,
  onAddToCart,
  onToggleWishlist,
  onQuickView,
}: ProductCardProps) {
  const { title, price, originalPrice, rating, reviewsCount, image, discount, isFreeShipping, tag, itemsLeft, totalItems } = product;

  // Render Star Ratings
  const renderStars = (ratingVal: number) => {
    const stars = [];
    const floorRating = Math.floor(ratingVal);
    for (let i = 1; i <= 5; i++) {
      if (i <= floorRating) {
        stars.push(<Star key={i} className="w-3 md:w-3.5 h-3 md:h-3.5 fill-amber-400 text-amber-400" />);
      } else if (i - 0.5 <= ratingVal) {
        stars.push(
          <div key={i} className="relative inline-block" id={`star-${product.id}-${i}`}>
            <Star className="w-3 md:w-3.5 h-3 md:h-3.5 text-slate-200 fill-slate-200" />
            <div className="absolute top-0 left-0 w-1/2 overflow-hidden">
              <Star className="w-3 md:w-3.5 h-3 md:h-3.5 fill-amber-400 text-amber-400" />
            </div>
          </div>
        );
      } else {
        stars.push(<Star key={i} className="w-3 md:w-3.5 h-3 md:h-3.5 text-slate-200 fill-slate-200" />);
      }
    }
    return stars;
  };

  return (
    <div
      id={`product-card-${product.id}`}
      className="group relative flex flex-col w-full h-full bg-white rounded-2xl border border-slate-100/90 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden"
    >
      {/* Header tags and Wishlist triggers */}
      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5 pointer-events-none">
        {/* Discount Badge */}
        {discount > 0 && (
          <div className="px-2.5 py-1 rounded-md text-[10px] md:text-xs font-black tracking-wider text-white bg-red-500 shadow-md flex items-center gap-0.5 select-none animate-pulse">
            {discount}% OFF
          </div>
        )}
        {/* Custom Promo Tag */}
        {tag && (
          <div className="px-2 py-0.5 rounded-md text-[9px] md:text-[10px] font-bold text-white bg-slate-900 shadow-sm uppercase select-none">
            {tag}
          </div>
        )}
      </div>

      {/* Circle Controls Layer */}
      <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-2">
        <button
          id={`wishlist-btn-${product.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product);
          }}
          className={`w-8 md:w-9 h-8 md:h-9 rounded-full flex items-center justify-center border transition-all duration-300 cursor-pointer shadow-md ${
            isWishlisted
              ? "bg-red-500 border-red-500 text-white hover:bg-red-600 scale-105"
              : "bg-white/80 backdrop-blur-md border-slate-100 text-slate-600 hover:text-red-500 hover:bg-white"
          }`}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-4 md:w-4.5 h-4 md:h-4.5 ${isWishlisted ? "fill-current" : ""}`} />
        </button>

        <button
          id={`quickview-btn-${product.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onQuickView(product);
          }}
          className="w-8 md:w-9 h-8 md:h-9 rounded-full flex items-center justify-center bg-white/80 backdrop-blur-md border border-slate-100 text-slate-600 hover:text-orange-500 hover:bg-white opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 shadow-md cursor-pointer"
          aria-label="Quick view product"
        >
          <Eye className="w-4 h-4" />
        </button>
      </div>

      {/* Image container with hover-zoom */}
      <div
        onClick={() => onQuickView(product)}
        className="relative w-full aspect-square bg-slate-50/50 flex items-center justify-center overflow-hidden cursor-pointer"
      >
        <img
          src={image}
          alt={title}
          className="w-full h-full object-cover object-center transform transition-transform duration-700 ease-out group-hover:scale-108"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-slate-900/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-3.5 md:p-4 bg-white">
        {/* Category & Free Shipping banner */}
        <div className="flex items-center justify-between mb-1 text-[10px] md:text-xs">
          <span className="text-slate-400 capitalize font-medium">{product.category.replace("-", " ")}</span>
          {isFreeShipping && (
            <span className="flex items-center gap-1 font-semibold text-emerald-600 tracking-wide select-none">
              <Truck className="w-3.5 h-3.5" /> FREE DELIVERY
            </span>
          )}
        </div>

        {/* Title */}
        <h3
          onClick={() => onQuickView(product)}
          className="font-medium text-slate-800 text-xs md:text-sm line-clamp-2 leading-snug group-hover:text-orange-500 transition-colors cursor-pointer mb-1.5 h-[34px] md:h-[40px]"
        >
          {title}
        </h3>

        {/* Ratings block */}
        <div className="flex items-center gap-1.5 mb-1.5 select-none">
          <div className="flex items-center gap-0.5">{renderStars(rating)}</div>
          <span className="text-[10px] md:text-xs font-semibold text-slate-400">
            ({reviewsCount})
          </span>
        </div>

        {/* Bangladesh Shipping Rate Indicator */}
        <div className="flex items-center gap-1 text-[9px] md:text-[10px] text-orange-600 font-bold bg-orange-50/50 border border-orange-100/50 rounded-lg p-1.5 mb-2.5">
          <MapPin className="w-3 h-3 text-orange-500 flex-shrink-0" />
          <span className="truncate">Dhaka: ৳60 | Outside Dhaka: ৳120</span>
        </div>

        {/* Inventory indicator (Flash Sale only) */}
        {itemsLeft !== undefined && totalItems !== undefined && (
          <div className="mb-3.5">
            <div className="flex justify-between items-center text-[10px] md:text-xs font-semibold text-slate-500 mb-1">
              <span className="text-red-500">{itemsLeft} spots left</span>
              <span className="text-slate-400">{Math.round((itemsLeft / totalItems) * 100)}% available</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-orange-500 rounded-full transition-all duration-500"
                style={{ width: `${(itemsLeft / totalItems) * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between pt-1">
          {/* Price display */}
          <div className="flex flex-col">
            <span className="text-xs md:text-sm text-slate-450 line-through">
              ৳{originalPrice.toLocaleString()}
            </span>
            <span className="text-sm md:text-lg font-extrabold text-slate-900 tracking-tight">
              ৳{price.toLocaleString()}
            </span>
          </div>

          {/* Inline shopping cart action */}
          <div className="relative animate-fade-in">
            <button
              id={`add-to-cart-${product.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(product);
              }}
              className="px-3 md:px-4 py-2 h-9 md:h-10 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-orange-500/10 hover:shadow-lg active:scale-95 transition-all duration-300 md:opacity-0 md:translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
