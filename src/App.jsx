import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { db, auth } from './firebase'; 
import { collection, onSnapshot, addDoc, deleteDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';

// Core UI Components
import Home from './pages/Home';
import Footer from './components/Footer';
import RoleGuard from './components/RoleGuard';
import AuthScreen from './pages/AuthScreen'; // Ensure AuthScreen is imported or wrapped properly via AuthPortal

// Dynamic Lazy Imports
const AuthPortal = lazy(() => import('./pages/AuthScreen'));
const Store = lazy(() => import('./pages/Store'));
const Marketplace = lazy(() => import('./pages/Marketplace'));
const Promotions = lazy(() => import('./pages/Promotions'));
const EscrowTracker = lazy(() => import('./pages/EscrowTracker'));
const CeoDashboard = lazy(() => import('./pages/CeoDashboard'));
const EscrowDashboard = lazy(() => import('./pages/EscrowDashboard'));

const EscrowProcessor = lazy(() => import('./pages/EscrowProcessor'));
const EscrowCheckout = lazy(() => import('./pages/EscrowCheckout'));
const CartSummaryPage = lazy(() => import('./pages/CartSummaryPage'));
const ProductCatalogForm = lazy(() => import('./pages/ProductCatalogForm'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'));
const DirectVendorListing = lazy(() => import('./pages/DirectVendorListing'));
const AdminActivityMonitor = lazy(() => import('./pages/AdminActivityMonitor'));

// CEO Email Fallbacks
const CEO_EMAILS = [
  'boldcassy2@gmail.com'
];

// Default / Offline Fallback Inventory
const FALLBACK_INVENTORY = [
  { id: 'fb-1', docId: 'fb-1', category: 'electronics', title: 'iPhone 8 Plus (64GB, Space Gray - UK Used)', price: 115000, location: 'Lagos', meta: '82% Battery Health | TouchID Ok', img: '📱', promotionSettings: { adPlacement: 'trending' } },
  { id: 'fb-2', docId: 'fb-2', category: 'electronics', title: 'iPhone 11 Pro (256GB, Midnight Green)', price: 295000, location: 'Abuja', meta: 'FaceID Active | TrueTone Ok', img: '📱', promotionSettings: { adPlacement: 'broadcast' } },
  { id: 'fb-3', docId: 'fb-3', category: 'electronics', title: 'MacBook Pro M2 (16GB RAM / 512GB SSD)', price: 1850000, location: 'Lagos', meta: 'UK Used | 100% Battery', img: '💻', promotionSettings: { adPlacement: 'broadcast' } },
  { id: 'fb-4', docId: 'fb-4', category: 'electronics', title: 'iPhone 13 Pro Max (128GB, Sierra Blue)', price: 540000, location: 'Lekki', meta: 'Factory Unlocked | 91% BH', img: '📱', promotionSettings: { adPlacement: 'trending' } },
  { id: 'fb-5', docId: 'fb-5', category: 'electronics', title: 'iPhone 12 (128GB, Product RED)', price: 340000, location: 'Ikeja', meta: 'Box Included | Flawless Screen', img: '📱', promotionSettings: { adPlacement: 'sidebar' } },
  { id: 'fb-6', docId: 'fb-6', category: 'fashion', title: 'Heavyweight Boxy Hoodie (Vintage Black)', price: 28000, location: 'Lagos', meta: 'Size: L, XL | Cotton', img: '👕', promotionSettings: { adPlacement: 'trending' } },
  { id: 'fb-7', docId: 'fb-7', category: 'automotive', title: 'Toyota Camry 2018 (Foreign Used SE)', price: 14500000, location: 'Abuja', meta: '42,000 km | Automatic', img: '🚗', promotionSettings: { adPlacement: null } }
];

// Initial Transactions Seed
const INITIAL_TRANSACTIONS = [
  { id: 'TX-8831', title: 'Heavyweight Boxy Hoodie (Vintage Black) (x1)', amount: 33500, status: 'Completed', date: '2026-06-04', hub: 'Lagos Hub', type: 'Fashion' },
  { id: 'TX-9022', title: 'MacBook Pro M2 (16GB RAM / 512GB SSD) (x1)', amount: 1873500, status: 'In Escrow Vault', date: '2026-06-05', hub: 'Lagos Hub', type: 'Electronics' }
];

export default function App() {
  // 1. Navigation & UI States
  const [currentPage, setCurrentPage] = useState('home');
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
  const [globalItems, setGlobalItems] = useState(FALLBACK_INVENTORY);
  const [loading, setLoading] = useState(false); // Set to false initially to prevent infinite loader locks
  const [globalTransactions, setGlobalTransactions] = useState(INITIAL_TRANSACTIONS);
  
  const [globalUsersList, setGlobalUsersList] = useState([
    { id: 'usr-1', name: 'Chukwu Store', role: 'USER', email: 'merchant@bold.ng', status: 'Active' },
    { id: 'usr-2', name: 'Abuja Admin Hub', role: 'STAFF', email: 'staff.abuja@bold.ng', status: 'Active' }
  ]);

  const [globalStaffActions, setGlobalStaffActions] = useState([
    { id: 'log-1', staff: 'Abuja Admin Hub', action: 'Approved Escrow Release #TX-8831', timestamp: '2026-06-04 14:22' }
  ]); 
  
  // Persist session state across reloads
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
      return parsed?.role ? parsed.role.toUpperCase() : 'USER';
    } catch (e) {
      return 'USER';
    }
  });

  const [userDepartment, setUserDepartment] = useState('general');

  const [merchantStore, setMerchantStore] = useState({
    name: 'Bold Enterprise',
    niche: 'Multi-Sector Commerce Node',
    status: 'Verified',
    location: 'Lagos, NG',
    whatsapp: '08000000000'
  });

  // Professional Telemetry Logger
  const logAppActivity = useCallback(async (user, actionType, details = {}) => {
    try {
      if (!db) return;
      await addDoc(collection(db, 'app_telemetry'), {
        userId: user?.uid || 'anonymous',
        email: user?.email || 'guest',
        action: actionType,
        details,
        timestamp: serverTimestamp(),
        clientLocalDateTime: new Date().toISOString()
      });
    } catch (error) {
      console.error("Telemetry Logging Error:", error);
    }
  }, []);

  // Track Page Views automatically
  useEffect(() => {
    logAppActivity(currentUser, 'PAGE_VIEW', { page: currentPage });
  }, [currentPage, currentUser, logAppActivity]);

  useEffect(() => {
    try {
      localStorage.setItem('bold_cart_items', JSON.stringify(cartItems));
    } catch (e) {}
  }, [cartItems]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsMobileMenuOpen(false);
  }, [currentPage]);

  // Auth Success Handler to link AuthScreen/AuthPortal data to App state
  const handleAuthSuccess = (userData) => {
    setCurrentUser(userData);
    if (userData?.role) {
      setUserRole(userData.role.toUpperCase());
    }
    try {
      localStorage.setItem('bold_ng_user', JSON.stringify(userData));
    } catch (e) {}
    logAppActivity(userData, 'USER_LOGIN_SUCCESS', { role: userData?.role });
  };

  const handleLogout = async () => {
    try {
      await logAppActivity(currentUser, 'USER_LOGOUT');
      if (auth) await signOut(auth);
      setCurrentUser(null);
      setUserRole('USER');
      setUserDepartment('general');
      localStorage.removeItem('bold_ng_user');
      setCurrentPage('home');
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const sortInventoryPriorities = (items) => {
    const getWeight = (placement) => {
      switch (placement) {
        case 'broadcast': return 3;
        case 'trending': return 2;
        case 'sidebar': return 1;
        default: return 0;
      }
    };

    return [...items].sort((a, b) => {
      const weightA = getWeight(a?.promotionSettings?.adPlacement);
      const weightB = getWeight(b?.promotionSettings?.adPlacement);
      if (weightB !== weightA) return weightB - weightA;
      return (b?.dateAdded ? new Date(b.dateAdded).getTime() : 0) - (a?.dateAdded ? new Date(a.dateAdded).getTime() : 0);
    });
  };

  // Real-time Inventory Firestore Sync
  useEffect(() => {
    let isMounted = true;
    
    const networkTimeoutGate = setTimeout(() => {
      if (isMounted) {
        setGlobalItems(FALLBACK_INVENTORY);
      }
    }, 2500);

    let unsubscribe = null;
    try {
      if (!db) {
        setGlobalItems(FALLBACK_INVENTORY);
        return;
      }

      const inventoryCollection = collection(db, 'inventory');
      unsubscribe = onSnapshot(inventoryCollection, 
        (snapshot) => {
          clearTimeout(networkTimeoutGate);
          if (!isMounted) return;

          let fetchedItems = snapshot.docs.map((docItem) => ({
            docId: docItem.id,
            id: docItem.id,
            ...docItem.data()
          }));

          if (fetchedItems.length === 0) fetchedItems = FALLBACK_INVENTORY;
          setGlobalItems(sortInventoryPriorities(fetchedItems));
        },
        () => {
          clearTimeout(networkTimeoutGate);
          if (isMounted) {
            setGlobalItems(FALLBACK_INVENTORY);
          }
        }
      );
    } catch (err) {
      clearTimeout(networkTimeoutGate);
      if (isMounted) {
        setGlobalItems(FALLBACK_INVENTORY);
      }
    }

    return () => {
      isMounted = false;
      clearTimeout(networkTimeoutGate);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleAddToCart = useCallback((product) => {
    logAppActivity(currentUser, 'ADD_TO_CART', {
      productId: product?.id || product?.docId,
      productTitle: product?.title,
      price: product?.price
    });

    setCartItems((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.id === product.id || item.docId === product.docId);
      if (existingIndex > -1) {
        return prevCart.map((item, idx) => 
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
  }, [currentUser, logAppActivity]);

  const totalCartCount = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [cartItems]);

  const handleTriggerCheckout = useCallback((itemContext) => {
    logAppActivity(currentUser, 'CHECKOUT_INITIATE', {
      item: itemContext?.title || 'Single Item Checkout',
      price: itemContext?.price || 0
    });
    setActiveTxPayload(itemContext ? { ...itemContext, quantity: itemContext.quantity || 1 } : null);
    setCurrentPage('escrow-checkout');
  }, [currentUser, logAppActivity]);

  const handleCancelCheckout = useCallback(() => {
    logAppActivity(currentUser, 'CHECKOUT_ABANDONMENT', {
      itemsCount: cartItems.length,
      activePayload: activeTxPayload ? activeTxPayload.title : null,
      reason: 'User cancelled or dropped off at checkout'
    });
    setActiveTxPayload(null);
    setCurrentPage(activeTxPayload ? 'marketplace' : 'cart');
  }, [currentUser, cartItems, activeTxPayload, logAppActivity]);

  const handleAddNewProduct = async (newProductPayload) => {
    const cloudPayload = {
      ...newProductPayload,
      merchantId: currentUser?.uid || 'anonymous',
      dateAdded: new Date().toISOString(),
      promotionSettings: newProductPayload?.promotionSettings || { adPlacement: null, dailyBudget: 0, campaignDays: 0 }
    };

    try {
      if (!db) throw new Error("Firestore not initialized");
      const firestorePromise = addDoc(collection(db, 'inventory'), cloudPayload);
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Sync Timeout')), 5000));
      await Promise.race([firestorePromise, timeoutPromise]);
      logAppActivity(currentUser, 'PRODUCT_LIST_SUCCESS', { title: cloudPayload.title });
    } catch (error) {
      logAppActivity(currentUser, 'PRODUCT_LIST_FAIL', { title: cloudPayload.title, error: error.message });
      const localId = `prod-${Date.now()}`;
      setGlobalItems((prev) => sortInventoryPriorities([{ ...cloudPayload, id: localId, docId: localId }, ...prev]));
    } finally {
      setCurrentPage('marketplace');
    }
  };

  const handleDeleteListing = async (listingId) => {
    try {
      if (db && listingId && !listingId.startsWith('fb-')) {
        await deleteDoc(doc(db, 'inventory', listingId));
      }
      setGlobalItems((prev) => prev.filter(item => item.id !== listingId && item.docId !== listingId));
      logAppActivity(currentUser, 'PRODUCT_DELETE', { listingId });
    } catch (error) {
      console.error("Error deleting listing:", error);
    }
  };

  const userListings = useMemo(() => {
    if (!currentUser) return [];
    if (userRole === 'CEO' || userRole === 'STAFF') return globalItems;
    return globalItems.filter(item => item.merchantId === currentUser.uid || item.merchantId === 'anonymous');
  }, [globalItems, currentUser, userRole]);

  const HEADER_NAV = [
    { id: 'home', label: '🏠 Home' },
    { id: 'marketplace', label: '🛒 Discover Stores' },
    { id: 'addproduct', label: '➕ Add Product' },
    { id: 'dashboard', label: currentUser && userRole !== 'USER' ? '📊 Dashboard' : '👤 My Account' },
    { id: 'promotions', label: '📈 Promotions' },
    { id: 'escrow', label: '🛡️ Escrow Vault' },
    { id: 'direct-post', label: '📢 Post Direct Ad' },
    { id: 'admin-monitor', label: '📡 Activity Monitor' },
  ];

  const renderDashboardByRole = () => {
    if (userRole === 'CEO') {
      return (
        <CeoDashboard 
          transactions={globalTransactions} 
          setTransactions={setGlobalTransactions} 
          items={globalItems}
          usersList={globalUsersList}
          staffLogs={globalStaffActions}
          userRole={userRole}
          onNavigate={setCurrentPage}
        />
      );
    }
    
    return (
      <CustomerDashboard 
        user={currentUser}
        orders={globalTransactions}
        userListings={userListings}
        setCurrentPage={setCurrentPage}
        onOpenProductUpload={() => setCurrentPage('addproduct')}
        onDeleteListing={handleDeleteListing}
      />
    );
  };

  const renderCurrentView = () => {
    switch (currentPage) {
      case 'home':
        return <Home setCurrentPage={setCurrentPage} />;
      case 'signup':
        return (
          <AuthScreen 
            initialMode="signin"
            setCurrentPage={setCurrentPage}
            onLoginSuccess={handleAuthSuccess}
            onRegisterSuccess={handleAuthSuccess}
          />
        );
      case 'dashboard':
      case 'store':
        return renderDashboardByRole();
      case 'promotions':
        return <Promotions uploadedItems={globalItems} onNavigate={setCurrentPage} />;
      case 'escrow':
        return <EscrowTracker transactions={globalTransactions} onNavigate={setCurrentPage} />;
      case 'direct-post':
        return (
          <DirectVendorListing 
            onAddListing={handleAddNewProduct} 
            onNavigate={setCurrentPage} 
          />
        );
      case 'admin-monitor':
        return (
          <RoleGuard userDepartment={userDepartment} allowedDepartments={['admin', 'finance', 'support']}>
            <AdminActivityMonitor staffLogs={globalStaffActions} usersList={globalUsersList} onNavigate={setCurrentPage} />
          </RoleGuard>
        );
      case 'ceo':
        return userRole === 'CEO' 
          ? (
              <CeoDashboard 
                transactions={globalTransactions} 
                setTransactions={setGlobalTransactions} 
                items={globalItems}
                usersList={globalUsersList}
                staffLogs={globalStaffActions}
                userRole={userRole}
                onNavigate={setCurrentPage}
              />
            )
          : <Home setCurrentPage={setCurrentPage} />;
      case 'marketplace':
        return (
          <Marketplace 
            setCurrentPage={setCurrentPage} 
            items={globalItems} 
            onTriggerCheckout={handleTriggerCheckout} 
            onAddToCart={handleAddToCart}
            cartItems={cartItems}
            onViewCart={() => setCurrentPage('cart')}
          />
        );
      case 'addproduct':
        return <ProductCatalogForm onAddProductComplete={handleAddNewProduct} setCurrentPage={setCurrentPage} />;
      case 'escrow-checkout':
        return (
          <EscrowCheckout
            cartItems={activeTxPayload ? [activeTxPayload] : (cartItems.length > 0 ? cartItems : [{ id: 'fallback-1', title: 'Verified Escrow Package', price: 105000, quantity: 1 }])}
            onCancel={handleCancelCheckout}
            onConfirmPayment={() => {
              const itemsToCheckOut = activeTxPayload ? [activeTxPayload] : cartItems;
              const orderTotal = itemsToCheckOut.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
              const firstItemTitle = itemsToCheckOut[0]?.title || 'Multi-Item Order';
              const formattedTitle = itemsToCheckOut.length > 1 
                ? `${firstItemTitle} (+${itemsToCheckOut.length - 1} more)` 
                : `${firstItemTitle} (x${itemsToCheckOut[0]?.quantity || 1})`;

              const newTransaction = {
                id: 'TX-' + Math.floor(1000 + Math.random() * 9000),
                title: formattedTitle,
                amount: orderTotal > 0 ? orderTotal : 105000,
                status: 'In Escrow Vault',
                date: new Date().toISOString().split('T')[0],
                hub: 'Lagos Hub',
                type: itemsToCheckOut[0]?.category || 'General Commerce'
              };

              logAppActivity(currentUser, 'CHECKOUT_SUCCESS', {
                transactionId: newTransaction.id,
                totalAmount: newTransaction.amount,
                itemsCount: itemsToCheckOut.length
              });

              setGlobalTransactions((prev) => [newTransaction, ...prev]);
              setActiveTxPayload(null);
              setCartItems([]);
              try {
                localStorage.removeItem('bold_cart_items');
                localStorage.removeItem('bold_cart');
              } catch (e) {}
              window.dispatchEvent(new Event('cartUpdated'));
              setCurrentPage('escrow');
            }}
            onNavigate={(page) => setCurrentPage(page || 'marketplace')}
          />
        );
      case 'cart':
        return (
          <CartSummaryPage 
            cartItems={cartItems} 
            setCartItems={setCartItems} 
            setCurrentPage={setCurrentPage} 
            setTransactions={setGlobalTransactions} 
            onProceedToEscrow={() => {
              logAppActivity(currentUser, 'PROCEED_CART_TO_CHECKOUT', { itemsCount: cartItems.length });
              setActiveTxPayload(null);
              setCurrentPage('escrow-checkout');
            }}
          />
        );
      default:
        return <Home setCurrentPage={setCurrentPage} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0B132B] text-white antialiased font-sans pb-12 selection:bg-[#FF5A00] selection:text-white flex flex-col justify-between">
      <div>
        <header className="bg-[#16223F] py-4 px-6 sticky top-0 z-50 shadow-2xl flex flex-col justify-between border-b-2 border-[#FF5A00]">
          <div className="flex justify-between items-center w-full">
            <div 
              className="flex items-center gap-3 cursor-pointer select-none group" 
              onClick={() => setCurrentPage('home')}
            >
              <div className="w-11 h-11 bg-[#FF5A00] rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(255,90,0,0.4)] group-hover:scale-105 transition-transform">
                <span className="text-white text-2xl font-black">B</span>
              </div>
              <span className="text-2xl font-black tracking-tighter uppercase">
                BOLD<span className="text-[#FF5A00]">.NG</span>
              </span>
            </div>

            {/* Mobile Hamburger Button */}
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => {
                  setActiveTxPayload(null);
                  setCurrentPage('cart');
                }}
                className="text-xs font-black px-3 py-2 rounded-xl bg-slate-900 text-slate-200 border border-slate-700 flex items-center gap-1.5"
              >
                🛒 {totalCartCount > 0 && <span className="bg-[#FF5A00] text-white text-[10px] px-1.5 py-0.5 rounded-full">{totalCartCount}</span>}
              </button>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="w-10 h-10 bg-slate-900 border border-slate-700 rounded-xl flex items-center justify-center text-white text-lg focus:outline-none"
                aria-label="Toggle Mobile Menu"
              >
                {isMobileMenuOpen ? '✕' : '☰'}
              </button>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex flex-wrap gap-2 justify-center items-center max-w-4xl">
              {HEADER_NAV.map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => {
                    setActiveTxPayload(null);
                    setCurrentPage(nav.id);
                  }}
                  className={`text-xs font-black px-3 py-2 rounded-xl border-none cursor-pointer transition-colors ${
                    currentPage === nav.id ? 'bg-[#FF5A00] text-white' : 'bg-slate-900/65 hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  {nav.label}
                </button>
              ))}

              {userRole === 'CEO' && (
                <button 
                  type="button" 
                  onClick={() => setCurrentPage('ceo')} 
                  className="text-xs font-black px-3 py-2 rounded-xl border-none cursor-pointer transition-colors bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.4)]"
                >
                  👑 CEO Portal ⚡
                </button>
              )}

              <button 
                type="button" 
                onClick={() => {
                  setActiveTxPayload(null);
                  setCurrentPage('cart');
                }} 
                className={`text-xs font-black px-4 py-2 rounded-xl border-none cursor-pointer flex items-center gap-2 transition-colors ${
                  currentPage === 'cart' ? 'bg-[#FF5A00] text-white' : 'bg-[#0B132B] hover:bg-slate-900 text-slate-200'
                }`}
              >
                🛒 Basket 
                {totalCartCount > 0 && (
                  <span className="bg-[#FF5A00] text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                    {totalCartCount}
                  </span>
                )}
              </button>

              {currentUser ? (
                <button 
                  type="button" 
                  onClick={handleLogout} 
                  className="text-xs font-black px-3 py-2 rounded-xl border border-red-500/40 text-red-400 bg-red-950/20 hover:bg-red-900/40 cursor-pointer transition-colors"
                >
                  🚪 Log Out
                </button>
              ) : (
                <button 
                  type="button" 
                  onClick={() => setCurrentPage('signup')} 
                  className={`text-xs font-black px-3 py-2 rounded-xl border border-slate-700 text-slate-300 bg-slate-900 hover:bg-slate-800 cursor-pointer transition-colors ${
                    currentPage === 'signup' ? 'bg-[#FF5A00] text-white border-transparent' : ''
                  }`}
                >
                  🔑 Login / Sign Up
                </button>
              )}
            </nav>
          </div>
        </header>

        {renderCurrentView()}
      </div>

      <Footer setCurrentPage={setCurrentPage} />
    </div>
  );
}