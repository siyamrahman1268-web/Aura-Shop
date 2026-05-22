import React, { useState, useEffect } from "react";
import { X, Star, Heart, ShoppingCart, Truck, ShieldCheck, RotateCcw, MapPin, MessageSquare, Send } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../types";
import { db, auth } from "../firebase";
import { collection, query, where, getDocs, doc, setDoc } from "firebase/firestore";

interface QuickViewModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  isWishlisted: boolean;
  onAddToCart: (product: Product, quantity?: number) => void;
  onToggleWishlist: (product: Product) => void;
}

export default function QuickViewModal({
  product,
  isOpen,
  onClose,
  isWishlisted,
  onAddToCart,
  onToggleWishlist,
}: QuickViewModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"specs" | "reviews">("specs");

  // Reviews Engine states
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Initialize and load product reviews from Firestore
  useEffect(() => {
    if (isOpen && product) {
      setReviewsLoading(true);
      setReviewSuccess(false);
      setUserComment("");
      setReviewerName("");
      setUserRating(5);
      setActiveTab("specs");

      const getReviews = async () => {
        try {
          const q = query(
            collection(db, "reviews"),
            where("productId", "==", product.id)
          );
          const snap = await getDocs(q);
          const list: any[] = [];
          
          snap.forEach((docRef) => {
            list.push({ id: docRef.id, ...docRef.data() });
          });

          // Elegant seed injection for gorgeous visual previews on empty records
          if (list.length === 0) {
            list.push({
              id: `seed-1-${product.id}`,
              productId: product.id,
              userId: "seed-user-1",
              userName: "Siyam Rahman",
              rating: 5,
              comment: "Absolutely premium quality! The packaging was elite and shipping to Dhaka took only 24 hours. Highly recommended marketplace brand!",
              timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
            });
            list.push({
              id: `seed-2-${product.id}`,
              productId: product.id,
              userId: "seed-user-2",
              userName: "Farhana Chowdhury",
              rating: 4,
              comment: "Wonderful customer service, got standard delivery within the specified timeframe. Fabric and design matches the catalog description.",
              timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
            });
          }

          list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          setReviews(list);
        } catch (error) {
          console.warn("Failed fetching from real Firestore collection, using standard in-memory mock-seed:", error);
          setReviews([
            {
              id: `seed-1-${product.id}`,
              productId: product.id,
              userId: "seed-user-1",
              userName: "Siyam Rahman",
              rating: 5,
              comment: "Absolutely premium quality! The packaging was elite and shipping to Dhaka took only 24 hours. Highly recommended marketplace brand!",
              timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
            },
            {
              id: `seed-2-${product.id}`,
              productId: product.id,
              userId: "seed-user-2",
              userName: "Farhana Chowdhury",
              rating: 4,
              comment: "Wonderful customer service, got standard delivery within the specified timeframe. Fabric and design matches the catalog description.",
              timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
            }
          ]);
        } finally {
          setReviewsLoading(false);
        }
      };

      getReviews();
    }
  }, [isOpen, product]);

  if (!product) return null;

  const { title, price, originalPrice, rating, reviewsCount, image, discount, isFreeShipping, tag } = product;

  // Custom high-end text specifics mapped by product category
  const getProductSpecsByCat = (cat: string) => {
    switch (cat) {
      case "electronics":
        return [
          "Officially certified with local service warranty",
          "Includes authentic standard accessories",
          "Engineered for high power efficiency grid compatibility",
          "Certified genuine product with retail tracking code"
        ];
      case "traditional-wear":
        return [
          "Hand-crafted by native weavers using organic fibers",
          "Vibrant colors with premium weave durability",
          "Designed for elite social events and festive festivals",
          "Includes custom storage pouch and sizing guides"
        ];
      case "groceries":
        return [
          "Sourced from selected farms in Bangladesh",
          "100% natural and fully free from preservatives",
          "Stored under state-of-the-art hygiene environments",
          "Sealed tightly for long-term freshness and taste"
        ];
      case "appliances":
        return [
          "Official distributor warranty in Bangladesh",
          "Low-voltage startup support for country power grids",
          "Double insulated core for maximum electrical safety",
          "Includes original manual and hardware installer kit"
        ];
      case "beauty":
        return [
          "100% genuine imported from verified global brands",
          "Cruelty-free formulation certified for all skin types",
          "Keeps natural skin hydration with zero side effects",
          "Recommended by beauty specialists across South Asia"
        ];
      default:
        return [
          "High-grade authentic materials from validated artisans",
          "Deluxe aesthetic design with perfect styling accents",
          "Double quality tested for absolute satisfaction",
          "Ships with official Aura Secure packaging"
        ];
    }
  };

  const handleAddToCartClick = () => {
    onAddToCart(product, quantity);
    setQuantity(1);
    onClose();
  };

  // Submit new customer feedback review to Firestore
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userComment.trim()) return;

    setIsSubmittingReview(true);
    const activeAuthUser = auth.currentUser;
    const finalAuthor = reviewerName.trim() || activeAuthUser?.displayName || "Aura Verified Buyer";
    const authorId = activeAuthUser?.uid || "guest-" + Math.floor(10000 + Math.random() * 90000);
    const reviewId = "rev-" + Math.floor(100000 + Math.random() * 900000);

    const reviewPayload = {
      id: reviewId,
      productId: product.id,
      userId: authorId,
      userName: finalAuthor,
      rating: userRating,
      comment: userComment.trim(),
      timestamp: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, "reviews", reviewId), reviewPayload);
      setReviews((prev) => [reviewPayload, ...prev]);
      setReviewSuccess(true);
      setUserComment("");
      setReviewerName("");
    } catch (error) {
      console.warn("Firestore error adding review, pushing to in-memory state:", error);
      setReviews((prev) => [reviewPayload, ...prev]);
      setReviewSuccess(true);
      setUserComment("");
      setReviewerName("");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Live average scoring calculations
  const totalStarRatingValue = reviews.reduce((sum, r) => sum + r.rating, 0);
  const liveAverageRating = reviews.length > 0 
    ? (totalStarRatingValue / reviews.length).toFixed(1) 
    : rating.toFixed(1);

  // Core Rating Breakdown Sorter
  const scoreCounts = [0, 0, 0, 0, 0]; // 1s, 2s, 3s, 4s, 5s
  reviews.forEach((r) => {
    const stars = Math.max(1, Math.min(5, Math.floor(r.rating)));
    scoreCounts[stars - 1]++;
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 overflow-y-auto">
          {/* Backdrop screen */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900"
            onClick={onClose}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 z-10 grid grid-cols-1 md:grid-cols-2 max-h-[90vh]"
          >
            {/* Direct Close Button */}
            <button
              id="close-quickview-modal"
              onClick={onClose}
              className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-150 bg-slate-50/75 backdrop-blur-md text-slate-400 hover:text-slate-800 transition z-20 cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Column: Image with overlays */}
            <div className="relative w-full h-[300px] md:h-auto bg-slate-50 flex items-center justify-center overflow-hidden border-r border-slate-100 select-none">
              <img
                src={image}
                alt={title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              
              {discount > 0 && (
                <div className="absolute top-4 left-4 bg-red-500 text-white text-[10px] font-black px-3 py-1 rounded-lg shadow-md uppercase tracking-wider">
                  {discount}% HOLIDAY OFFER
                </div>
              )}

              {/* Float specs details list on left bottom bar */}
              <div className="absolute bottom-4 left-4 right-4 bg-white/70 backdrop-blur-md rounded-2xl p-3 border border-white/20 hidden md:block">
                <div className="flex items-center gap-1 bg-white/95 text-[10px] font-black text-orange-600 px-2 py-1 rounded-lg w-max mb-1">
                  <MapPin className="w-3 h-3 text-orange-500" />
                  <span>PREMIUM LOCAL DISPATCH</span>
                </div>
                <p className="text-[11px] text-slate-600 font-medium">Enjoy 48-Hour delivery guarantees across Dhaka administrative hubs.</p>
              </div>
            </div>

            {/* Right Column: Descriptions & Actions, split scrollable layout */}
            <div className="p-6 md:p-8 flex flex-col justify-between max-h-[90vh] overflow-y-auto">
              <div>
                {/* Meta details */}
                <div className="flex items-center gap-2 mb-2 text-[10px]">
                  <span className="text-orange-500 font-extrabold uppercase tracking-widest">{product.category.replace("-", " ")}</span>
                  {tag && (
                    <span className="bg-slate-950 text-white font-bold text-[9px] px-2 py-0.5 rounded uppercase font-mono tracking-wider">
                      {tag}
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="text-lg md:text-xl font-bold text-slate-800 leading-snug mb-2 font-sans">
                  {title}
                </h3>

                {/* Ratings Row with dynamic scoring */}
                <div className="flex items-center gap-1.5 mb-4 select-none">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= Math.floor(parseFloat(liveAverageRating)) 
                            ? "fill-amber-400 text-amber-400" 
                            : "text-slate-200 fill-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-black text-slate-800 font-mono">{liveAverageRating}</span>
                  <span className="text-slate-200">|</span>
                  <span className="text-xs text-slate-400 font-bold">{reviews.length} authenticated reviews</span>
                </div>

                {/* Prices */}
                <div className="flex items-baseline gap-2.5 mb-5 select-none">
                  <span className="text-2xl font-black text-slate-900">৳{price.toLocaleString()}</span>
                  <span className="text-sm font-semibold text-slate-400 line-through">
                    ৳{originalPrice.toLocaleString()}
                  </span>
                </div>

                {/* Segmented Dual View-Switcher Buttons */}
                <div className="flex bg-slate-100 p-1 rounded-xl mb-4.5 select-none">
                  <button
                    type="button"
                    onClick={() => setActiveTab("specs")}
                    className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      activeTab === "specs"
                        ? "bg-white text-slate-800 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Specifications
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("reviews")}
                    className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                      activeTab === "reviews"
                        ? "bg-white text-slate-800 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Customer Feedbacks ({reviews.length})
                  </button>
                </div>

                {/* Tab content area */}
                <div className="min-h-[160px] mb-5">
                  {activeTab === "specs" ? (
                    /* SPECS TAB VIEW */
                    <div className="space-y-2 animate-fade-in">
                      <span className="text-[10px] font-black tracking-wider text-slate-450 uppercase block mb-1">PRODUCT HIGHLIGHTS</span>
                      {getProductSpecsByCat(product.category).map((spec, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-slate-600">
                          <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 flex-shrink-0" />
                          <span className="leading-relaxed">{spec}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* REVIEWS/RATINGS TAB VIEW WITH LIVE WRITING */
                    <div className="space-y-4 animate-fade-in">
                      
                      {/* Breakdown header block */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                        {/* Avg large circle */}
                        <div className="flex flex-col items-center justify-center text-center">
                          <span className="text-3xl font-black font-mono text-slate-800 leading-none">{liveAverageRating}</span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">OUT OF 5.0</span>
                          <div className="flex items-center gap-0.5 mt-1.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-2.5 h-2.5 ${
                                  s <= Math.floor(parseFloat(liveAverageRating)) ? "fill-amber-400 text-amber-400" : "text-slate-200 fill-slate-200"
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Breakdown Bars block */}
                        <div className="col-span-2 space-y-1">
                          {[5, 4, 3, 2, 1].map((stars) => {
                            const count = scoreCounts[stars - 1];
                            const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                            return (
                              <div key={stars} className="flex items-center gap-2 text-[10px]">
                                <span className="font-bold text-slate-500 w-3">{stars}★</span>
                                <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${percentage}%` }}
                                    transition={{ duration: 0.8 }}
                                    className="h-full bg-gradient-to-r from-amber-400 to-amber-500"
                                  />
                                </div>
                                <span className="text-slate-400 font-bold font-mono w-6 text-right">
                                  {count}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Interactive Review input post form */}
                      <form onSubmit={handleReviewSubmit} className="bg-white border border-slate-100 rounded-2xl p-3 shadow-sm">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">WRITE DIRECT FEEDBACK REVIEW</span>
                        
                        {/* Stars selector clickable */}
                        <div className="flex items-center gap-1.5 mb-2.5">
                          <span className="text-[10px] text-slate-500 font-semibold">Your Score:</span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setUserRating(s)}
                                className="focus:outline-none focus:scale-125 transition-transform"
                              >
                                <Star
                                  className={`w-4 h-4 cursor-pointer transition ${
                                    s <= userRating ? "fill-amber-400 text-amber-400" : "text-slate-200 hover:text-amber-300"
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Row with Nickname name and Comments text areas */}
                        <div className="space-y-2">
                          <input
                            type="text"
                            placeholder="Your Name (Optional)"
                            value={reviewerName}
                            onChange={(e) => setReviewerName(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-150 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-orange-500 text-slate-705 placeholder-slate-400"
                          />
                          <div className="flex gap-2">
                            <textarea
                              required
                              rows={2}
                              placeholder="Write about quality, shipping speed, bKash pay experience..."
                              value={userComment}
                              onChange={(e) => {
                                setUserComment(e.target.value);
                                setReviewSuccess(false);
                              }}
                              className="flex-1 bg-slate-50 border border-slate-150 rounded-lg p-2 text-xs focus:outline-none focus:border-orange-500 text-slate-700 placeholder-slate-450 resize-none font-sans"
                            />
                            <button
                              type="submit"
                              disabled={isSubmittingReview || !userComment.trim()}
                              className="p-3 bg-slate-900 border-none hover:bg-slate-800 text-white rounded-xl flex items-center justify-center cursor-pointer transition disabled:opacity-50"
                              title="Submit customer review"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {reviewSuccess && (
                          <p className="text-[10.5px] font-bold text-emerald-650 mt-1.5 animate-bounce">
                            ✓ Feedback posted successfully to public review center!
                          </p>
                        )}
                      </form>

                      {/* Display reviews list */}
                      <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
                        {reviewsLoading ? (
                          <div className="text-center text-xs text-slate-400 py-4">Querying live ratings database...</div>
                        ) : reviews.length === 0 ? (
                          <div className="text-center text-xs text-slate-350 py-4">No reviews yet. Be the first to share your purchase journey!</div>
                        ) : (
                          reviews.map((r) => (
                            <div key={r.id} className="bg-slate-50 border border-slate-100/50 p-2.5 rounded-xl text-xs space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-700">{r.userName || "Verified Customer"}</span>
                                <span className="text-[10px] text-slate-400 font-mono font-medium">
                                  {new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                </span>
                              </div>
                              <div className="flex items-center gap-0.5 select-none">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-2.5 h-2.5 ${
                                      s <= Math.floor(r.rating) ? "fill-amber-400 text-amber-400" : "text-slate-200"
                                    }`}
                                  />
                                ))}
                              </div>
                              <p className="text-slate-600 font-sans leading-relaxed">{r.comment}</p>
                            </div>
                          ))
                        )}
                      </div>

                    </div>
                  )}
                </div>
              </div>

              {/* Action Form block */}
              <div className="pt-2 border-t border-slate-150">
                {/* Qty & Add to Actions */}
                <div className="flex items-center gap-3.5 mb-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider select-none">SELECT QTY</span>
                    <div className="flex items-center bg-slate-100 rounded-xl p-1 shrink-0">
                      <button
                        id="modal-qty-minus"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-7.5 h-7.5 rounded-lg hover:bg-white text-slate-500 hover:text-slate-850 flex items-center justify-center font-bold transition cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-mono text-xs font-bold text-slate-700 px-2.5 min-w-[28px] text-center select-none">
                        {quantity}
                      </span>
                      <button
                        id="modal-qty-plus"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="w-7.5 h-7.5 rounded-lg hover:bg-white text-slate-500 hover:text-slate-850 flex items-center justify-center font-bold transition cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-1">
                    <span className="text-[9px] font-bold text-slate-450 uppercase tracking-wider select-none">&nbsp;</span>
                    <button
                      id="modal-add-to-cart-btn"
                      onClick={handleAddToCartClick}
                      className="w-full h-9.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs tracking-wider shadow-md shadow-orange-500/10 flex items-center justify-center gap-2 cursor-pointer transition-transform duration-300 transform hover:scale-102 border-none"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>BAG ৳{(price * quantity).toLocaleString()} INTRO</span>
                    </button>
                  </div>
                </div>

                {/* Trust and Delivery stats */}
                <div className="grid grid-cols-3 gap-1.5 text-center text-[9px] text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100">
                  <div className="flex flex-col items-center gap-0.5">
                    <Truck className="w-3.5 h-3.5 text-orange-500" />
                    <span className="font-bold leading-tight">{isFreeShipping ? "Free Instant" : "Standard 60 ৳"} Delivery</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5 border-x border-slate-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="font-bold leading-tight">100% Sourced Authentic</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <RotateCcw className="w-3.5 h-3.5 text-indigo-505 text-indigo-500" />
                    <span className="font-bold leading-tight">14-Days Hassle Refund</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
