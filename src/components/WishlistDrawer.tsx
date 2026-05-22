import React from "react";
import { X, Heart, ShoppingCart, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../types";

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wishlistItems: Product[];
  onRemoveItem: (product: Product) => void;
  onMoveToCart: (product: Product) => void;
}

export default function WishlistDrawer({
  isOpen,
  onClose,
  wishlistItems,
  onRemoveItem,
  onMoveToCart,
}: WishlistDrawerProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950 z-[100]"
          />

          {/* Main Wishlist Sliding Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white border-l border-slate-100 z-[101] shadow-2xl flex flex-col h-full"
          >
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-500">
                  <Heart className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-800 text-base">My Sourcing Wishlist</h2>
                  <p className="text-xs text-slate-400 font-medium font-mono">
                    {wishlistItems.length} Saved Essentials
                  </p>
                </div>
              </div>
              <button
                id="close-wishlist-drawer"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            {wishlistItems.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center select-none">
                <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-350 mb-4">
                  <Heart className="w-8 h-8 text-rose-450" />
                </div>
                <h3 className="font-bold text-slate-700 text-base mb-1">Your wishlist is empty</h3>
                <p className="text-xs text-slate-400 max-w-xs mb-6">
                  Save your favorite electro gadgets, sarees, panjabis, and kitchen accessories here.
                </p>
                <button
                  id="wishlist-start-saving"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs tracking-wider transition cursor-pointer"
                >
                  START SAVING ITEMS
                </button>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {wishlistItems.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-start gap-4 p-3 rounded-xl border border-slate-50 hover:border-slate-100 bg-white hover:bg-slate-55 transition duration-300"
                  >
                    {/* Image */}
                    <div className="w-16 h-16 rounded-lg bg-slate-50 overflow-hidden flex-shrink-0 border border-slate-100">
                      <img
                        src={product.image}
                        alt={product.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Metadata & Actions */}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs md:text-sm font-semibold text-slate-700 truncate mb-1">
                        {product.title}
                      </h4>
                      <p className="text-xs text-slate-400 mb-2 font-medium capitalize">
                        {product.category.replace("-", " ")}
                      </p>

                      <div className="flex items-center justify-between">
                        <div className="flex items-baseline gap-1.5 font-mono">
                          <span className="text-sm font-extrabold text-slate-800">
                            ৳{product.price.toLocaleString()}
                          </span>
                          <span className="text-xs text-slate-400 line-through">
                            ৳{product.originalPrice.toLocaleString()}
                          </span>
                        </div>

                        {/* Move to Cart triggering button */}
                        <button
                          id={`wishlist-move-${product.id}`}
                          onClick={() => onMoveToCart(product)}
                          className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-bold text-[10px] flex items-center gap-1 transition cursor-pointer shadow-sm border-none"
                        >
                          <ShoppingCart className="w-3 h-3" />
                          <span>BAG IT</span>
                        </button>
                      </div>
                    </div>

                    {/* Detach Item Button */}
                    <button
                      id={`remove-wish-${product.id}`}
                      onClick={() => onRemoveItem(product)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                      aria-label="Remove wishlist item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
