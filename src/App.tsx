import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Globe,
  HelpCircle,
  MapPin,
  Store,
  Menu,
  ChevronDown,
  Gift,
  ChevronsRight,
  Sparkles,
  ArrowRight,
  TrendingUp,
  X,
  CheckCircle2,
  PhoneCall,
  Clock,
  ShieldAlert,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Smartphone,
  Shirt,
  Home,
  Sparkles as SparklesIcon,
  Wine,
  Truck,
  CheckSquare,
  ShieldCheck,
  Smartphone as PhoneIcon,
  Check,
  Edit,
  ClipboardList,
  Users
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { Product, CartItem } from "./types";
import { CATEGORIES, PROMO_BANNERS, FLASH_SALE_PRODUCTS, JUST_FOR_YOU_PRODUCTS } from "./data";
import BannerCarousel from "./components/BannerCarousel";
import FlashSaleTimer from "./components/FlashSaleTimer";
import ProductCard from "./components/ProductCard";
import CartDrawer, { BANGLADESH_DIVISIONS, DIVISION_DISTRICTS } from "./components/CartDrawer";
import WishlistDrawer from "./components/WishlistDrawer";
import QuickViewModal from "./components/QuickViewModal";
import AdminDashboard from "./components/AdminDashboard";

// Import Cloud Firebase Auth & Database exports
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged, signInAnonymously, signOut, GoogleAuthProvider, signInWithPopup, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc, setDoc, collection, query, where, onSnapshot, orderBy, getDocs } from "firebase/firestore";

/*
// =========================================================================
// GLOBAL STATE & FIREBASE INFRASTRUCTURE CONFIGURATION (Step 1 Requirement)
// =========================================================================
const firebaseConfig = {
  apiKey: "AIzaSyDr9X-YOUR-API-KEY-HERE",
  authDomain: "aura-bangladesh.firebaseapp.com",
  projectId: "aura-bangladesh",
  storageBucket: "aura-bangladesh.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456789",
  measurementId: "G-12345678"
};
// =========================================================================
*/

// Map string category icon name to Lucide components
const iconMap: Record<string, React.ComponentType<any>> = {
  Smartphone: Smartphone,
  Shirt: Shirt,
  Home: Home,
  Sparkles: SparklesIcon,
  TrendingUp: TrendingUp,
  Wine: Wine
};

// Premium Bangladesh Avatars List
const SELECTABLE_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150&h=150", // Female tech exec
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150&h=150", // Male executive
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150&h=150", // Elite shopper
  "https://images.unsplash.com/photo-1620122303020-43ec4b6cf7f8?auto=format&fit=crop&q=80&w=150&h=150"  // High contrast abstract
];

export default function App() {
  // Global States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  
  // Search state
  const [inputSearchQuery, setInputSearchQuery] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSearchCategory, setSelectedSearchCategory] = useState("all");

  // Grid Controls
  const [activeFilterCategory, setActiveFilterCategory] = useState("all");
  const [sortBy, setSortBy] = useState("curated"); // curated, price-low, price-high, discount, rating

  // UI States
  const [activeQuickViewProduct, setActiveQuickViewProduct] = useState<Product | null>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState<"EN" | "BN">("EN");

  // Auth & Cloud States
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [cloudProfile, setCloudProfile] = useState<any | null>(null);
  const [ordersHistory, setOrdersHistory] = useState<any[]>([]);

  // Auth Widget Modal
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authStage, setAuthStage] = useState<"display" | "loading">("display");

  // Dashboard Modal
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    division: "",
    district: "",
    address: "",
    avatar: SELECTABLE_AVATARS[0]
  });

  // Auxiliary modals
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [trackingInputId, setTrackingInputId] = useState("");
  const [activeTrackingResult, setActiveTrackingResult] = useState<any | null>(null);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);

  // God Mode States
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [flashSaleProducts, setFlashSaleProducts] = useState<Product[]>([]);
  const [justForYouProducts, setJustForYouProducts] = useState<Product[]>([]);
  const [dbProductsRefreshTrigger, setDbProductsRefreshTrigger] = useState(0);

  // Dynamic products cloud synchronization hook
  useEffect(() => {
    const fetchCatalogFromCloud = async () => {
      try {
        const snap = await getDocs(collection(db, "products"));
        const list: Product[] = [];
        snap.forEach((docRef) => {
          list.push({ id: docRef.id, ...docRef.data() } as Product);
        });

        if (list.length > 0) {
          const flash = list.filter((p) => p.isFlashSale);
          const ordinary = list.filter((p) => !p.isFlashSale);
          setFlashSaleProducts(flash);
          setJustForYouProducts(ordinary);
        } else {
          setFlashSaleProducts([]);
          setJustForYouProducts([]);
        }
      } catch (error) {
        console.warn("Failed querying cloud database products catalog:", error);
        setFlashSaleProducts([]);
        setJustForYouProducts([]);
      }
    };
    fetchCatalogFromCloud();
  }, [dbProductsRefreshTrigger]);

  // Flash Sale Slider Ref
  const flashSaleSliderRef = useRef<HTMLDivElement>(null);

  // 0. LOAD EVENTUAL PREEXISTING LOCAL SESSION ON MOUNT
  useEffect(() => {
    const storedSession = localStorage.getItem("aura_guest_session");
    if (storedSession) {
      try {
        const parsed = JSON.parse(storedSession);
        if (parsed.user && parsed.profile) {
          setCurrentUser(parsed.user);
          setCloudProfile(parsed.profile);
          setProfileForm({
            name: parsed.profile.name || "",
            phone: parsed.profile.phone || "",
            division: parsed.profile.division || "Dhaka",
            district: parsed.profile.district || "Dhaka City",
            address: parsed.profile.address || "",
            avatar: parsed.profile.avatar || SELECTABLE_AVATARS[0]
          });
          
          // Load local orders for this guest
          const storedOrders = localStorage.getItem(`aura_local_orders_${parsed.user.uid}`);
          if (storedOrders) {
            setOrdersHistory(JSON.parse(storedOrders));
          }
        }
      } catch (e) {
        console.error("Failed to parse saved guest session", e);
      }
    }
  }, []);

  // 1. LISTEN TO FIREBASE AUTH STATE
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        
        // Super Admin verification gate
        if (user.email === "siyamrahman1268@gmail.com") {
          setIsSuperAdmin(true);
        } else {
          setIsSuperAdmin(false);
        }

        // Clear guest session from memory and localStorage to switch to real firebase User
        localStorage.removeItem("aura_guest_session");
        
        // Fetch or create user document in Firestore `/users/{uid}`
        const userRef = doc(db, "users", user.uid);
        try {
          const docSnap = await getDoc(userRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setCloudProfile(data);
            setProfileForm({
              name: data.name || "",
              phone: data.phone || "",
              division: data.division || "",
              district: data.district || "",
              address: data.address || "",
              avatar: data.avatar || SELECTABLE_AVATARS[0]
            });
          } else {
            // Profile does not exist yet. Initialize default profile linked to Auth
            const initialProfile = {
              uid: user.uid,
              name: user.displayName || "Aura Shopper",
              email: user.email || "shopper@aura.com.bd",
              phone: user.phoneNumber || "",
              division: "",
              district: "",
              address: "",
              avatar: SELECTABLE_AVATARS[0],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            await setDoc(userRef, initialProfile);
            setCloudProfile(initialProfile);
            setProfileForm({
              name: initialProfile.name,
              phone: initialProfile.phone,
              division: initialProfile.division,
              district: initialProfile.district,
              address: initialProfile.address,
              avatar: initialProfile.avatar
            });
          }
        } catch (error) {
          console.error("Firestore retrieval failed: ", error);
        }

        // 2. LISTEN TO ORDER HISTORY REAL-TIME
        const ordersRef = collection(db, "orders");
        const q = query(ordersRef, where("userId", "==", user.uid));
        
        const unsubscribeOrders = onSnapshot(q, (snapshot) => {
          const ordersList: any[] = [];
          snapshot.forEach((doc) => {
            ordersList.push(doc.data());
          });
          // Sort by date manually to preserve recent items on top
          ordersList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setOrdersHistory(ordersList);
        }, (err) => {
          console.error("Orders listening failed: ", err);
        });

        return () => unsubscribeOrders();
      } else {
        // Only clear if we don't have an active guest session!
        const storedSession = localStorage.getItem("aura_guest_session");
        if (!storedSession) {
          setCurrentUser(null);
          setCloudProfile(null);
          setOrdersHistory([]);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Handle addition to Cart
  const handleAddToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
          );
      }
      return [...prev, { product, quantity }];
    });
    showNotification(`Added ${product.title.slice(0, 20)}... to Cart!`, "success");
  };

  // Notification Toast Helper State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "info">("success");
  const toastTimeoutRef = useRef<number | null>(null);

  const showNotification = (msg: string, type: "success" | "info" = "success") => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    setToastType(type);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Change quantities in Sourcing Bag
  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
    });
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showNotification("Removed item from cart.", "info");
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // Handle toggling Wishlist items
  const handleToggleWishlist = (product: Product) => {
    setWishlist((prev) => {
      const isExist = prev.some((item) => item.id === product.id);
      if (isExist) {
        showNotification("Item removed from your wishlist.", "info");
        return prev.filter((item) => item.id !== product.id);
      } else {
        showNotification("Item saved to your wishlist!", "success");
        return [...prev, product];
      }
    });
  };

  const handleWishlistMoveToCart = (product: Product) => {
    handleAddToCart(product, 1);
    setWishlist((prev) => prev.filter((item) => item.id !== product.id));
  };

  const handleQuickViewOpen = (product: Product) => {
    setActiveQuickViewProduct(product);
    setIsQuickViewOpen(true);
  };

  const scrollFlashSale = (direction: "left" | "right") => {
    if (flashSaleSliderRef.current) {
      const scrollAmount = 320;
      flashSaleSliderRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth"
      });
    }
  };

  // Search filter lists
  const filteredProducts = justForYouProducts.filter((product) => {
    const matchesSearch =
      searchQuery === "" ||
      product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSearchCategory =
      selectedSearchCategory === "all" || product.category === selectedSearchCategory;

    const matchesActiveCategory =
      activeFilterCategory === "all" || product.category === activeFilterCategory;

    return matchesSearch && matchesSearchCategory && matchesActiveCategory;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "price-low") return a.price - b.price;
    if (sortBy === "price-high") return b.price - a.price;
    if (sortBy === "discount") return b.discount - a.discount;
    if (sortBy === "rating") return b.rating - a.rating;
    return 0;
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(inputSearchQuery);
    const section = document.getElementById("just-for-you-grid-section");
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleCategorySelection = (catId: string) => {
    setActiveFilterCategory(catId);
    const section = document.getElementById("just-for-you-grid-section");
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleOrderTrackMock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingInputId.trim()) return;
    
    const orderId = trackingInputId.toUpperCase();
    const statuses = [
      {
        title: "Order Sourced & Placed",
        time: "Friday, 22 May, 09:12 AM",
        desc: "Sourcing verified via bKash/Nagad securely. Handed to dispatch partner.",
        done: true
      },
      {
        title: "Left Aura Dhaka Sorting Hub",
        time: "Friday, 22 May, 04:30 PM",
        desc: "Package sorted at Banani Dispatch Complex. In transit to destination courier network.",
        done: true
      },
      {
        title: "Arrived at Regional Sourcing Depot",
        time: "Saturday, 23 May, 06:15 AM",
        desc: "Sorted. Prepared for doorstep carrier delivery.",
        done: false,
        active: true
      },
      {
        title: "Completed Hub Deliveries",
        time: "Saturday, 23 May, 10:00 AM - 02:00 PM",
        desc: "Local agent dispatch verification completed.",
        done: false
      }
    ];

    setActiveTrackingResult({
      orderId,
      carrier: "Aura Bangladesh Express",
      estimatedDelivery: "May 25, 2026",
      stages: statuses
    });
  };

  // AUTH TRIGGERS
  const triggerGoogleLoginSim = async () => {
    setAuthStage("loading");
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      // Sync or initialize profile document in Firestore `/users/{uid}`
      const userRef = doc(db, "users", result.user.uid);
      const userDoc = await getDoc(userRef);
      
      let profileData;
      if (userDoc.exists()) {
        profileData = userDoc.data();
      } else {
        profileData = {
          uid: result.user.uid,
          name: result.user.displayName || "Marketplace Shopper",
          email: result.user.email || "",
          phone: "",
          division: "",
          district: "",
          address: "",
          avatar: result.user.photoURL || SELECTABLE_AVATARS[0],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        await setDoc(userRef, profileData);
      }

      setCurrentUser(result.user);
      setIsSuperAdmin(result.user.email === "siyamrahman1268@gmail.com");
      setCloudProfile(profileData);
      setProfileForm({
        name: profileData.name || "",
        phone: profileData.phone || "",
        division: profileData.division || "",
        district: profileData.district || "",
        address: profileData.address || "",
        avatar: profileData.avatar || SELECTABLE_AVATARS[0]
      });

      showNotification(`Succesfully signed in as ${result.user.displayName}!`, "success");
      setAuthModalOpen(false);
    } catch (e: any) {
      console.warn("Google popup failed or blocked. Please use our instant Developer Sandbox Bypass:", e);
      showNotification("Google popup failed or blocked inside sandboxed frame. Try direct Admin/Customer bypass below!", "info");
      setAuthStage("display");
    }
  };

  const triggerSandboxBypass = async (email: string, name: string) => {
    setAuthStage("loading");
    try {
      const mockUid = "usr-" + Math.floor(100000 + Math.random() * 900000);
      const mockUserObj = {
        uid: mockUid,
        displayName: name,
        email: email,
        phoneNumber: "01787654321",
        isMock: true
      };

      const profileData = {
        uid: mockUid,
        name: name,
        phone: "",
        email: email,
        division: "",
        district: "",
        address: "",
        avatar: SELECTABLE_AVATARS[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Attempt to save to Firestore users collection
      const userRef = doc(db, "users", mockUid);
      try {
        await setDoc(userRef, profileData);
      } catch (firestoreErr) {
        console.warn("Firestore initialization bypassed in local mode:", firestoreErr);
      }

      setCurrentUser(mockUserObj);
      setIsSuperAdmin(email === "siyamrahman1268@gmail.com");
      setCloudProfile(profileData);
      setProfileForm({
        name: profileData.name,
        phone: profileData.phone,
        division: profileData.division,
        district: profileData.district,
        address: profileData.address,
        avatar: profileData.avatar
      });

      // Persist local session details
      localStorage.setItem("aura_guest_session", JSON.stringify({
        user: mockUserObj,
        profile: profileData
      }));

      // Load eventual orders for this guest
      const storedOrders = localStorage.getItem(`aura_local_orders_${mockUid}`);
      if (storedOrders) {
        setOrdersHistory(JSON.parse(storedOrders));
      } else {
        setOrdersHistory([]);
      }

      showNotification(`Successfully authenticated as ${name} (${email})!`, "success");
      setAuthModalOpen(false);
    } catch (err: any) {
      console.error("Developer Sandbox Bypass failed:", err);
      showNotification(`Failed bypass: ${err.message}`, "info");
      setAuthStage("display");
    }
  };

  const handleAddLocalOrder = (order: any) => {
    const activeUser = currentUser || auth.currentUser;
    const uid = activeUser ? activeUser.uid : "guest-anonymous";
    setOrdersHistory((prev) => {
      if (prev.some((o) => o.id === order.id)) {
        return prev;
      }
      const updated = [order, ...prev];
      localStorage.setItem(`aura_local_orders_${uid}`, JSON.stringify(updated));
      return updated;
    });
  };

  // PROFILE MUTATIONS
  const saveProfileEditsToCloud = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    // Write back profile details
    const updated = {
      ...cloudProfile,
      ...profileForm,
      updatedAt: new Date().toISOString()
    };

    if (currentUser.uid.startsWith("guest-")) {
      setCloudProfile(updated);
      localStorage.setItem("aura_guest_session", JSON.stringify({
        user: currentUser,
        profile: updated
      }));
      setEditingProfile(false);
      showNotification("Sourcing address book successfully updated!", "success");
    } else {
      const userRef = doc(db, "users", currentUser.uid);
      try {
        await setDoc(userRef, updated);
        setCloudProfile(updated);
        setEditingProfile(false);
        showNotification("Sourcing cloud address book successfully updated!", "success");
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
      }
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem("aura_guest_session");
    setCurrentUser(null);
    setCloudProfile(null);
    setOrdersHistory([]);
    setDashboardOpen(false);
    showNotification("Signed out securely.", "info");
  };

  const cartCumulativeQty = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div id="website-root-container" className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans transition-all duration-300">
      
      {/* 1. TOP UTILITY BAR */}
      <div id="top-utility-bar" className="w-full bg-slate-950 text-slate-300 text-xs py-2 px-4 md:px-8 flex flex-wrap justify-between items-center bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 gap-2 font-medium">
        <div className="flex items-center gap-4.5">
          <button
            id="sell-on-aura-trigger"
            onClick={() => setIsSellModalOpen(true)}
            className="flex items-center gap-1.5 hover:text-white transition duration-200 cursor-pointer border-none bg-transparent"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Sell on Aura BD</span>
          </button>
          <span className="text-slate-850">|</span>
          <button
            id="track-order-utility-trigger"
            onClick={() => {
              setTrackingModalOpen(true);
              setActiveTrackingResult(null);
              setTrackingInputId("");
            }}
            className="flex items-center gap-1.5 hover:text-white transition duration-200 cursor-pointer border-none bg-transparent"
          >
            <MapPin className="w-3.5 h-3.5 text-orange-500" />
            <span>Order Tracking</span>
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="group relative">
            <button id="help-dropdown-trigger" className="flex items-center gap-1 hover:text-white transition duration-200 cursor-pointer border-none bg-transparent">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Helpline Support</span>
              <ChevronDown className="w-3" />
            </button>
            <div className="absolute right-0 top-full mt-1.5 w-48 bg-white text-slate-700 rounded-xl shadow-xl border border-slate-100 p-2.5 z-40 hidden group-hover:block transition-all animate-fade-in">
              <div className="p-1 px-2 text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Customer Care</div>
              <a href="#speeds" className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 text-xs font-semibold hover:text-slate-900 transition">Shipping Inside Dhaka: ৳60</a>
              <a href="#speeds" className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 text-xs font-semibold hover:text-slate-900 transition">Outside Dhaka Cargo: ৳120</a>
              <div className="border-t border-slate-100 my-1 pt-1.5" />
              <div className="flex items-center gap-1.5 p-1.5 text-xs text-orange-500 font-bold justify-center rounded-lg bg-orange-50 border border-orange-100">
                <PhoneCall className="w-3.5 h-3.5" />
                <span>09612-AURA-BD</span>
              </div>
            </div>
          </div>

          <span className="text-slate-800">|</span>

          {/* Language selection toggler */}
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <button
              id="lang-switcher-en"
              onClick={() => {
                setPreferredLanguage("EN");
                showNotification("Language configured to English", "info");
              }}
              className={`hover:text-white transition cursor-pointer border-none bg-transparent ${preferredLanguage === "EN" ? "text-orange-500 font-bold" : "text-slate-400"}`}
            >
              EN
            </button>
            <span className="text-slate-500">/</span>
            <button
              id="lang-switcher-bn"
              onClick={() => {
                setPreferredLanguage("BN");
                showNotification("ভাষা পরিবর্তন করে বাংলায় করা হয়েছে।", "info");
              }}
              className={`hover:text-white transition cursor-pointer border-none bg-transparent ${preferredLanguage === "BN" ? "text-orange-500 font-bold" : "text-slate-400"}`}
            >
              বাংলা
            </button>
          </div>
        </div>
      </div>

      {/* 2. STICKY GLASSMORPHIC HEADER */}
      <header id="main-glassmorphic-header" className="sticky top-0 z-50 w-full bg-white/85 backdrop-blur-xl border-b border-slate-100/90 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3.5 md:py-4 flex items-center justify-between gap-4">
          
          {/* Logo with Baishakhi Theme color scheme */}
          <div
            id="brand-logo-panel"
            onClick={() => {
              setActiveFilterCategory("all");
              setSearchQuery("");
              setInputSearchQuery("");
            }}
            className="flex items-center gap-2.5 cursor-pointer select-none flex-shrink-0"
          >
            <div className="w-10 h-10 md:w-11 md:h-11 rounded-2xl bg-gradient-to-tr from-red-650 via-orange-500 to-amber-400 flex items-center justify-center text-white shadow-lg shadow-orange-500/10 transform hover:rotate-2 active:scale-95 transition-all duration-300">
              <Sparkles className="w-5 h-5 md:w-6 md:h-6 fill-current animate-pulse" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg md:text-xl text-slate-900 tracking-tight leading-none bg-gradient-to-r from-slate-900 via-orange-900 to-red-600 bg-clip-text text-transparent">
                AURA
              </span>
              <span className="font-mono text-[9px] md:text-[10px] font-black tracking-widest text-orange-600 uppercase">
                BANGLADESH
              </span>
            </div>
          </div>

          {/* Categories Search Bar */}
          <form
            id="header-search-form"
            onSubmit={handleSearchSubmit}
            className="flex-1 max-w-xl bg-slate-100 hover:bg-slate-200/50 border border-slate-200/60 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/10 focus-within:bg-white rounded-2xl p-1.5 flex items-center gap-1.5 transition-all duration-300"
          >
            <div className="relative flex-shrink-0 hidden sm:block border-r border-slate-200 pr-1.5 mr-1 bg-transparent select-none">
              <select
                id="search-category-dropdown"
                aria-label="Category Selection"
                className="pl-3 pr-8 py-1.5 text-xs font-semibold text-slate-600 bg-transparent rounded-lg focus:outline-none appearance-none cursor-pointer border-none"
                value={selectedSearchCategory}
                onChange={(e) => setSelectedSearchCategory(e.target.value)}
              >
                <option value="all">All Specs</option>
                <option value="electronics">Electronics</option>
                <option value="traditional-wear">Traditional Wear</option>
                <option value="groceries">Essentials</option>
                <option value="appliances">Home Appliance</option>
                <option value="beauty">Beauty Care</option>
              </select>
              <div className="absolute top-1/2 right-2.5 -translate-y-1/2 pointer-events-none text-slate-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="relative flex-1">
              <input
                id="search-input-field"
                type="text"
                placeholder={preferredLanguage === "EN" ? "Search Jamdani Sarees, Panjabi sets, Smart TVs, groceries..." : "খুঁজুন জামদানি শাড়ি, পাঞ্জাবি সেট, স্মার্ট টিভি ও মুদি আইটেম..."}
                className="w-full bg-transparent px-2.5 py-1 text-xs md:text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none border-none"
                value={inputSearchQuery}
                onChange={(e) => setInputSearchQuery(e.target.value)}
              />
              {inputSearchQuery && (
                <button
                  id="clear-search-btn"
                  type="button"
                  onClick={() => setInputSearchQuery("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-450 hover:text-slate-700 p-1 rounded-full hover:bg-slate-200 transition border-none bg-transparent cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              id="search-submit-trigger"
              type="submit"
              className="px-4 md:px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs tracking-wider transition-all duration-300 flex items-center gap-1.5 shadow-md shadow-orange-500/10 cursor-pointer border-none"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">FIND</span>
            </button>
          </form>

          {/* User Controls */}
          <div id="header-user-controls" className="flex items-center gap-1 md:gap-3">
            
            {/* Account Panel Dropdown */}
            <div className="relative group/acc">
              <button
                id="account-btn"
                onClick={() => {
                  if (currentUser) {
                    setDashboardOpen(true);
                  } else {
                    setAuthStage("phone");
                    setAuthModalOpen(true);
                  }
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition relative cursor-pointer border-none bg-transparent"
                aria-label="Account controls"
              >
                {cloudProfile ? (
                  <img src={cloudProfile.avatar} alt="Profile" className="w-7 h-7 rounded-full object-cover border border-orange-400" />
                ) : (
                  <User className="w-5 h-5" />
                )}
              </button>

              {/* Account Dropdown Drawer */}
              <div className="absolute right-0 top-full mt-2 w-[240px] bg-white border border-slate-100 rounded-2xl shadow-xl p-4 z-40 hidden group-hover/acc:block animate-fade-in select-none">
                {cloudProfile ? (
                  <>
                    <div className="flex items-center gap-2.5 mb-3.5 border-b border-slate-100 pb-3">
                      <img src={cloudProfile.avatar} alt="Avatar" className="w-10 h-10 rounded-full object-cover border-2 border-orange-500" />
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-black text-slate-800 truncate leading-tight">{cloudProfile.name}</span>
                        <span className="text-[10px] text-orange-600 font-extrabold">{cloudProfile.division} Division</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 mb-3.5">
                      <button onClick={() => setDashboardOpen(true)} className="w-full text-left flex items-center justify-between text-xs font-bold text-slate-600 p-2 rounded-xl hover:bg-slate-50 transition border-none bg-transparent cursor-pointer">
                        <span>Profile & Sourcing Log</span>
                        <ChevronsRight className="w-3.5 h-3.5 text-slate-450" />
                      </button>
                      <button onClick={() => setIsWishlistOpen(true)} className="w-full text-left flex items-center justify-between text-xs font-bold text-slate-600 p-2 rounded-xl hover:bg-slate-50 transition border-none bg-transparent cursor-pointer">
                        <span>My Wishlist ({wishlist.length})</span>
                        <ChevronsRight className="w-3.5 h-3.5 text-slate-450" />
                      </button>
                      <button 
                        type="button"
                        onClick={() => {
                          setIsSuperAdmin((prev) => !prev);
                          showNotification(!isSuperAdmin ? "Trial Admin center unlocked!" : "SuperAdmin demo inactive.", "info");
                        }} 
                        className="w-full text-left flex items-center justify-between text-xs font-bold text-orange-500 p-2 rounded-xl hover:bg-orange-50/50 transition border-none bg-transparent cursor-pointer"
                      >
                        <span>⚡ Toggle Admin Demo</span>
                        <ChevronsRight className="w-3.5 h-3.5 text-orange-500 font-bold" />
                      </button>
                    </div>

                    <button
                      id="signout-button"
                      onClick={handleLogout}
                      className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] rounded-xl transition cursor-pointer border-none"
                    >
                      SECURE LOGOUT
                    </button>
                  </>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-xs text-slate-500 mb-3 leading-relaxed">Join VIP shoppers to access real-time order logs and custom addresses.</p>
                    <button
                      id="signin-dropdown-trigger"
                      onClick={() => {
                        setAuthStage("phone");
                        setAuthModalOpen(true);
                      }}
                      className="w-full py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-extrabold text-[11px] rounded-xl cursor-pointer border-none"
                    >
                      LOGIN / REGISTER
                    </button>

                    <div className="mt-3 border-t border-slate-100/80 pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setIsSuperAdmin((prev) => !prev);
                          showNotification(!isSuperAdmin ? "Trial Admin center unlocked!" : "SuperAdmin demo inactive.", "info");
                        }}
                        className="text-[9.5px] font-black tracking-wider text-orange-500 hover:underline cursor-pointer border-none bg-transparent uppercase"
                      >
                        ⚡ Unlock Admin Demo Command
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Glowing Admin Command Trigger */}
            {isSuperAdmin && (
              <button
                id="admin-console-trigger-header"
                onClick={() => setIsAdminDashboardOpen(true)}
                className="relative px-3.5 h-10 rounded-full font-bold text-[10.5px] bg-slate-950 border border-orange-500/20 text-orange-400 hover:text-white hover:border-orange-500 hover:bg-slate-900 transition flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(249,115,22,0.1)] hover:shadow-[0_0_20px_rgba(249,115,22,0.3)] animate-pulse"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-orange-500 absolute" />
                <div className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping" />
                <span className="tracking-wide">ADMIN COMMAND</span>
              </button>
            )}

            {/* Wishlist Icon */}
            <button
              id="wishlist-trigger-badge"
              onClick={() => setIsWishlistOpen(true)}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-600 hover:text-rose-500 transition relative cursor-pointer border-none bg-transparent"
              aria-label="Wishlist drawer"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-rose-500 text-white border border-white flex items-center justify-center font-mono text-[10px] font-bold select-none shadow animate-scale-in">
                  {wishlist.length}
                </span>
              )}
            </button>

            <span className="text-slate-200">|</span>

            {/* Bag Icon */}
            <button
              id="cart-trigger-badge"
              onClick={() => setIsCartOpen(true)}
              className="px-3.5 h-10 rounded-full flex items-center gap-2 hover:bg-slate-100 text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200/80 transition relative cursor-pointer"
              aria-label="Cart panel"
            >
              <ShoppingBag className="w-5 h-5 text-slate-700" />
              <div className="flex flex-col text-left select-none">
                <span className="text-[9px] text-slate-450 font-bold leading-none hidden md:inline">SOURCING BAG</span>
                <span className="text-xs font-black text-slate-800 leading-none mt-0.5">
                  {cartCumulativeQty} Items
                </span>
              </div>
              {cartCumulativeQty > 0 && (
                <span className="absolute -top-1 -right-1 w-5.5 h-5.5 rounded-full bg-orange-500 text-white border border-white flex items-center justify-center font-mono text-[10px] font-bold shadow select-none">
                  {cartCumulativeQty}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* FLOATING TOASTS */}
      <AnimatePresence>
        {toastMessage && (
          <div className="fixed bottom-6 left-6 z-[250] pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.95 }}
              className={`px-4.5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 border pointer-events-auto select-none ${
                toastType === "success"
                  ? "bg-slate-900 border-slate-800 text-white"
                  : "bg-white border-slate-105 text-slate-800"
              }`}
            >
              <CheckCircle2 className={`w-5 h-5 flex-shrink-0 ${toastType === "success" ? "text-emerald-400 animate-bounce" : "text-orange-500"}`} />
              <span className="text-xs font-bold leading-tight font-sans text-left pr-2">{toastMessage}</span>
              <button
                id="close-toast-btn"
                onClick={() => setToastMessage(null)}
                className="text-slate-400 hover:text-white rounded p-0.5 transition border-none bg-transparent cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. HERO SECTION (MEGA MENU + CAROUSEL) */}
      <main id="core-landing-hero-grid" className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-8 py-5 md:py-8 space-y-8">
        
        <section className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          
          {/* Sourcing Menu list */}
          <div id="vertical-mega-menu" className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 hidden lg:block select-none py-5">
            <div className="flex items-center gap-2 px-2 pb-4 border-b border-slate-100 mb-3.5">
              <Menu className="w-4.5 h-4.5 text-slate-600" />
              <span className="font-extrabold text-sm text-slate-700 tracking-tight uppercase">Sourcing Hubs</span>
            </div>

            <nav className="space-y-1.5" aria-label="Vertical Menu">
              {CATEGORIES.map((cat) => {
                const IconComponent = iconMap[cat.icon] || Smartphone;
                return (
                  <button
                    key={cat.id}
                    id={`sourcing-menu-${cat.id}`}
                    onClick={() => handleCategorySelection(cat.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition cursor-pointer text-left border-none ${
                      activeFilterCategory === cat.id
                        ? "bg-orange-50 text-orange-600 font-bold border border-orange-100/50"
                        : "hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-transparent bg-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3 text-xs">
                      <IconComponent className={`w-4 h-4 ${activeFilterCategory === cat.id ? "text-orange-500" : "text-slate-400"}`} />
                      <span>{cat.name}</span>
                    </div>
                    <ChevronRight className={`w-3.5 h-3.5 transition duration-300 ${activeFilterCategory === cat.id ? "translate-x-1 text-orange-500" : "text-slate-350"}`} />
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="p-3 bg-gradient-to-tr from-orange-50 to-amber-50 rounded-xl border border-orange-100/50 flex flex-col items-start gap-1">
                <span className="flex items-center gap-1.5 text-[10px] font-black text-orange-600 tracking-wider uppercase">
                  <Gift className="w-3.5 h-3.5" /> EID BAZAAR VOUCHER
                </span>
                <span className="text-[11px] text-orange-950 leading-relaxed font-sans pt-0.5">
                  Use coupon <span className="font-bold underline">AURABD500</span> during checkout for ৳500 instant deduction!
                </span>
              </div>
            </div>
          </div>

          <div id="landing-carousel-panel" className="lg:col-span-3 w-full">
            <BannerCarousel banners={PROMO_BANNERS} />
          </div>
        </section>

        {/* 4. FLASH SALE SECTION */}
        <section id="flash-sale-live-panel" className="relative bg-white rounded-2xl border border-slate-100 shadow-sm p-5 md:p-6 select-none overflow-hidden">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center text-red-500">
                <TrendingUp className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
                  Flash Sales <span className="text-orange-500 font-extrabold text-sm px-2 py-0.5 bg-orange-50 border border-orange-100 rounded-md">SUPERPRICE</span>
                </h2>
                <p className="text-xs text-slate-400">Hourly clearance on electronics and traditional wears.</p>
              </div>
            </div>

            <div className="flex items-center gap-5">
              <FlashSaleTimer />
              <span className="text-slate-200 hidden md:inline">|</span>

              <div className="flex gap-2">
                <button
                  id="flashsale-left-arrow"
                  onClick={() => scrollFlashSale("left")}
                  className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center transition shadow-sm cursor-pointer"
                  aria-label="Scroll left items"
                >
                  <ChevronLeft className="w-4.5 h-4.5" />
                </button>
                <button
                  id="flashsale-right-arrow"
                  onClick={() => scrollFlashSale("right")}
                  className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center transition shadow-sm cursor-pointer"
                  aria-label="Scroll right items"
                >
                  <ChevronRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </div>

          <div
            id="flashsales-snap-slider"
            ref={flashSaleSliderRef}
            className="flex gap-4.5 overflow-x-auto pb-2 scroll-smooth snap-x scrollbar-none pointer-events-auto"
            style={{ scrollbarWidth: "none" }}
          >
            {flashSaleProducts.map((prod) => (
              <div key={prod.id} className="min-w-[200px] sm:min-w-[240px] max-w-[250px] flex-shrink-0 snap-start">
                <ProductCard
                  product={prod}
                  isWishlisted={wishlist.some((item) => item.id === prod.id)}
                  onAddToCart={handleAddToCart}
                  onToggleWishlist={handleToggleWishlist}
                  onQuickView={handleQuickViewOpen}
                />
              </div>
            ))}
          </div>
        </section>

        {/* 5. QUICK BROWSE */}
        <section id="featured-quick-browse-categories" className="py-2.5 select-none">
          <div className="text-center md:text-left mb-6">
            <h2 className="text-base md:text-lg font-extrabold text-slate-800 tracking-tight uppercase flex items-center gap-1.5">
              <Sparkles className="w-4.5 h-4.5 text-orange-500 fill-orange-500" /> Baishakhi Categories Hubs
            </h2>
            <p className="text-xs text-slate-400">Quick link to verified marketplace categories.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {CATEGORIES.map((cat) => {
              const IconComp = iconMap[cat.icon] || Smartphone;
              const isActive = activeFilterCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  id={`quick-box-${cat.id}`}
                  onClick={() => handleCategorySelection(cat.id)}
                  className={`group relative flex flex-col items-center justify-center p-5 rounded-2xl border text-center transition-all duration-300 overflow-hidden cursor-pointer ${
                    isActive
                      ? "bg-slate-900 border-slate-900 text-white shadow-xl scale-102"
                      : "bg-white border-slate-100 hover:border-orange-200/50 text-slate-700 hover:bg-orange-50/20 hover:shadow-md"
                  }`}
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-transform duration-300 group-hover:scale-108 ${
                    isActive ? "bg-orange-500 text-white shadow-lg" : "bg-slate-50 text-slate-500 group-hover:bg-orange-100 group-hover:text-orange-500"
                  }`}>
                    <IconComp className="w-5.5 h-5.5" />
                  </div>
                  
                  <span className="text-xs font-bold font-sans tracking-tight mb-1 truncate max-w-full">
                    {cat.name}
                  </span>
                  
                  <span className={`text-[10px] font-mono tracking-wider uppercase font-semibold border-none ${isActive ? "text-orange-400" : "text-slate-400"}`}>
                    EXPLORE
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 6. GRID OF PRODUCTS */}
        <section id="just-for-you-grid-section" className="scroll-mt-24 space-y-6 pt-2">
          
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4.5 select-none">
            
            <div className="flex flex-col gap-1 text-left">
              <h2 className="text-lg md:text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
                <span>Verified Bangladesh Sourcing Grid</span>
                {searchQuery && (
                  <span className="text-xs font-bold px-3 py-1 bg-orange-50 border border-orange-100 text-orange-600 rounded-full animate-fade-in">
                    Results for "{searchQuery}"
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">Authentic goods with priority 48-hour delivery log directly to major cities.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  id="filter-pill-all"
                  onClick={() => setActiveFilterCategory("all")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer border-none ${
                    activeFilterCategory === "all"
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-slate-105 hover:bg-slate-200 border border-slate-200/50 text-slate-600"
                  }`}
                >
                  All Hubs
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    id={`filter-pill-${cat.id}`}
                    onClick={() => setActiveFilterCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer border-none ${
                      activeFilterCategory === cat.id
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-slate-105 hover:bg-slate-200 border border-slate-200/50 text-slate-600"
                    }`}
                  >
                    {cat.name.split(" ")[0]}
                  </button>
                ))}
              </div>

              <div className="w-px h-6 bg-slate-250 hidden md:block" />

              {/* Sorting */}
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                <label htmlFor="sorting-select-grid" className="text-xs font-semibold text-slate-400 mr-0.5">SORT BY</label>
                <select
                  id="sorting-select-grid"
                  className="text-xs font-extrabold text-slate-600 pl-2 pr-7 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl border-none focus:outline-none focus:ring-1 focus:ring-slate-350 cursor-pointer appearance-none"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="curated">Best Match</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="discount">Biggest Percent Off</option>
                  <option value="rating">Top Product Rating</option>
                </select>
              </div>

            </div>
          </div>

          {sortedProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center select-none shadow-sm flex flex-col items-center justify-center">
              <Search className="w-12 h-12 text-slate-350 mb-3" />
              <h3 className="font-extrabold text-slate-705 text-base mb-1">No products found</h3>
              <p className="text-xs text-slate-400 max-w-sm mb-6">We couldn't locate matching products in our local warehouses.</p>
              <button
                id="clear-all-sorting-filters"
                onClick={() => {
                  setSearchQuery("");
                  setInputSearchQuery("");
                  setActiveFilterCategory("all");
                  setSelectedSearchCategory("all");
                  setSortBy("curated");
                }}
                className="px-6 py-2.5 bg-orange-500 text-white font-bold text-xs rounded-xl hover:bg-orange-600 border-none cursor-pointer"
              >
                RESET FILTERS
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4.5 md:gap-5">
              {sortedProducts.map((prod) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  isWishlisted={wishlist.some((item) => item.id === prod.id)}
                  onAddToCart={handleAddToCart}
                  onToggleWishlist={handleToggleWishlist}
                  onQuickView={handleQuickViewOpen}
                />
              ))}
            </div>
          )}
        </section>

      </main>

      {/* 7. PREMIUM FOOTER */}
      <footer id="premium-marketplace-footer" className="w-full bg-slate-950 text-slate-350 select-none text-xs border-t border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
        
        {/* Support items bar */}
        <div className="w-full border-b border-slate-800/80 max-w-7xl mx-auto px-4 md:px-8 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center sm:text-left">
          <div className="flex items-center gap-3 justify-center sm:justify-start">
            <div className="w-10 h-10 rounded-full bg-slate-850 flex items-center justify-center text-orange-500">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">Fastest City Dispatch</h4>
              <p className="text-[10px] text-slate-400">Dhaka: ৳60 | Outside: ৳120 shipping</p>
            </div>
          </div>
          <div className="flex items-center gap-3 justify-center sm:justify-start">
            <div className="w-10 h-10 rounded-full bg-slate-850 flex items-center justify-center text-emerald-400">
              <CheckSquare className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">100% Secure & Genuine</h4>
              <p className="text-[10px] text-slate-400">Directly from verified manufacturers.</p>
            </div>
          </div>
          <div className="flex items-center gap-3 justify-center sm:justify-start">
            <div className="w-10 h-10 rounded-full bg-slate-850 flex items-center justify-center text-purple-400">
              <ShieldCheck className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">Buyer Protection Shield</h4>
              <p className="text-[10px] text-slate-400"> bKash Nagad Escrow Protected</p>
            </div>
          </div>
          <div className="flex items-center gap-3 justify-center sm:justify-start">
            <div className="w-10 h-10 rounded-full bg-slate-850 flex items-center justify-center text-amber-500">
              <Clock className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">Support Hotlines 24/7</h4>
              <p className="text-[10px] text-slate-400">Helpline: 09612-AURA-BD</p>
            </div>
          </div>
        </div>

        {/* Multi columns links */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-14 grid grid-cols-2 md:grid-cols-3 gap-8 text-left">
          <div className="flex flex-col space-y-3">
            <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Aura Bangladesh</h4>
            <ul className="space-y-2 text-[11px]">
              <li><a href="#about" className="hover:text-white hover:underline transition">Merchant Registration</a></li>
              <li><a href="#about" className="hover:text-white hover:underline transition">Hassle Free Return Policies</a></li>
              <li><a href="#about" className="hover:text-white hover:underline transition">Eid Clearance & Baishakhi Fest</a></li>
              <li><a href="#about" className="hover:text-white hover:underline transition">Escrow Settle Timelines</a></li>
            </ul>
          </div>

          <div className="flex flex-col space-y-3">
            <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Shorishar Tel & Jamdani</h4>
            <ul className="space-y-2 text-[11px]">
              <li><a href="#hubs" className="hover:text-white hover:underline transition">Ghani Shorishar Tel 5L Deals</a></li>
              <li><a href="#hubs" className="hover:text-white hover:underline transition">Jamdani Traditional Elite Saree</a></li>
              <li><a href="#hubs" className="hover:text-white hover:underline transition">Xiaomi Mi Smart Controllers</a></li>
              <li><a href="#hubs" className="hover:text-white hover:underline transition">Cold-Pressed Moroccan Argan Oil</a></li>
            </ul>
          </div>

          <div className="flex flex-col space-y-3">
            <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Payments Approved</h4>
            <p className="text-[11px] text-slate-450 leading-relaxed mb-1">Our gateway processes standard digital transactions safely inside Bangladesh with instant verification credentials.</p>
            
            {/* Payment vector indicators */}
            <div className="flex flex-wrap gap-2 pt-1 border-none bg-transparent">
              <span className="text-[10px] font-black bg-pink-600/10 text-pink-400 border border-pink-500/20 rounded px-2.5 py-0.5">bKash</span>
              <span className="text-[10px] font-black bg-orange-600/10 text-orange-400 border border-orange-500/20 rounded px-2.5 py-0.5">Nagad</span>
              <span className="text-[10px] font-black bg-purple-600/10 text-purple-400 border border-purple-500/20 rounded px-2.5 py-0.5">Rocket</span>
              <span className="text-[10px] font-black bg-slate-800 text-slate-300 border border-slate-700/50 rounded px-2.5 py-0.5">COD</span>
            </div>
          </div>
        </div>

        <div className="w-full border-t border-slate-800 bg-slate-950 py-5 px-4 md:px-8 text-center sm:text-left select-none">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold text-slate-500">© 2026 Aura BD Premium Sourcing. All rights reserved. Dhaka, Bangladesh.</span>
            </div>
            <div className="flex items-center gap-2 bg-transparent border-none">
              <span className="text-[9px] font-semibold text-slate-600 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">SSL Secure Layer</span>
              <span className="text-[9px] font-semibold text-slate-600 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">bKash/Nagad Escrow</span>
            </div>
          </div>
        </div>
      </footer>

      {/* 8. DRAWERS & MODALS */}

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cart}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        currentUser={currentUser}
        cloudProfile={cloudProfile}
        onAddLocalOrder={handleAddLocalOrder}
      />

      {/* Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistItems={wishlist}
        onRemoveItem={handleToggleWishlist}
        onMoveToCart={handleWishlistMoveToCart}
      />

      {/* Quick View Modal */}
      <QuickViewModal
        product={activeQuickViewProduct}
        isOpen={isQuickViewOpen}
        onClose={() => setIsQuickViewOpen(false)}
        isWishlisted={activeQuickViewProduct ? wishlist.some((item) => item.id === activeQuickViewProduct.id) : false}
        onAddToCart={handleAddToCart}
        onToggleWishlist={handleToggleWishlist}
      />

      {/* Super Admin Control panel overlay */}
      <AdminDashboard
        isOpen={isAdminDashboardOpen}
        onClose={() => setIsAdminDashboardOpen(false)}
        onRefreshProducts={() => setDbProductsRefreshTrigger((prev) => prev + 1)}
        allProducts={[...flashSaleProducts, ...justForYouProducts]}
      />

      {/* Sell Modal */}
      <AnimatePresence>
        {isSellModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900"
              onClick={() => setIsSellModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 p-6 md:p-8 z-10 text-left"
            >
              <button
                id="close-sell-modal"
                onClick={() => setIsSellModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 transition cursor-pointer border-none bg-transparent"
              >
                <X className="w-4.5 h-4.5" />
              </button>

              <div className="flex items-center gap-3 mb-4 select-none">
                <div className="w-11 h-11 rounded-2xl bg-orange-100 flex items-center justify-center text-orange-500 shadow-sm">
                  <Store className="w-5.5 h-5.5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-850">Sell on Aura Sourcing BD</h3>
                  <p className="text-xs text-slate-400">Reach millions of buyers across Bangladesh with minimal commission.</p>
                </div>
              </div>

              <div className="space-y-3.5 mb-6 text-xs text-slate-600 leading-relaxed font-sans">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-orange-500 text-white font-extrabold text-[10px] flex items-center justify-center mt-0.5 flex-shrink-0">1</div>
                  <div>
                    <span className="font-extrabold text-slate-850 block">Instant Catalog Listing</span>
                    Sync products, manage inventory logs, and respond to sales queries.
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-orange-500 text-white font-extrabold text-[10px] flex items-center justify-center mt-0.5 flex-shrink-0">2</div>
                  <div>
                    <span className="font-extrabold text-slate-850 block">Local Dispatch Depots</span>
                    Drop off orders at Dhaka/Chittagong hubs. We unpack, secure double-box, and ship.
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-orange-500 text-white font-extrabold text-[10px] flex items-center justify-center mt-0.5 flex-shrink-0">3</div>
                  <div>
                    <span className="font-extrabold text-slate-850 block">4.8% Settlement Commission</span>
                    Keep highest profits. Payments settled to your bank accounts or bKash e-wallet every Friday.
                  </div>
                </div>
              </div>

              <button
                id="sell-start-application"
                onClick={() => {
                  setIsSellModalOpen(false);
                  showNotification("Aura Seller Registration portal simulated!", "success");
                }}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs tracking-wider transition-all duration-300 shadow-md flex items-center justify-center gap-2 cursor-pointer border-none"
              >
                <span>COMMENCE SELLER REGISTRATION</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Core Tracker Search Modal */}
      <AnimatePresence>
        {trackingModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900"
              onClick={() => setTrackingModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 p-6 md:p-8 z-10 text-left"
            >
              <button
                id="close-track-modal"
                onClick={() => setTrackingModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 transition cursor-pointer border-none bg-transparent"
              >
                <X className="w-4.5 h-4.5" />
              </button>

              <div className="flex items-center gap-3 mb-6 select-none">
                <div className="w-11 h-11 rounded-2xl bg-orange-100 flex items-center justify-center text-orange-500 shadow-sm">
                  <MapPin className="w-5.5 h-5.5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-850">Aura Express Logistics Tracking</h3>
                  <p className="text-xs text-slate-400">Track real-time door-to-door cargo cargo and sorting hub actions.</p>
                </div>
              </div>

              <form onSubmit={handleOrderTrackMock} className="flex gap-2 mb-6">
                <div className="relative flex-1">
                  <input
                    id="tracking-id-input"
                    type="text"
                    required
                    placeholder="Enter Order ID (e.g. AM-842211)"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-xs md:text-sm font-bold focus:outline-none focus:border-orange-500 uppercase tracking-widest pl-3"
                    value={trackingInputId}
                    onChange={(e) => setTrackingInputId(e.target.value)}
                  />
                </div>
                <button
                  id="tracking-lookup-btn"
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs tracking-wider transition cursor-pointer border-none"
                >
                  TRACK DELIVERY
                </button>
              </form>

              {activeTrackingResult ? (
                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                  <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-3 font-bold text-slate-650">
                    <div>
                      <span>Carrier partner: </span>
                      <span className="text-slate-800 font-extrabold">{activeTrackingResult.carrier}</span>
                    </div>
                    <div>
                      <span>Delivery estimate: </span>
                      <span className="text-orange-500 font-black">{activeTrackingResult.estimatedDelivery}</span>
                    </div>
                  </div>

                  <div className="relative border-l-2 border-slate-100 pl-6 ml-3 space-y-5 py-2 select-none">
                    {activeTrackingResult.stages.map((stage: any, i: number) => (
                      <div key={i} className="relative">
                        <div className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          stage.done
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : stage.active
                            ? "bg-white border-orange-500 text-orange-500 animate-pulse"
                            : "bg-slate-50 border-slate-200 text-slate-450"
                        }`}>
                          {stage.done && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                          {stage.active && <div className="w-1.5 h-1.5 bg-orange-500 rounded-full" />}
                        </div>

                        <div>
                          <h4 className={`text-xs font-bold leading-tight ${stage.done ? "text-slate-800" : stage.active ? "text-orange-600" : "text-slate-400"}`}>
                            {stage.title}
                          </h4>
                          <span className="text-[10px] text-slate-400 font-semibold font-mono block mt-0.5">{stage.time}</span>
                          <p className="text-[10px] text-slate-450 leading-normal mt-1.5 font-sans">{stage.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 select-none border border-slate-100 border-dashed rounded-3xl bg-slate-50/50 text-slate-400">
                  <div className="text-xs">No active order lookup queried yet. Input order ID e.g. <span className="font-bold underline cursor-pointer hover:text-orange-500" onClick={() => setTrackingInputId("AM-842211")}>AM-842211</span> and search.</div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Authentication Modal */}
      <AnimatePresence>
        {authModalOpen && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 select-none">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900"
              onClick={() => setAuthModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 p-6 md:p-8 z-10 text-center"
            >
              <button
                id="close-auth-modal"
                onClick={() => setAuthModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 cursor-pointer border-none bg-transparent"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-4 border border-orange-100">
                <ShieldCheck className="w-6 h-6 text-orange-500" />
              </div>

              <h2 className="text-lg font-black text-slate-800 tracking-tight mb-1">Aura Bangladesh Secure Access</h2>
              <p className="text-[11px] text-slate-400 mb-6 font-medium">Establish a secure database connection via certified Google credentials.</p>

              {authStage === "display" ? (
                <div className="space-y-4 text-left">
                  {/* Premium Google Button */}
                  <button
                    id="auth-google-btn"
                    onClick={triggerGoogleLoginSim}
                    className="w-full h-11 rounded-xl border border-slate-200/80 hover:bg-slate-50 text-slate-700 font-extrabold text-xs flex items-center justify-center gap-2.5 transition cursor-pointer bg-white shadow-sm"
                  >
                    <svg className="w-4.5 h-4.5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.69a5.74 5.74 0 0 1-2.48 3.77v3.12h4.01c2.34-2.16 3.69-5.32 3.69-8.74z"/>
                      <path fill="#34A853" d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-4.01-3.12c-1.12.75-2.53 1.19-3.95 1.19-2.73 0-5.06-1.85-5.88-4.33H1.93v3.22A12 12 0 0 0 12 24z"/>
                      <path fill="#FBBC05" d="M6.12 14.83a7.2 7.2 0 0 1 0-4.57V7.04H1.93a12 12 0 0 0 0 9.92l4.19-3.13z"/>
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.93 7.04l4.19 3.13c.82-2.48 3.15-4.42 5.88-4.42z"/>
                    </svg>
                    <span>Sign In with Google</span>
                  </button>

                  <div className="relative flex py-2 items-center">
                    <div className="flex-grow border-t border-slate-100"></div>
                    <span className="flex-shrink mx-3 text-slate-350 font-black text-[9px] uppercase tracking-widest">or sandbox bypass</span>
                    <div className="flex-grow border-t border-slate-100"></div>
                  </div>

                  {/* Sandbox bypass actions */}
                  <div className="space-y-2">
                    <button
                      id="byp-admin-shopper"
                      onClick={() => triggerSandboxBypass("siyamrahman1268@gmail.com", "Siyam Rahman")}
                      className="w-full h-10 rounded-xl bg-slate-900 border-none text-white hover:bg-slate-800 font-extrabold text-[11px] tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
                      <span>GOD-MODE SUPER-ADMIN BYPASS</span>
                    </button>
                    <button
                      id="byp-vip-shopper"
                      onClick={() => triggerSandboxBypass("guest.shopper@aura.com.bd", "Verified VIP Customer")}
                      className="w-full h-10 rounded-xl bg-orange-50 border border-orange-100 text-orange-700 hover:bg-orange-100/70 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Instant VIP Customer Login</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-6 flex flex-col items-center justify-center">
                  <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-xs text-slate-450 font-semibold font-mono">SECURELY ENCRYPTING CREDENTIAL TUNNELS...</p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cloud Profile Dashboard Full Screen overlay */}
      <AnimatePresence>
        {dashboardOpen && cloudProfile && (
          <div className="fixed inset-0 z-[180] bg-slate-50/95 overflow-y-auto p-4 md:p-8 flex flex-col items-center font-sans">
            <div className="w-full max-w-4xl bg-white border border-slate-150/90 rounded-3xl min-h-[500px] shadow-2xl flex flex-col overflow-hidden select-none animate-scale-in">
              
              {/* Dashboard header bar */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-base font-extrabold text-slate-900">Aura Cloud Profile Sourcing Bureau</h2>
                    <p className="text-[10px] text-slate-400 font-mono">UID: {cloudProfile.uid.slice(0, 16)}... (Encrypted database node)</p>
                  </div>
                </div>

                <button
                  id="close-dashboard"
                  onClick={() => setDashboardOpen(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition cursor-pointer border-none"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Dashboard Content split grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 flex-1 h-full min-h-0 bg-transparent text-left">
                
                {/* Left Sidebar Profile Section */}
                <div className="p-6 border-r border-slate-100 flex flex-col justify-between space-y-6">
                  <div>
                    {/* Visual Avatar Card rendering user stats */}
                    <div className="text-center pb-5 border-b border-slate-100 mb-5 relative group">
                      <div className="relative inline-block">
                        <img src={cloudProfile.avatar} alt="DB Avatar" className="w-20 h-20 rounded-full object-cover border-4 border-orange-500/80 mx-auto shadow-md" />
                        {editingProfile && (
                          <div className="absolute top-0 left-0 right-0 bottom-0 bg-black/45 rounded-full flex items-center justify-center text-white text-[10px] font-bold cursor-pointer transition">
                            <Edit className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <h3 className="font-extrabold text-slate-800 text-sm mt-3">{cloudProfile.name}</h3>
                      <p className="text-[10px] text-slate-400 font-semibold">{cloudProfile.email}</p>
                    </div>

                    {/* Sourcing Address Block */}
                    <div className="space-y-3">
                      <span className="text-[10px] font-black tracking-wider text-slate-400 block pb-1 border-b border-slate-50 uppercase">Registered address book</span>
                      <div className="text-xs text-slate-600 space-y-2 font-medium">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Division:</span>
                          <span className="font-extrabold text-slate-800">{cloudProfile.division}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">District:</span>
                          <span className="font-extrabold text-slate-800">{cloudProfile.district}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Holding:</span>
                          <span className="font-bold text-slate-800 truncate max-w-[130px]" title={cloudProfile.address}>{cloudProfile.address}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Verified Phone:</span>
                          <span className="font-bold text-slate-800">{cloudProfile.phone}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Settings togglers */}
                  <div className="pt-4 border-t border-slate-100 flex gap-2">
                    <button
                      id="dashboard-edit-btn"
                      onClick={() => setEditingProfile(!editingProfile)}
                      className="flex-1 py-2 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-650 font-bold text-xs text-center border-none cursor-pointer"
                    >
                      {editingProfile ? "CANCEL EDIT" : "MANAGE ADDRESS"}
                    </button>
                    <button
                      id="dashboard-logout-btn"
                      onClick={handleLogout}
                      className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs border-none cursor-pointer"
                    >
                      SIGNOUT
                    </button>
                  </div>
                </div>

                {/* Right Area: Dynamic Form OR Orders logs depending on state */}
                <div className="p-6 md:col-span-2 overflow-y-auto">
                  {editingProfile ? (
                    <form onSubmit={saveProfileEditsToCloud} className="space-y-4 max-w-md">
                      <h3 className="text-base font-black text-slate-800 flex items-center gap-2 mb-2">
                        <Edit className="w-4 h-4 text-orange-500" />
                        <span>Update Delivery Coordinates & Avatar</span>
                      </h3>

                      {/* Select Avatar Slider */}
                      <div>
                        <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Select Avatar Accent</span>
                        <div className="flex gap-3">
                          {SELECTABLE_AVATARS.map((av) => (
                            <button
                              key={av}
                              type="button"
                              onClick={() => setProfileForm({ ...profileForm, avatar: av })}
                              className={`w-12 h-12 rounded-full overflow-hidden border-2 relative cursor-pointer ${
                                profileForm.avatar === av ? "border-orange-500 scale-105 shadow-md" : "border-transparent opacity-75 hover:opacity-100"
                              }`}
                            >
                              <img src={av} alt="selectable-avatar" className="w-full h-full object-cover" />
                              {profileForm.avatar === av && (
                                <div className="absolute inset-0 bg-orange-500/20 flex items-center justify-center">
                                  <Check className="w-4 h-4 text-white" />
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="pf-name" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Display Name</label>
                          <input
                            id="pf-name"
                            type="text"
                            required
                            className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-orange-500 font-semibold"
                            value={profileForm.name}
                            onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          />
                        </div>
                        <div>
                          <label htmlFor="pf-phone" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Phone Number</label>
                          <input
                            id="pf-phone"
                            type="tel"
                            required
                            className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-orange-500 font-semibold"
                            value={profileForm.phone}
                            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="pf-division" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Bangladesh Division</label>
                          <select
                            id="pf-division"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-orange-500 appearance-none font-bold cursor-pointer"
                            value={profileForm.division}
                            onChange={(e) => {
                              const div = e.target.value;
                              const districts = DIVISION_DISTRICTS[div] || [];
                              setProfileForm({
                                ...profileForm,
                                division: div,
                                district: districts[0] || ""
                              });
                            }}
                          >
                            {BANGLADESH_DIVISIONS.map((div) => (
                              <option key={div} value={div}>{div}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="pf-district" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Bangladesh District</label>
                          <select
                            id="pf-district"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-orange-500 appearance-none font-bold cursor-pointer"
                            value={profileForm.district}
                            onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                          >
                            {(DIVISION_DISTRICTS[profileForm.division] || []).map((dst) => (
                              <option key={dst} value={dst}>{dst}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="pf-address" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Holding address / upazila / thana</label>
                        <textarea
                          id="pf-address"
                          required
                          rows={2}
                          className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-orange-500 font-medium"
                          value={profileForm.address}
                          onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                        />
                      </div>

                      <button
                        id="pf-save-btn"
                        type="submit"
                        className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs tracking-wider rounded-xl transition border-none shadow cursor-pointer uppercase"
                      >
                        SAVE DB ADDRESS BOOK
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                          <ClipboardList className="w-5 h-5 text-orange-500" />
                          <span>Standard User Purchase & Orders History Log</span>
                        </h3>
                        <span className="text-[10px] bg-emerald-50 text-emerald-600 font-black px-3 py-1 rounded-full uppercase">PERSISTENT</span>
                      </div>

                      {ordersHistory.length === 0 ? (
                        <div className="text-center py-12 border border-slate-100 border-dashed rounded-3xl bg-slate-50/50">
                          <ShoppingBag className="w-10 h-10 text-slate-350 mx-auto mb-2 animate-pulse" />
                          <h4 className="text-xs font-bold text-slate-600">No Orders Synchronized Yet</h4>
                          <p className="text-[10px] text-slate-400 max-w-xs mx-auto mt-1 leading-normal">
                            Try placing an order from your shopping bag inside checkout to see transactions updated automatically in real-time.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {ordersHistory.map((ord) => (
                            <div
                              key={ord.id}
                              className="p-4 rounded-2xl border border-slate-150 bg-slate-50/30 flex flex-col md:flex-row md:items-center justify-between gap-4 transition hover:bg-white"
                            >
                              <div className="space-y-1 text-left">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-extrabold text-slate-800">ID: {ord.id}</span>
                                  <span className="text-[9px] bg-slate-900 text-white font-mono px-2 py-0.5 rounded font-black">{new Date(ord.createdAt).toLocaleDateString()}</span>
                                </div>
                                <div className="text-[11px] text-slate-500 leading-relaxed font-sans">
                                  <span className="font-semibold text-slate-700">Shipping: </span>
                                  {ord.shippingAddress}, {ord.district}, {ord.division} Division
                                </div>
                                <div className="text-[10px] text-slate-400 leading-tight">
                                  Items: {ord.items.map((it: any) => `${it.title} (x${it.quantity})`).join(", ")}
                                </div>
                              </div>

                              <div className="flex md:flex-col items-end justify-between font-mono select-none">
                                <span className="text-sm font-black text-orange-650">৳{ord.payableAmount.toLocaleString()}</span>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  <span className="text-[10px] text-emerald-600 font-black tracking-wide uppercase">{ord.status || "Placed"}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>

            </div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

// Visual layout mocks bypass third-party package fetches
function AppleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.21.67-2.93 1.49-.62.69-1.16 1.84-1.01 2.96 1.12.09 2.27-.56 2.95-1.39z" />
    </svg>
  );
}

function PlayIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path d="M5 3.5c-.2 0-.4.1-.5.3l10.3 10.3 3.7-3.7L5.3 3.7c-.1-.1-.2-.2-.3-.2zm11 11.6L5.7 20.3c.1-.1.2-.2.3-.2l13.2-6.6a1.2 1.2 0 0 0 .5-1c0-.4-.2-.7-.5-1L5 3.8l11 11.3zM4 4.5v15c0 .3.2.5.5.5s.5-.2.5-.5v-15c0-.3-.2-.5-.5-.5s-.5.2-.5.5z" />
    </svg>
  );
}
