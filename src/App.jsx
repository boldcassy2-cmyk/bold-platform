import FestiveSeasonBanner from './components/FestiveSeasonBanner';
import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense, Component } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { db, auth } from './firebase';
import { collection, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, getDoc, query, where, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';

// Core UI Components
import Home from './pages/Home';
import Footer from './components/Footer';
import RoleGuard from './components/RoleGuard';
import GlobalSearch from './components/GlobalSearch';
import SellerDashboard from './pages/SellerDashboard';
import Storefront from './pages/Storefront';

// Dynamic Lazy Imports for Optimization
const AuthScreen = lazy(() => import('./pages/AuthScreen'));
const Marketplace = lazy(() => import('./pages/MarketplaceLayout'));
const EscrowTracker = lazy(() => import('./pages/EscrowTracker'));
const CeoDashboard = lazy(() => import('./pages/CeoDashboard'));
const EscrowCheckout = lazy(() => import('./pages/EscrowCheckout'));
const CartSummaryPage = lazy(() => import('./pages/CartSummaryPage'));
const AddProduct = lazy(() => import('./pages/AddProduct'));
const CustomerDashboard = lazy(() => import('./components/CustomerDashboard'));
const Promotions = lazy(() => import('./pages/Promotions'));
const AdminActivityMonitor = lazy(() => import('./pages/AdminActivityMonitor'));
const BuyerSellerChat = lazy(() => import('./pages/market/BuyerSellerChat'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const InfoPage = lazy(() => import('./pages/InfoPage'));
const Terms = lazy(() => import('./pages/Terms'));
const Blog = lazy(() => import('./pages/Blog'));

const PRIMARY_DOMAIN = 'https://thebold.com.ng';

function BrandLogo({ sizeClass = 'w-10 h-10 sm:w-11 sm:h-11', roundedClass = 'rounded-xl', showWordmark = false }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 select-none group">
      <img
        src="/bold-logo.png"
        alt="Bold.ng Logo"
        className={`${sizeClass} ${roundedClass} object-cover bg-[#04091E] border border-[#FF6B00]/40 shadow-sm group-hover:scale-105 transition-transform shrink-0`}
      />
      {showWordmark && (
        <span className="text-lg sm:text-2xl font-black tracking-tight uppercase">
          BOLD<span className="text-[#FF6B00]">.NG</span>
        </span>
      )}
    </div>
  );
}

class ViewErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, errorInfo) { console.error("View Render Error Caught:", error, errorInfo); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto my-12 sm:my-16 p-6 sm:p-8 bg-slate-900 border border-red-500/40 rounded-2xl text-center shadow-2xl mx-4">
          <div className="flex justify-center mb-4">
            <BrandLogo sizeClass="w-14 h-14" roundedClass="rounded-2xl" />
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white mb-2">Component Render Exception</h2>
          <p className="text-xs text-slate-400 mb-6 font-mono bg-slate-950 p-3 rounded-xl border border-slate-800 text-left overflow-x-auto">{this.state.error?.toString()}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
              className="min-h-[44px] px-5 py-2.5 bg-[#FF6B00] text-white font-black text-xs uppercase tracking-wider rounded-xl hover:bg-[#e55f00] transition-colors cursor-pointer"
            >
              Reload Application
            </button>
            <button
              type="button"
              onClick={() => { this.setState({ hasError: false, error: null }); this.props.onNavigate('home'); }}
              className="min-h-[44px] px-5 py-2.5 bg-slate-800 text-slate-200 font-black text-xs uppercase tracking-wider rounded-xl hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const CEO_EMAILS = ['boldcassy2@gmail.com'];
const VICE_CHAIRMAN_EMAILS = ['charleschiamaka18@gmail.com'];

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleGoBack = () => navigate(-1);
  const handleGoForward = () => navigate(1);

  const setCurrentPage = useCallback((pageId) => {
    const routeMap = {
      'home': '/',
      'blog': '/blog',
      'signup': '/signup',
      'dashboard': '/dashboard',
      'promotions': '/promotions',
      'escrow': '/escrow',
      'admin-monitor': '/admin-monitor',
      'ceo': '/ceo',
      'marketplace': '/marketplace',
      'addproduct': '/addproduct',
      'seller_dashboard': '/seller-dashboard',
      'escrow-checkout': '/escrow-checkout',
      'cart': '/cart',
      'footer-about': '/info/about',
      'footer-terms': '/terms',
      'footer-privacy': '/info/privacy',
      'academy': '/info/academy',
      'footer-academy': '/info/academy',
      'footer-press': '/info/press',
      'footer-policies': '/info/policies',
      'footer-brand': '/info/brand',
      'footer-advertise': '/info/advertise',
      'footer-affiliate': '/info/affiliate',
      'footer-escrow': '/info/escrow',
      'footer-cards': '/info/cards',
      'footer-wallet': '/info/wallet',
      'footer-currency': '/info/currency',
      'footer-shipping': '/info/shipping',
      'footer-returns': '/info/returns',
      'footer-support': '/info/support',
    };
    navigate(routeMap[pageId] || '/');
  }, [navigate]);

  const activeNavId = location.pathname === '/' ? 'home' : location.pathname.substring(1);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('bold_cart_items');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [activeTxPayload, setActiveTxPayload] = useState(null);
  const [globalItems, setGlobalItems] = useState([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifLastReadAt, setNotifLastReadAt] = useState(() => Number(localStorage.getItem('bold_notif_read_at') || 0));
  const [globalTransactions, setGlobalTransactions] = useState([]);
  const [globalUsersList, setGlobalUsersList] = useState([]);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('bold_ng_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });
  const [userRole, setUserRole] = useState(() => {
    try {
      const savedUser = localStorage.getItem('bold_ng_user');
      const parsed = savedUser ? JSON.parse(savedUser) : null;
      return parsed?.role ? parsed.role.toLowerCase() : 'solo';
    } catch (e) {
      return 'solo';
    }
  });
  const [userDepartment, setUserDepartment] = useState('general');

  const isCeo = Boolean(currentUser) && (userRole?.toLowerCase() === 'ceo' || CEO_EMAILS.includes(currentUser?.email?.toLowerCase()));
  const isViceChairman = Boolean(currentUser) && !isCeo && (userRole?.toLowerCase() === 'vice_chairman' || VICE_CHAIRMAN_EMAILS.includes(currentUser?.email?.toLowerCase()));
  const isExecutive = isCeo || isViceChairman;
  const isMerchantOrCeo = Boolean(currentUser) && (userRole?.toLowerCase() === 'merchant' || isCeo);
  const canSellOrList = Boolean(currentUser) && (isMerchantOrCeo || userRole?.toLowerCase() === 'solo');
  const activeSellerType = isMerchantOrCeo ? 'merchant' : 'solo';

  const logAppActivity = useCallback(async (user, actionType, details = {}) => {
    try {
      if (!db || !user?.uid) return;
      await addDoc(collection(db, 'app_telemetry'), {
        userId: user.uid,
        email: user.email || 'guest',
        action: actionType,
        details,
        timestamp: serverTimestamp(),
        clientLocalDateTime: new Date().toISOString()
      });
    } catch (error) {
      console.error("Telemetry Logging Error:", error);
    }
  }, []);

  // Dynamic Canonical Tag for Google Search Console Indexing
  useEffect(() => {
    const cleanPath = location.pathname === '/' ? '' : location.pathname.replace(/\/+$/, '');
    const canonicalUrl = `${PRIMARY_DOMAIN}${cleanPath}`;

    let link = document.querySelector("link[rel='canonical']");
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', canonicalUrl);
  }, [location.pathname]);

  useEffect(() => {
    if (!auth) return;
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let assignedRole = 'solo';
        let assignedDept = 'general';
        try {
          if (db) {
            const userDocRef = doc(db, 'users', firebaseUser.uid);
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
              assignedRole = userDocSnap.data().role || 'solo';
              assignedDept = userDocSnap.data().department || 'general';
            }
          }
        } catch (e) {
          console.warn("Could not fetch user role from Firestore", e);
        }

        if (CEO_EMAILS.includes(firebaseUser.email)) {
          assignedRole = 'CEO';
          assignedDept = 'admin';
        }
        const updatedUser = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || 'Bold Member',
          photoURL: firebaseUser.photoURL,
          role: assignedRole
        };

        setCurrentUser(updatedUser);
        setUserRole(assignedRole);
        setUserDepartment(assignedDept);
        try { localStorage.setItem('bold_ng_user', JSON.stringify(updatedUser)); } catch (e) {}
      } else {
        setCurrentUser(null);
        setUserRole('solo');
        setUserDepartment('general');
        try { localStorage.removeItem('bold_ng_user'); } catch (e) {}
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const refUid = params.get('ref');
    if (refUid && refUid.length > 5) {
      if (currentUser?.uid && refUid === currentUser.uid) return;
      const expiry = Date.now() + 7 * 24 * 60 * 60 * 1000;
      try {
        localStorage.setItem('bold_affiliate_ref', JSON.stringify({ uid: refUid, expiry }));
      } catch (e) {}
    }
  }, [location.search, currentUser?.uid]);

  useEffect(() => {
    if (currentUser?.uid) {
      logAppActivity(currentUser, 'PAGE_VIEW', { page: location.pathname });
    }
  }, [location.pathname, currentUser, logAppActivity]);

  useEffect(() => { try { localStorage.setItem('bold_cart_items', JSON.stringify(cartItems)); } catch (e) {} }, [cartItems]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); setIsMobileMenuOpen(false); }, [location.pathname]);

  const handleAuthSuccess = (userData) => {
    setCurrentUser(userData);
    setUserRole(userData.role);
    if (CEO_EMAILS.includes(userData.email) || userData.role?.toLowerCase() === 'ceo') {
      setUserDepartment('admin');
    }
    try { localStorage.setItem('bold_ng_user', JSON.stringify(userData)); } catch (e) {}
    logAppActivity(userData, 'USER_LOGIN_SUCCESS', { role: userData.role });
    setCurrentPage('dashboard');
  };

  const handleLogout = async () => {
    try {
      if (auth && auth.currentUser) {
        await signOut(auth);
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setCurrentUser(null);
      setUserRole('solo');
      setUserDepartment('general');
      setGlobalTransactions([]);
      setGlobalUsersList([]);
      setActiveTxPayload(null);
      setIsMobileMenuOpen(false);
      try {
        localStorage.removeItem('bold_ng_user');
      } catch (e) {}
      navigate('/', { replace: true });
    }
  };

  const sortInventoryPriorities = (items) => {
    const nowMs = Date.now();
    const rotationBucket = Math.floor(nowMs / (15 * 60 * 1000));

    const getRotationScore = (id) => {
      const str = `${id || ''}-${rotationBucket}`;
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
      }
      return Math.abs(hash);
    };

    const getWeight = (item) => {
      if (!item) return 0;
      if (item.status === 'sold' || item.status === 'inactive' || item.inStock === false || item.stock === 0) {
        return 0;
      }
      const promo = item.promotionSettings;
      if (!promo || promo.active === false) return 0;
      if (promo.expiresAt && new Date(promo.expiresAt).getTime() < nowMs) return 0;
      switch (promo.adPlacement) {
        case 'broadcast': return 3;
        case 'trending': return 2;
        case 'sidebar': return 1;
        default: return 0;
      }
    };

    return [...items].sort((a, b) => {
      const weightA = getWeight(a);
      const weightB = getWeight(b);
      if (weightB !== weightA) return weightB - weightA;
      if (weightA > 0 && weightB > 0) {
        return getRotationScore(a?.id || a?.docId) - getRotationScore(b?.id || b?.docId);
      }
      const timeA = a?.createdAt?.seconds || (a?.dateAdded ? new Date(a.dateAdded).getTime() / 1000 : 0);
      const timeB = b?.createdAt?.seconds || (b?.dateAdded ? new Date(b.dateAdded).getTime() / 1000 : 0);
      return timeB - timeA;
    });
  };

  useEffect(() => {
    if (!db) return;
    const unsubscribe = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const fetchedItems = snapshot.docs.map((docItem) => ({
          docId: docItem.id,
          id: docItem.id,
          ...docItem.data()
        }));
        setGlobalItems(sortInventoryPriorities(fetchedItems));
      },
      (err) => console.error("Products listener error:", err)
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!db || !currentUser?.uid) {
      setGlobalTransactions([]);
      return;
    }

    const sortTx = (list) =>
      [...list].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

    if (isExecutive) {
      const unsubAll = onSnapshot(
        collection(db, 'transactions'),
        (snap) => {
          const allTx = snap.docs.map((d) => ({ docId: d.id, id: d.data().txRef || d.id, ...d.data() }));
          setGlobalTransactions(sortTx(allTx));
        },
        (err) => console.error("CEO transactions listener error:", err)
      );
      return () => unsubAll();
    }

    const buyerMap = new Map();
    const merchantMap = new Map();
    const affiliateMap = new Map();
    const syncMerged = () => {
      const combined = new Map([...buyerMap, ...merchantMap, ...affiliateMap]);
      setGlobalTransactions(sortTx(Array.from(combined.values())));
    };

    const qBuyer = query(collection(db, 'transactions'), where('buyerId', '==', currentUser.uid));
    const qMerchant = query(collection(db, 'transactions'), where('merchantId', '==', currentUser.uid));
    const qAffiliate = query(collection(db, 'transactions'), where('affiliateId', '==', currentUser.uid));

    const unsubBuyer = onSnapshot(qBuyer, (snap) => {
      buyerMap.clear();
      snap.docs.forEach((d) => buyerMap.set(d.id, { docId: d.id, id: d.data().txRef || d.id, ...d.data() }));
      syncMerged();
    }, (err) => console.error("Buyer transactions listener error:", err));

    const unsubMerchant = onSnapshot(qMerchant, (snap) => {
      merchantMap.clear();
      snap.docs.forEach((d) => merchantMap.set(d.id, { docId: d.id, id: d.data().txRef || d.id, ...d.data() }));
      syncMerged();
    }, (err) => console.error("Merchant transactions listener error:", err));

    const unsubAffiliate = onSnapshot(qAffiliate, (snap) => {
      affiliateMap.clear();
      snap.docs.forEach((d) => affiliateMap.set(d.id, { docId: d.id, id: d.data().txRef || d.id, ...d.data() }));
      syncMerged();
    }, (err) => console.error("Affiliate transactions listener error:", err));

    return () => {
      unsubBuyer();
      unsubMerchant();
      unsubAffiliate();
    };
  }, [currentUser?.uid, isExecutive]);

  useEffect(() => {
    if (!db || !isExecutive) {
      setGlobalUsersList([]);
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const users = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.displayName || data.businessName || data.email || 'Bold Member',
            email: data.email || 'No email',
            role: data.role || 'solo',
            status: data.status || 'Active'
          };
        });
        setGlobalUsersList(users);
      },
      (err) => console.error("Users listener error:", err)
    );
    return () => unsubscribe();
  }, [isExecutive]);

  const handleAddToCart = useCallback((product) => {
    logAppActivity(currentUser, 'ADD_TO_CART', {
      productId: product?.id || product?.docId,
      productTitle: product?.title,
      price: product?.price
    });
    setCartItems((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.id === product.id || item.docId === product.docId);
      if (existingIndex > -1) {
        return prevCart.map((item, idx) => idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
  }, [currentUser, logAppActivity]);

  const totalCartCount = useMemo(() => cartItems.reduce((sum, item) => sum + item.quantity, 0), [cartItems]);

  const handleTriggerCheckout = useCallback((itemContext) => {
    logAppActivity(currentUser, 'CHECKOUT_INITIATE', {
      item: itemContext?.title || 'Single Item Checkout',
      price: itemContext?.price || 0
    });
    setActiveTxPayload(itemContext ? { ...itemContext, quantity: itemContext.quantity || 1 } : null);
    setCurrentPage('escrow-checkout');
  }, [currentUser, logAppActivity, setCurrentPage]);

  const handleCancelCheckout = useCallback(() => {
    logAppActivity(currentUser, 'CHECKOUT_ABANDONMENT', {
      itemsCount: cartItems.length,
      activePayload: activeTxPayload ? activeTxPayload.title : null,
      reason: 'User cancelled or dropped off at checkout'
    });
    setActiveTxPayload(null);
    setCurrentPage(activeTxPayload ? 'marketplace' : 'cart');
  }, [currentUser, cartItems, activeTxPayload, logAppActivity, setCurrentPage]);

  const handleDeleteListing = async (listingId) => {
    if (!currentUser) return;
    try {
      if (db && listingId) {
        await deleteDoc(doc(db, 'products', listingId));
      }
      logAppActivity(currentUser, 'PRODUCT_DELETE', { listingId });
    } catch (error) {
      console.error("Error deleting listing:", error);
    }
  };

  const userListings = useMemo(() => {
    if (!currentUser) return [];
    if (isExecutive || userRole === 'STAFF') return globalItems;
    return globalItems.filter(
      (item) => item.merchantId === currentUser.uid || item.ownerUid === currentUser.uid || item.sellerId === currentUser.uid
    );
  }, [globalItems, currentUser, isExecutive, userRole]);

  let HEADER_NAV = [
    { id: 'home', label: 'Home' },
    { id: 'marketplace', label: 'Discover Stores' },
    { id: 'blog', label: 'Blog' },
  ];

  if (currentUser) {
    if (canSellOrList) {
      HEADER_NAV.push(
        { id: 'addproduct', label: 'Add Product' },
        { id: 'seller_dashboard', label: 'My Shop' }
      );
    }

    if (isMerchantOrCeo) {
      HEADER_NAV.push({ id: 'escrow', label: 'Escrow Vault' });
    }

    HEADER_NAV.push({
      id: 'dashboard',
      label: isMerchantOrCeo ? 'Dashboard' : 'My Account'
    });
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0B132B] text-white antialiased font-sans pb-10 selection:bg-[#FF6B00] selection:text-white flex flex-col justify-between">
      <div>
        {location.pathname !== '/escrow-checkout' && (
          <>
          <FestiveSeasonBanner
            onExploreDeals={() => setCurrentPage('discover')}
            onListItem={() => setCurrentPage('sell')}
          />
          <header className="bg-[#0B132B] py-2.5 sm:py-3 px-4 sticky top-0 z-50 border-b border-white/10">
            <div className="max-w-6xl mx-auto flex flex-col gap-2.5">
              <div className="flex justify-between items-center w-full gap-3">
                {/* Brand Logo */}
                <div className="cursor-pointer shrink-0" onClick={() => setCurrentPage('home')}>
                  <BrandLogo sizeClass="w-8 h-8 sm:w-9 sm:h-9" roundedClass="rounded-lg" showWordmark={true} />
                </div>

                {/* Global Search (Only on secondary pages to avoid duplicate search bars on Home & Marketplace) */}
                {location.pathname !== '/' && location.pathname !== '/marketplace' && (
                  <div className="hidden md:flex flex-1 max-w-md mx-3">
                    <GlobalSearch items={globalItems} />
                  </div>
                )}

                {/* Mobile Actions */}
                <div className="flex items-center gap-2 lg:hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => { setActiveTxPayload(null); setCurrentPage('cart'); }}
                    className="min-h-[38px] text-xs font-bold px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <span>Basket</span>
                    {totalCartCount > 0 && (
                      <span className="bg-[#FF5A00] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                        {totalCartCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="min-h-[38px] px-3.5 py-1.5 bg-[#FF5A00] hover:bg-[#e05000] rounded-full flex items-center justify-center text-white text-xs font-bold focus:outline-none transition cursor-pointer"
                    aria-label="Toggle Mobile Menu"
                  >
                    {isMobileMenuOpen ? 'Close' : 'Menu'}
                  </button>
                </div>

                {/* Desktop Navigation */}
                <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5">
                  {HEADER_NAV.map((nav) => {
                    const isActive =
                      activeNavId === nav.id ||
                      (nav.id === 'seller_dashboard' && location.pathname === '/seller-dashboard');
                    return (
                      <button
                        key={nav.id}
                        type="button"
                        onClick={() => { setActiveTxPayload(null); setCurrentPage(nav.id); }}
                        className={`text-xs font-semibold px-3 py-2 rounded-full cursor-pointer transition-colors border-none ${
                          isActive
                            ? 'bg-white/15 text-white font-bold'
                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {nav.label}
                      </button>
                    );
                  })}

                  {isExecutive && (
                    <button
                      type="button"
                      onClick={() => setCurrentPage('ceo')}
                      className="text-xs font-bold px-3 py-1.5 rounded-full border-none cursor-pointer transition-colors bg-amber-400 hover:bg-amber-300 text-[#0B132B]"
                    >
                      CEO
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => { setActiveTxPayload(null); setCurrentPage('cart'); }}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-full cursor-pointer flex items-center gap-1.5 transition-colors border-none ${
                      activeNavId === 'cart'
                        ? 'bg-[#FF5A00] text-white font-bold'
                        : 'bg-white/10 hover:bg-white/15 text-slate-200'
                    }`}
                  >
                    <span>Basket</span>
                    {totalCartCount > 0 && (
                      <span className="bg-[#FF5A00] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                        {totalCartCount}
                      </span>
                    )}
                  </button>

                  {currentUser ? (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-xs font-semibold px-3 py-1.5 rounded-full text-red-300 hover:bg-red-500/20 cursor-pointer transition-colors ml-1"
                    >
                      Log Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCurrentPage('signup')}
                      className="text-xs font-bold px-4 py-1.5 rounded-full bg-[#FF5A00] hover:bg-[#e05000] text-white cursor-pointer transition-colors ml-1"
                    >Login / Sign Up</button>
                  )}
                
                  {/* Live Notification Bell (Messages & Order Updates) */}
                  {currentUser && (() => {
                    const myNotifs = (globalTransactions || [])
                      .filter((t) =>
                        t.buyerUid === currentUser.uid ||
                        t.buyerEmail === currentUser.email ||
                        t.sellerUid === currentUser.uid ||
                        t.sellerId === currentUser.uid
                      )
                      .slice(0, 6)
                      .map((t) => ({
                        id: t.docId || t.id,
                        title: t.title || 'Escrow Order Update',
                        body: `Status: ${t.status || 'Active'} • ₦${Number(t.amount || t.price || 0).toLocaleString()}`,
                        timeMs: t.updatedAt?.seconds ? t.updatedAt.seconds * 1000 : (t.createdAt?.seconds ? t.createdAt.seconds * 1000 : Date.now()),
                        target: 'escrow',
                      }));
                    const unreadCount = myNotifs.filter((n) => n.timeMs > notifLastReadAt).length;

                    return (
                      <div id="bold_notif_bell" className="relative ml-1">
                        <button
                          type="button"
                          onClick={() => {
                            const next = !showNotifMenu;
                            setShowNotifMenu(next);
                            if (next) {
                              const now = Date.now();
                              setNotifLastReadAt(now);
                              localStorage.setItem('bold_notif_read_at', String(now));
                            }
                          }}
                          title="Notifications & Messages"
                          className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                          </svg>
                          {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF5A00] text-white text-[10px] font-black flex items-center justify-center">
                              {unreadCount}
                            </span>
                          )}
                        </button>

                        {showNotifMenu && (
                          <div className="absolute right-0 mt-2 w-80 bg-[#0D152D] border border-white/10 rounded-2xl shadow-2xl p-3 z-50 space-y-2">
                            <div className="flex items-center justify-between pb-2 border-b border-white/10">
                              <span className="text-xs font-black uppercase tracking-wider text-white">Notifications</span>
                              <button
                                type="button"
                                onClick={() => { setShowNotifMenu(false); setCurrentPage('messages'); }}
                                className="text-[11px] font-bold text-[#FF5A00] hover:underline cursor-pointer"
                              >
                                Open Messages &rarr;
                              </button>
                            </div>
                            {myNotifs.length === 0 ? (
                              <p className="text-xs text-slate-400 py-4 text-center">
                                No new alerts yet. Order updates &amp; buyer reactions appear here.
                              </p>
                            ) : (
                              <div className="max-h-64 overflow-y-auto space-y-1.5">
                                {myNotifs.map((n) => (
                                  <button
                                    key={n.id}
                                    type="button"
                                    onClick={() => { setShowNotifMenu(false); setCurrentPage(n.target); }}
                                    className="w-full text-left p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 transition-colors cursor-pointer"
                                  >
                                    <div className="text-xs font-bold text-white truncate">{n.title}</div>
                                    <div className="text-[11px] text-slate-400 mt-0.5">{n.body}</div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </nav>
              </div>

              {location.pathname !== '/' && location.pathname !== '/marketplace' && (
                <div className="md:hidden w-full">
                  <GlobalSearch items={globalItems} />
                </div>
              )}

              {isMobileMenuOpen && (
                <div className="lg:hidden pt-3 pb-1 border-t border-slate-700/70 flex flex-col gap-2">
                  {HEADER_NAV.map((nav) => (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => { setActiveTxPayload(null); setCurrentPage(nav.id); setIsMobileMenuOpen(false); }}
                      className={`min-h-[44px] w-full text-left text-xs font-black uppercase tracking-wide px-4 py-3 rounded-xl border transition cursor-pointer ${
                        activeNavId === nav.id || (nav.id === 'seller_dashboard' && location.pathname === '/seller-dashboard')
                          ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                          : 'bg-[#0B132B] text-slate-200 border-slate-800 hover:bg-slate-900'
                      }`}
                    >
                      {nav.label}
                    </button>
                  ))}

                  {isExecutive && (
                    <button
                      type="button"
                      onClick={() => { setCurrentPage('ceo'); setIsMobileMenuOpen(false); }}
                      className="min-h-[44px] w-full text-left text-xs font-black uppercase tracking-wide px-4 py-3 rounded-xl bg-amber-500 text-slate-950 border-none cursor-pointer"
                    >
                      CEO Portal
                    </button>
                  )}

                  {currentUser ? (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="min-h-[44px] w-full text-left text-xs font-black uppercase tracking-wide px-4 py-3 rounded-xl border border-red-500/50 text-red-300 bg-red-950/30 hover:bg-red-900/50 cursor-pointer"
                    >
                      Log Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setCurrentPage('signup'); setIsMobileMenuOpen(false); }}
                      className="min-h-[44px] w-full text-left text-xs font-black uppercase tracking-wide px-4 py-3 rounded-xl border border-slate-700 text-white bg-[#0B132B] hover:bg-slate-900 cursor-pointer"
                    >
                      Login / Sign Up
                    </button>
                  )}
                </div>
              )}
            </div>
          </header>
          </>
        )}

        <ViewErrorBoundary onNavigate={setCurrentPage}>
          <Suspense
            fallback={
              <div className="py-24 px-4 flex flex-col items-center justify-center gap-3 text-slate-300 text-sm font-bold animate-pulse">
                <BrandLogo sizeClass="w-12 h-12" roundedClass="rounded-xl" />
                <span>Loading Bold.ng Workspace...</span>
              </div>
            }
          >
            <Routes>
              {/* PUBLIC ROUTES */}
              <Route path="/" element={<Home setCurrentPage={setCurrentPage} />} />
              <Route path="/signup" element={<AuthScreen key="signup" initialMode="signup" setCurrentPage={setCurrentPage} onLoginSuccess={handleAuthSuccess} onRegisterSuccess={handleAuthSuccess} />} />
              <Route path="/login" element={<AuthScreen key="login" initialMode="signin" setCurrentPage={setCurrentPage} onLoginSuccess={handleAuthSuccess} onRegisterSuccess={handleAuthSuccess} />} />
              <Route path="/marketplace" element={<Marketplace setCurrentPage={setCurrentPage} items={globalItems} onTriggerCheckout={handleTriggerCheckout} onAddToCart={handleAddToCart} cartItems={cartItems} onViewCart={() => setCurrentPage('cart')} />} />
              <Route path="/product/:id" element={<ProductDetails items={globalItems} onAddToCart={handleAddToCart} onTriggerCheckout={handleTriggerCheckout} currentUser={currentUser} />} />
              <Route path="/cart" element={<CartSummaryPage cartItems={cartItems} setCartItems={setCartItems} setCurrentPage={setCurrentPage} setTransactions={setGlobalTransactions} onProceedToEscrow={() => { logAppActivity(currentUser, 'PROCEED_CART_TO_CHECKOUT', { itemsCount: cartItems.length }); setActiveTxPayload(null); setCurrentPage('escrow-checkout'); }} />} />
              <Route path="/info/:slug" element={<InfoPage setCurrentPage={setCurrentPage} />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<Blog />} />
              <Route path="/press" element={<Blog key="press" />} />
          <Route path="/store/:slug" element={<Storefront items={globalItems} mode="merchant" />} />
          <Route path="/seller/:slug" element={<Storefront items={globalItems} mode="solo" />} />

              {/* PROTECTED ACCOUNT & SELLER ROUTES (LOGIN REQUIRED) */}
              <Route
                path="/dashboard"
                element={
                  !currentUser ? (
                    <Navigate to="/login" replace />
                  ) : isExecutive ? (
                    <CeoDashboard transactions={globalTransactions} items={globalItems} usersList={globalUsersList} userRole={userRole} onNavigate={setCurrentPage} />
                  ) : (
                    <CustomerDashboard user={currentUser} role={userRole} orders={globalTransactions} userListings={userListings} setCurrentPage={setCurrentPage} onOpenProductUpload={() => setCurrentPage('addproduct')} onDeleteListing={handleDeleteListing} />
                  )
                }
              />
              <Route
                path="/addproduct"
                element={
                  canSellOrList ? (
                    <AddProduct
                      setCurrentPage={setCurrentPage}
                      currentUser={currentUser}
                      userRole={userRole}
                      defaultSellerType={activeSellerType}
                    />
                  ) : (
                    <Navigate to="/signup" replace />
                  )
                }
              />
              <Route
                path="/seller-dashboard"
                element={currentUser ? <SellerDashboard /> : <Navigate to="/signup" replace />}
              />
              <Route
                path="/promotions"
                element={currentUser ? <Promotions uploadedItems={userListings} currentUser={currentUser} onNavigate={setCurrentPage} /> : <Navigate to="/signup" replace />}
              />
              <Route
                path="/escrow"
                element={currentUser ? <EscrowTracker
                  transactions={isExecutive ? globalTransactions : globalTransactions.filter((t) => t.buyerUid === currentUser?.uid || t.buyerId === currentUser?.uid || t.buyerEmail === currentUser?.email || t.sellerUid === currentUser?.uid || t.merchantId === currentUser?.uid)}
                  onNavigate={setCurrentPage}
                  onUpdateStatus={async (txId, newStatus) => {
                    try {
                      const match = globalTransactions.find((t) => t.id === txId || t.docId === txId);
                      const targetDocId = match?.docId || txId;
                      await updateDoc(doc(db, 'transactions', targetDocId), {
                        status: newStatus,
                        updatedAt: new Date().toISOString()
                      });
                    } catch (err) {
                      console.error('Failed to update escrow status:', err);
                      alert('Failed to update escrow status: ' + err.message);
                    }
                  }}
                /> : <Navigate to="/signup" replace />}
              />
              <Route
                path="/admin-monitor"
                element={
                  !currentUser ? (
                    <Navigate to="/login" replace />
                  ) : isExecutive ? (
                    <AdminActivityMonitor onNavigate={setCurrentPage} />
                  ) : (
                    <RoleGuard userDepartment={userDepartment} allowedDepartments={['admin', 'finance', 'support']}>
                      <AdminActivityMonitor onNavigate={setCurrentPage} />
                    </RoleGuard>
                  )
                }
              />
              <Route
                path="/ceo"
                element={isExecutive ? <CeoDashboard transactions={globalTransactions} items={globalItems} usersList={globalUsersList} userRole={isViceChairman ? "VICE_CHAIRMAN" : userRole} isCeo={isCeo} isViceChairman={isViceChairman} onNavigate={setCurrentPage} /> : <Navigate to="/" replace />}
              />
              <Route
                path="/chat/:sellerId"
                element={currentUser ? <BuyerSellerChat allItems={globalItems} /> : <Navigate to="/signup" replace />}
              />
              <Route path="/escrow-checkout" element={
                <EscrowCheckout
                  cartItems={activeTxPayload ? [activeTxPayload] : cartItems}
                  onCancel={handleCancelCheckout}
                  onConfirmPayment={async (paymentData) => {
                    if (!auth.currentUser) {
                      alert('Please log in to complete an Escrow order.');
                      setCurrentPage('signup');
                      return;
                    }
                    const itemsToCheckOut = activeTxPayload ? [activeTxPayload] : cartItems;
                    if (itemsToCheckOut.length === 0) {
                      setCurrentPage('marketplace');
                      return;
                    }
                    const orderTotal = itemsToCheckOut.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
                    const firstItem = itemsToCheckOut[0];
                    const formattedTitle = itemsToCheckOut.length > 1
                      ? `${firstItem.title} (+${itemsToCheckOut.length - 1} more)`
                      : `${firstItem.title} (x${firstItem.quantity || 1})`;

                    let affiliateId = null;
                    try {
                      const savedRef = JSON.parse(localStorage.getItem('bold_affiliate_ref') || 'null');
                      if (savedRef?.uid && savedRef.expiry > Date.now() && savedRef.uid !== auth.currentUser.uid && savedRef.uid !== (firstItem.merchantId || firstItem.sellerId)) {
                        affiliateId = savedRef.uid;
                      }
                    } catch (e) {}

                    const commissionRate = Number(firstItem.affiliateCommission || 0);
                    const affiliateEarnings = affiliateId && commissionRate > 0 ? Math.round((orderTotal * commissionRate) / 100) : 0;
                    const boldCommissionRate = Number(paymentData?.commissionRate ?? 0.05);
                    const boldCommission = Number(paymentData?.boldCommission ?? Math.round(orderTotal * boldCommissionRate));
                    const merchantNetPayout = Math.max(0, orderTotal - boldCommission - affiliateEarnings);
                    const txRef = paymentData?.id || ('TX-' + Math.floor(100000 + Math.random() * 900000));
                    const newTransaction = {
                      txRef,
                      paystackReference: paymentData?.id || txRef,
                      title: formattedTitle,
                      amount: orderTotal,
                      grossAmount: orderTotal,
                      boldCommissionRate,
                      boldCommission,
                      merchantNetPayout,
                      payoutStatus: 'Held in Escrow',
                      status: 'In Escrow Vault',
                      deliveryDetails: paymentData?.deliveryDetails || null,
                      date: new Date().toISOString().split('T')[0],
                      hub: firstItem.location || 'Lagos Hub',
                      type: firstItem.category || 'General Commerce',
                      buyerId: auth.currentUser.uid,
                      buyerEmail: auth.currentUser.email || 'unknown',
                      merchantId: firstItem.merchantId || firstItem.sellerId || 'unknown',
                      affiliateId: affiliateId || null,
                      affiliateCommissionRate: affiliateId ? commissionRate : 0,
                      affiliateEarnings,
                      affiliatePayoutStatus: affiliateEarnings > 0 ? 'Pending Escrow' : 'None',
                      createdAt: serverTimestamp()
                    };

                    try {
                      await addDoc(collection(db, 'transactions'), newTransaction);
                      logAppActivity(currentUser, 'CHECKOUT_SUCCESS', { transactionId: txRef, totalAmount: orderTotal, itemsCount: itemsToCheckOut.length, affiliateId: affiliateId || null, affiliateEarnings });
                    } catch (err) {
                      console.error('Error saving escrow transaction:', err);
                      alert('Payment recorded locally, but failed to sync to Firestore: ' + err.message);
                    }

                    setActiveTxPayload(null);
                    setCartItems([]);
                    try {
                      localStorage.removeItem('bold_cart_items');
                      localStorage.removeItem('bold_cart');
                    } catch (e) {}
                    window.dispatchEvent(new Event('cartUpdated'));
                    setCurrentPage(isMerchantOrCeo ? 'escrow' : 'dashboard');
                  }}
                  onNavigate={(page) => setCurrentPage(page || 'marketplace')}
                />
              } />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ViewErrorBoundary>
      </div>

      {location.pathname !== '/escrow-checkout' && (
        <Footer setCurrentPage={setCurrentPage} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}