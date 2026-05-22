import React, { useState, useEffect } from "react";
import { X, ShoppingBag, Plus, Minus, Trash2, ShieldCheck, ArrowRight, CheckCircle2, MapPin } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CartItem } from "../types";
import { db, auth, handleFirestoreError, OperationType } from "../firebase";
import { collection, doc, setDoc } from "firebase/firestore";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  currentUser?: any;
  cloudProfile?: any;
  onAddLocalOrder?: (order: any) => void;
}

// Bangladesh Divisions & Districts Dataset
export const BANGLADESH_DIVISIONS = [
  "Dhaka",
  "Chittagong",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barisal",
  "Rangpur",
  "Mymensingh"
];

export const DIVISION_DISTRICTS: Record<string, string[]> = {
  Dhaka: ["Dhaka City", "Gazipur", "Narayanganj", "Tangail", "Faridpur", "Manikganj", "Munshiganj", "Narsingdi"],
  Chittagong: ["Chittagong City", "Cox's Bazar", "Cumilla", "Feni", "Noakhali", "Rangamati", "Chandpur", "Brahmanbaria"],
  Sylhet: ["Sylhet City", "Moulvibazar", "Habiganj", "Sunamganj"],
  Rajshahi: ["Rajshahi City", "Bogra", "Pabna", "Naogaon", "Natore", "Sirajganj"],
  Khulna: ["Khulna City", "Jessore", "Bagerhat", "Satkhira", "Kushtia", "Jhenaidah"],
  Barisal: ["Barisal City", "Bhola", "Patuakhali", "Pirojpur", "Jhalokati", "Barguna"],
  Rangpur: ["Rangpur City", "Dinajpur", "Kurigram", "Gaibandha", "Nilphamari", "Lalmonirhat"],
  Mymensingh: ["Mymensingh City", "Netrokona", "Sherpur", "Jamalpur"]
};

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  currentUser,
  cloudProfile,
  onAddLocalOrder,
}: CartDrawerProps) {
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<"summary" | "shipping" | "success">("summary");
  const [paymentMethod, setPaymentMethod] = useState<"bKash" | "Nagad" | "COD">("bKash");

  // Shipping details state (starting completely empty for fresh manual inputs as requested)
  const [shippingForm, setShippingForm] = useState({
    name: "",
    email: "",
    phone: "",
    division: "",
    district: "",
    address: "",
  });

  const [placedOrderId, setPlacedOrderId] = useState<string>("");

  // Sync with current user profile if logged in
  useEffect(() => {
    const activeUser = currentUser || auth.currentUser;
    if (activeUser) {
      setShippingForm((prev) => ({
        ...prev,
        name: cloudProfile?.name || activeUser.displayName || prev.name || "",
        email: cloudProfile?.email || activeUser.email || prev.email || "",
        phone: cloudProfile?.phone || activeUser.phoneNumber || prev.phone || "",
        division: cloudProfile?.division || prev.division || "",
        district: cloudProfile?.district || prev.district || "",
        address: cloudProfile?.address || prev.address || ""
      }));
    }
  }, [currentUser, cloudProfile, auth.currentUser, isOpen]);

  // Handle Division selector change
  const handleDivisionChange = (div: string) => {
    const districts = DIVISION_DISTRICTS[div] || [];
    setShippingForm((prev) => ({
      ...prev,
      division: div,
      district: districts[0] || "",
    }));
  };

  // Voucher/Promo calculations
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; rate: number } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState(false);

  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.rate > 0) {
      discountAmount = Math.round(subtotal * appliedCoupon.rate);
    }
  }

  // Calculate standard shipping cost (empty division gets BDT 0 base)
  const baseShipping = cartItems.length > 0 
    ? (shippingForm.division === "Dhaka" ? 60 : (shippingForm.division ? 120 : 0)) 
    : 0;
  const estimatedShipping = (appliedCoupon?.code === "FREE60" && shippingForm.division === "Dhaka") 
    ? 0 
    : (appliedCoupon?.code === "FREE60" ? Math.max(0, baseShipping - 60) : baseShipping);

  const estimatedTax = Math.round((subtotal - discountAmount) * 0.05); // 5% VAT of discounted subtotal
  const grandTotal = Math.max(0, subtotal - discountAmount + estimatedShipping + estimatedTax);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");
    setCouponSuccess(false);
    const code = couponInput.trim().toUpperCase();

    if (code === "SIYAM50") {
      setAppliedCoupon({ code, rate: 0.5 });
      setCouponSuccess(true);
    } else if (code === "EID2026") {
      setAppliedCoupon({ code, rate: 0.2 });
      setCouponSuccess(true);
    } else if (code === "FREE60") {
      setAppliedCoupon({ code, rate: 0 });
      setCouponSuccess(true);
    } else {
      setCouponError("Invalid coupon code. Try SIYAM50, EID2026, or FREE60");
    }
    setCouponInput("");
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponSuccess(false);
    setCouponError("");
  };

  // Handle DB connection and Order creation in Firestore
  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeUser = currentUser || auth.currentUser;
    const orderId = "AM-" + Math.floor(100000 + Math.random() * 900000);
    setPlacedOrderId(orderId);

    const orderPayload = {
      id: orderId,
      userId: activeUser ? activeUser.uid : "guest-anonymous",
      createdAt: new Date().toISOString(),
      items: cartItems.map(item => ({
        productId: item.product.id,
        title: item.product.title,
        price: item.product.price,
        quantity: item.quantity
      })),
      subtotal: subtotal,
      payableAmount: grandTotal,
      paymentMethod: paymentMethod,
      status: "Placed",
      division: shippingForm.division,
      district: shippingForm.district,
      shippingAddress: shippingForm.address
    };

    // If a real user is present, write to Firebase if possible
    if (activeUser && !activeUser.uid.startsWith("guest-")) {
      try {
        await setDoc(doc(db, "orders", orderId), orderPayload);
      } catch (error) {
        console.warn("Firestore collection sync warning, storing locally:", error);
      }
    }

    // Always log the order to local list via callback
    if (onAddLocalOrder) {
      onAddLocalOrder(orderPayload);
    }

    setCheckoutStep("success");
  };

  const handleFinishSuccess = () => {
    onClearCart();
    setCheckoutStep("summary");
    setIsCheckingOut(false);
    onClose();
  };

  return (
    <>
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

            {/* Main Cart Sliding Drawer */}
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
                  <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-500">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-800 text-base">Bangladesh Sourcing Bag</h2>
                    <p className="text-xs text-slate-400 font-medium font-mono">
                      {cartItems.reduce((acc, i) => acc + i.quantity, 0)} Items Selected
                    </p>
                  </div>
                </div>
                <button
                  id="close-cart-drawer"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body Content */}
              {cartItems.length === 0 ? (
                /* Empty Cart States */
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center select-none">
                  <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-350 mb-4 animate-bounce">
                    <ShoppingBag className="w-8 h-8" />
                  </div>
                  <h3 className="font-bold text-slate-750 text-base mb-1">Your sourcing bag is empty</h3>
                  <p className="text-xs text-slate-400 max-w-xs mb-6">
                    Browse our Premium Electro, Baishakhi Traditional saree/panjabi and groceries collections.
                  </p>
                  <button
                    id="cart-continue-shopping"
                    onClick={onClose}
                    className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs tracking-wider transition cursor-pointer"
                  >
                    CONTINUE BROWSING
                  </button>
                </div>
              ) : (
                /* Listed Products */
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {cartItems.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-start gap-4 p-3 rounded-xl border border-slate-50/10 hover:border-slate-100 bg-white/50 hover:bg-slate-50/50 transition-all duration-300"
                    >
                      {/* Image */}
                      <div className="w-16 h-16 rounded-lg bg-slate-50 overflow-hidden flex-shrink-0 border border-slate-100">
                        <img
                          src={item.product.image}
                          alt={item.product.title}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      {/* Info & Quantity controls */}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs md:text-sm font-semibold text-slate-700 truncate mb-1">
                          {item.product.title}
                        </h4>
                        <p className="text-xs text-slate-400 mb-2 font-medium capitalize">
                          {item.product.category.replace("-", " ")}
                        </p>

                        <div className="flex items-center justify-between">
                          {/* Qty Controls */}
                          <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                            <button
                              id={`qty-minus-${item.product.id}`}
                              onClick={() => onUpdateQty(item.product.id, -1)}
                              className="w-6 h-6 rounded-md hover:bg-white text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-mono text-xs font-bold text-slate-700 px-1.5 min-w-[16px] text-center select-none">
                              {item.quantity}
                            </span>
                            <button
                              id={`qty-plus-${item.product.id}`}
                              onClick={() => {
                                onUpdateQty(item.product.id, 1);
                              }}
                              className="w-6 h-6 rounded-md hover:bg-white text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Individual Item math */}
                          <div className="text-right">
                            <span className="font-mono text-xs text-slate-400 block line-through">
                              ৳{(item.product.originalPrice * item.quantity).toLocaleString()}
                            </span>
                            <span className="font-mono text-sm font-extrabold text-slate-800">
                              ৳{(item.product.price * item.quantity).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Remove Button */}
                      <button
                        id={`remove-cart-${item.product.id}`}
                        onClick={() => onRemoveItem(item.product.id)}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Sticky Footer Math summaries */}
              {cartItems.length > 0 && (
                <div className="p-5 border-t border-slate-100 bg-slate-50/85 backdrop-blur-md">
                  
                  {/* Glossy Apply Voucher Section */}
                  <div className="mb-4 bg-white border border-orange-100 rounded-2xl p-3 shadow-md">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2 font-mono">
                      APPLY DIGITAL VOUCHER CODE
                    </span>
                    {!appliedCoupon ? (
                      <form onSubmit={handleApplyCoupon} className="flex gap-2">
                        <input
                          id="coupon-code-input"
                          type="text"
                          placeholder="Try SIYAM50, EID2026, FREE60"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value);
                            setCouponError("");
                          }}
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-orange-500 transition-colors"
                        />
                        <button
                          type="submit"
                          className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs px-4 py-1.5 rounded-xl cursor-pointer transition-colors shrink-0"
                        >
                          Apply
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between bg-emerald-50 border border-emerald-100 p-2 rounded-xl">
                        <div className="flex items-center gap-1.5 text-emerald-700 text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                          <span className="font-bold font-mono">{appliedCoupon.code}</span>
                          <span className="text-[10px] font-semibold text-emerald-600">
                            {appliedCoupon.code === "SIYAM50" ? "50% FLAT applied!" : 
                             appliedCoupon.code === "EID2026" ? "20% EID discount applied!" : 
                             "Free Dhaka Shipping applied!"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="text-[11px] text-red-500 hover:text-red-700 hover:underline font-bold"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                    {couponError && (
                      <p className="text-[10px] font-bold text-red-500 mt-1 block">
                        ⚠️ {couponError}
                      </p>
                    )}
                    {couponSuccess && (
                      <p className="text-[10px] font-bold text-emerald-600 mt-1 block">
                        🎉 Splendid: Voucher successfully validated!
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5 mb-4">
                    <div className="flex justify-between items-center text-xs text-slate-500">
                      <span>Sourcing Subtotal</span>
                      <span className="font-mono font-semibold">৳{subtotal.toLocaleString()}</span>
                    </div>

                    {discountAmount > 0 && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-emerald-600 font-bold">Voucher Discount ({appliedCoupon?.code})</span>
                        <span className="font-mono font-bold text-emerald-600">৳-{discountAmount.toLocaleString()}</span>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-orange-500" />
                        <span>Delivery to {shippingForm.district} ({shippingForm.division})</span>
                      </span>
                      <span className="font-mono font-semibold">৳{estimatedShipping.toLocaleString()}</span>
                    </div>

                    <div className="flex justify-between items-center text-xs text-slate-500">
                      <span>Standard Government VAT (5%)</span>
                      <span className="font-mono font-semibold">৳{estimatedTax.toLocaleString()}</span>
                    </div>

                    <div className="border-t border-slate-200/60 my-1 pt-2.5 flex justify-between items-center text-slate-800">
                      <span className="font-bold text-sm">Grand Total (BDT)</span>
                      <span className="font-mono font-black text-lg text-orange-600">
                        ৳{grandTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <button
                    id="cart-checkout-btn"
                    onClick={() => {
                      setIsCheckingOut(true);
                      setCheckoutStep("summary");
                    }}
                    className="w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm tracking-wider shadow-lg shadow-orange-500/20 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer border-none"
                  >
                    <span>PROCEED TO SECURE CHECKOUT</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="mt-3 flex gap-2 justify-center select-none opacity-80 border-none bg-transparent">
                    <span className="text-[10px] bg-sky-50 text-sky-600 px-2 py-0.5 rounded font-black">bKash</span>
                    <span className="text-[10px] bg-red-50 text-red-600 px-2 py-0.5 rounded font-black">Nagad</span>
                    <span className="text-[10px] bg-purple-50 text-purple-600 px-2 py-0.5 rounded font-black">Rocket</span>
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-black">COD</span>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Checkout Stage Overlaid Modals */}
      <AnimatePresence>
        {isCheckingOut && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            {/* Modal backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900"
              onClick={() => setIsCheckingOut(false)}
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 z-10 p-6 md:p-8"
            >
              {checkoutStep !== "success" && (
                <button
                  id="checkout-close-modal"
                  onClick={() => setIsCheckingOut(false)}
                  className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {checkoutStep === "summary" && (
                <div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Order Sourcing Summary</h3>
                  <p className="text-xs text-slate-400 mb-4">Please verify items before proceeding to settlement.</p>

                  <div className="max-h-[160px] overflow-y-auto mb-5 space-y-2 border-y border-slate-100 py-3 pr-1">
                    {cartItems.map((item) => (
                      <div key={item.product.id} className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 font-medium truncate max-w-[200px]">{item.product.title}</span>
                        <div className="font-mono text-slate-800 font-bold pl-2">
                          {item.quantity} x ৳{item.product.price.toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Order Subtotal</span>
                      <span className="font-mono font-semibold">৳{subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Est. Shipping Class</span>
                      <span className="font-mono font-semibold">৳{estimatedShipping.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-800 font-bold border-t border-dashed border-slate-200 pt-2.5">
                      <span>Amortized Total</span>
                      <span className="font-mono text-orange-600 text-lg">৳{grandTotal.toLocaleString()}</span>
                    </div>
                  </div>

                  <button
                    id="checkout-continue-shipping"
                    onClick={() => setCheckoutStep("shipping")}
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs tracking-wider transition shadow-md border-none cursor-pointer"
                  >
                    CONTINUE TO SHIPPING DETAILS
                  </button>
                </div>
              )}

              {checkoutStep === "shipping" && (
                <form onSubmit={handleCheckoutSubmit}>
                  <h3 className="text-lg font-bold text-slate-800 mb-1">Bangladesh Delivery Details</h3>
                  <p className="text-xs text-slate-450 mb-3">Setup shipping coordinate and dynamic carrier costs.</p>

                  <div className="space-y-3 mb-5">
                    <div>
                      <label htmlFor="sh-name" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Full Name</label>
                      <input
                        id="sh-name"
                        type="text"
                        required
                        className="w-full px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                        value={shippingForm.name}
                        onChange={(e) => setShippingForm({ ...shippingForm, name: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="sh-email" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Email</label>
                        <input
                          id="sh-email"
                          type="email"
                          required
                          className="w-full px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                          value={shippingForm.email}
                          onChange={(e) => setShippingForm({ ...shippingForm, email: e.target.value })}
                        />
                      </div>
                      <div>
                        <label htmlFor="sh-phone" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Phone Number</label>
                        <input
                          id="sh-phone"
                          type="tel"
                          required
                          placeholder="e.g. 017XXXXXXXX"
                          className="w-full px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                          value={shippingForm.phone}
                          onChange={(e) => setShippingForm({ ...shippingForm, phone: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="sh-division" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Division</label>
                        <select
                          id="sh-division"
                          required
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-orange-500 appearance-none cursor-pointer"
                          value={shippingForm.division}
                          onChange={(e) => handleDivisionChange(e.target.value)}
                        >
                          <option value="">Select Division</option>
                          {BANGLADESH_DIVISIONS.map((div) => (
                            <option key={div} value={div}>{div}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="sh-district" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">District</label>
                        <select
                          id="sh-district"
                          required
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-orange-500 appearance-none cursor-pointer"
                          value={shippingForm.district}
                          onChange={(e) => setShippingForm({ ...shippingForm, district: e.target.value })}
                        >
                          <option value="">Select District</option>
                          {(DIVISION_DISTRICTS[shippingForm.division] || []).map((dst) => (
                            <option key={dst} value={dst}>{dst}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="sh-address" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Holding address & Upazila</label>
                      <input
                        id="sh-address"
                        type="text"
                        required
                        className="w-full px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                        value={shippingForm.address}
                        onChange={(e) => setShippingForm({ ...shippingForm, address: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Payment Methods */}
                  <div className="mb-5 select-none">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">Select Payment Method</span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "bKash", style: "border-pink-500 bg-pink-50/50 text-pink-600" },
                        { id: "Nagad", style: "border-orange-500 bg-orange-50/50 text-orange-600" },
                        { id: "COD", style: "border-slate-800 bg-slate-50 text-slate-800", label: "Cash on Delivery" }
                      ].map((pay) => (
                        <button
                          key={pay.id}
                          id={`pay-method-${pay.id}`}
                          type="button"
                          onClick={() => setPaymentMethod(pay.id as any)}
                          className={`p-2 rounded-xl border-2 font-black text-[11px] text-center transition cursor-pointer ${
                            paymentMethod === pay.id ? pay.style : "border-slate-100 hover:bg-slate-50 text-slate-500"
                          }`}
                        >
                          {pay.label || pay.id}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      id="checkout-shipping-back"
                      type="button"
                      onClick={() => setCheckoutStep("summary")}
                      className="flex-1 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 font-bold text-xs transition cursor-pointer"
                    >
                      BACK
                    </button>
                    <button
                      id="checkout-confirm-payment"
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md shadow-orange-500/10 transition border-none cursor-pointer animate-pulse"
                    >
                      CONFIRM ORDER (৳{grandTotal.toLocaleString()})
                    </button>
                  </div>
                </form>
              )}

              {checkoutStep === "success" && (
                <div className="text-center py-4 select-none">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-500 mx-auto mb-4 animate-scale-in">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-1">Order Placed Successfully!</h3>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto mb-5">
                    Hooray! Sourcing Order <span className="font-bold text-slate-700">{placedOrderId}</span> is being processed with {paymentMethod}.
                  </p>
                  
                  <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4 mb-5 text-left max-w-sm mx-auto">
                    <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">Delivery Details</div>
                    <div className="text-xs text-slate-850 font-bold">{shippingForm.name} ({shippingForm.phone})</div>
                    <div className="text-xs text-slate-500">{shippingForm.address}</div>
                    <div className="text-xs text-orange-600 font-extrabold">{shippingForm.district}, {shippingForm.division} Division</div>
                  </div>

                  {auth.currentUser ? (
                    <p className="text-[10px] text-emerald-600 font-semibold mb-5 bg-emerald-50 py-1.5 px-3 rounded-lg border border-emerald-100">
                      🛡️ Order successfully recorded to your Cloud Account Profile!
                    </p>
                  ) : (
                    <p className="text-[10px] text-amber-600 font-semibold mb-5 bg-amber-50 py-1.5 px-3 rounded-lg border border-amber-100">
                      ℹ️ Tip: Create/Log in to an account to track orders in your dashboard.
                    </p>
                  )}

                  <button
                    id="checkout-success-done"
                    onClick={handleFinishSuccess}
                    className="px-8 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs tracking-wider transition shadow-md shadow-orange-500/10 border-none cursor-pointer"
                  >
                    CONTINUE SHOPPING
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
