import AdFlyerButton from '../components/AdFlyerButton';
import SellerKycVerification from '../components/SellerKycVerification';
import UnreadMessagesBadge from '../components/UnreadMessagesBadge';
import SellerMessagesInbox from '../components/SellerMessagesInbox';
import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, deleteDoc, doc, updateDoc, setDoc, getDoc, onSnapshot } from 'firebase/firestore';
import { Package, Trash2, Edit3, MessageSquare, Phone, MapPin, Store, Save, CheckCircle2, X, ShieldCheck, Lock , Copy, ExternalLink } from 'lucide-react';
import MerchantBankVerification from '../components/MerchantBankVerification';

export default function SellerDashboard() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' or 'settings'
  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  const [copiedStoreLink, setCopiedStoreLink] = useState(false);
  const [merchantOrders, setMerchantOrders] = useState([]);
  const [shippingId, setShippingId] = useState(null);
  const [shippingNotes, setShippingNotes] = useState({});

  const handleMarkAsShipped = async (tx) => {
    const targetDocId = tx.docId || tx.id;
    if (!targetDocId) return;
    if (!window.confirm(`Mark "${tx.title || targetDocId}" as Shipped?`)) return;

    setShippingId(targetDocId);
    try {
      await updateDoc(doc(db, 'transactions', targetDocId), {
        status: 'Shipped',
        shippingInfo: (shippingNotes[targetDocId] || '').trim(),
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error marking order as shipped:', err);
      alert('Failed to mark as shipped: ' + err.message);
    } finally {
      setShippingId(null);
    }
  };

  useEffect(() => {
    if (!currentUser?.uid) return;
    const q = query(collection(db, 'transactions'), where('merchantId', '==', currentUser.uid));
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({ docId: d.id, ...d.data() }));
      rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      setMerchantOrders(rows);
    }, (err) => {
      console.error('Error loading merchant orders:', err);
    });
    return () => unsub();
  }, [currentUser?.uid]);

  const getMyStoreUrl = () => {
    const isMerchant = listings.some((item) => item.sellerType === 'merchant' || Boolean(item.merchantId));
    const rawName = (listings[0]?.storeSlug || listings[0]?.sellerName || currentUser?.displayName || '').trim();
    const slug = rawName
      ? rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      : (currentUser?.uid || '');
    const prefix = isMerchant ? 'store' : 'seller';
    return `${window.location.origin}/${prefix}/${slug || currentUser?.uid || ''}`;
  };

  const handleCopyMyStoreLink = async () => {
    const url = getMyStoreUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedStoreLink(true);
      setTimeout(() => setCopiedStoreLink(false), 2500);
    } catch {
      alert('Copy your store link: ' + url);
    }
  };

  // Edit Listing Modal State
  // Edit Listing Modal State
  const [editingItem, setEditingItem] = useState(null);

  // Sponsored Ad Campaign Modal State
  const AD_PRICING = {
    ad: { 3: 1500, 7: 3000, 14: 5500, 30: 10000 },
    sponsored: { 3: 3000, 7: 6000, 14: 11000, 30: 20000 }
  };
  const [adModalItem, setAdModalItem] = useState(null);
  const [perfModalItem, setPerfModalItem] = useState(null);
  const [submittingAd, setSubmittingAd] = useState(false);
  const [adForm, setAdForm] = useState({
    adType: 'ad',
    durationDays: 7,
    targetLocation: 'All Nigeria',
    senderName: '',
    paymentRef: ''
  });

  const openAdModal = (item, defaultType = 'ad') => {
    setAdModalItem(item);
    setAdForm({
      adType: defaultType,
      durationDays: 7,
      targetLocation: 'All Nigeria',
      senderName: '',
      paymentRef: ''
    });
  };

  const handlePaystackAdPayment = () => {
    if (!adModalItem) return;
    const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
    if (!publicKey) {
      alert('Paystack is not configured yet. Please use the Moniepoint Bank Transfer option below.');
      return;
    }
    if (typeof window.PaystackPop !== 'function') {
      alert('Paystack checkout script is still loading. Please try again in a second.');
      return;
    }

    const amountNaira = AD_PRICING[adForm.adType][adForm.durationDays] || 3000;
    const popup = new window.PaystackPop();

    popup.newTransaction({
      key: publicKey,
      email: currentUser?.email || 'seller@thebold.com.ng',
      amount: amountNaira * 100, // Paystack expects kobo
      currency: 'NGN',
      metadata: {
        productId: adModalItem.id,
        adType: adForm.adType,
        durationDays: Number(adForm.durationDays),
        targetLocation: adForm.targetLocation,
        sellerUid: currentUser?.uid || ''
      },
      onSuccess: async (transaction) => {
        const paidItem = adModalItem;
        setAdModalItem(null);
        try {
          const resp = await fetch('/api/verify-paystack-ad', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              reference: transaction.reference,
              productId: paidItem?.id
            })
          });
          const result = await resp.json();
          if (resp.ok && result.activated) {
            alert(`Payment verified (Ref: ${transaction.reference})! Your ad is now LIVE on Bold.ng!`);
          } else {
            alert(`Payment received (Ref: ${transaction.reference})! Background verification is finishing—refresh in a few seconds.`);
          }
        } catch (err) {
          console.error('Immediate Paystack verification fallback:', err);
          alert(`Payment received (Ref: ${transaction.reference})! Our webhook bot is activating your ad automatically.`);
        }
      },
      onCancel: () => {
        // Seller closed popup without paying
      }
    });
  };

  const handleSubmitAdCampaign = async (e, ceoInstant = false) => {
    if (e) e.preventDefault();
    if (!adModalItem) return;
    if (!ceoInstant && (!adForm.senderName.trim() || !adForm.paymentRef.trim())) {
      alert('Please enter your Bank Sender Name and Transfer Reference so we can verify payment.');
      return;
    }

    setSubmittingAd(true);
    try {
      const amountNaira = AD_PRICING[adForm.adType][adForm.durationDays] || 3000;
      const now = new Date();
      const expires = new Date(now.getTime() + Number(adForm.durationDays) * 24 * 60 * 60 * 1000);

      const updates = {
        adType: adForm.adType,
        adDurationDays: Number(adForm.durationDays),
        adTargetLocation: adForm.targetLocation,
        adAmountNaira: amountNaira,
        adSenderName: ceoInstant ? 'CEO Direct Activation' : adForm.senderName.trim(),
        adPaymentRef: ceoInstant ? 'CEO-BYPASS' : adForm.paymentRef.trim(),
        adRequestedAt: now.toISOString(),
        adApprovedAt: ceoInstant ? now.toISOString() : '',
        adRejectionReason: '',
        adViews: 0,
        adContactClicks: 0,
        adStatus: ceoInstant ? 'active' : 'pending',
        promoTier: ceoInstant ? (adForm.adType === 'sponsored' ? 'premium' : 'promoted') : 'none',
        isPromoted: ceoInstant,
        isPremium: ceoInstant && adForm.adType === 'sponsored',
        adExpiresAt: ceoInstant ? expires.toISOString() : null
      };

      await updateDoc(doc(db, 'products', adModalItem.id), updates);
      setListings(prev => prev.map(l => (l.id === adModalItem.id ? { ...l, ...updates } : l)));
      setAdModalItem(null);
      alert(ceoInstant ? 'Ad activated immediately!' : 'Ad campaign submitted! Your listing will go live once payment is verified.');
    } catch (error) {
      console.error('Error submitting ad campaign:', error);
      alert('Failed to submit ad campaign. Please try again.');
    } finally {
      setSubmittingAd(false);
    }
  };
  const [editForm, setEditForm] = useState({
    title: '',
    price: '',
    location: '',
    description: ''
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Public Solo Seller Contact Settings
  const [whatsapp, setWhatsapp] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [shopOrMeetup, setShopOrMeetup] = useState('');

  // Private Admin-Only KYC Home Address (Stored in locked subcollection)
  const [privateHomeAddress, setPrivateHomeAddress] = useState('');
  const [sellerVerification, setSellerVerification] = useState({
    isVerified: false,
    ninVerified: false,
    cacVerified: false,
    loaded: false
  });

  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [settingsErrorMsg, setSettingsErrorMsg] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const fetchSellerData = async () => {
      if (!currentUser) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // 1. Query both 'sellerId' (AddProduct) and 'merchantId' (legacy)
        const qSeller = query(collection(db, 'products'), where('sellerId', '==', currentUser.uid));
        const qMerchant = query(collection(db, 'products'), where('merchantId', '==', currentUser.uid));

        // 2. Fetch Public Profile AND Locked Private KYC Subcollection in parallel
        const userDocRef = doc(db, 'users', currentUser.uid);
        const privateKycRef = doc(db, 'users', currentUser.uid, 'private', 'kyc');

        const [sellerSnap, merchantSnap, userSnap, kycSnap] = await Promise.all([
          getDocs(qSeller),
          getDocs(qMerchant),
          getDoc(userDocRef),
          getDoc(privateKycRef)
        ]);

        // Merge inventory results without duplicates
        const itemsMap = new Map();
        sellerSnap.docs.forEach(d => itemsMap.set(d.id, { id: d.id, ...d.data() }));
        merchantSnap.docs.forEach(d => itemsMap.set(d.id, { id: d.id, ...d.data() }));
        setListings(Array.from(itemsMap.values()));

        // Capture live NIN / CAC verification flags for flyer badges
        if (userSnap.exists()) {
          const uData = userSnap.data() || {};
          const roleStr = String(uData.role || '').toLowerCase();
          const ninV = Boolean(uData.ninVerified);
          const cacV = Boolean(uData.cacVerified);
          const kycSt = String(uData.kycStatus || '').toLowerCase();
          setSellerVerification({
            isVerified:
              ninV ||
              cacV ||
              kycSt === 'verified' ||
              kycSt === 'approved' ||
              Boolean(uData.isVerified || uData.verified || roleStr === 'ceo'),
            ninVerified: ninV,
            cacVerified: cacV,
            loaded: true
          });
        }

        // Populate public contact fields
        if (userSnap.exists() && userSnap.data().sellerProfile) {
          const profile = userSnap.data().sellerProfile;
          setWhatsapp(profile.whatsapp || '');
          setPhone(profile.phone || '');
          setArea(profile.area || profile.location || '');
          setShopOrMeetup(profile.shopOrMeetup || '');
        }

        // Populate private KYC home address from locked subcollection
        if (kycSnap.exists()) {
          setPrivateHomeAddress(kycSnap.data().homeAddress || '');
        }
      } catch (error) {
        console.error("Error fetching seller dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSellerData();
  }, [currentUser]);

  const EDIT_CATEGORIES = {
    'Computers': ['Laptops', 'Desktops', 'Monitors', 'Computer Accessories', 'Printers & Scanners'],
    'Phones & Tablets': ['Smartphones', 'Tablets', 'Smartwatches', 'Phone Accessories'],
    'Electronics': ['TVs & Displays', 'Audio & Speakers', 'Cameras', 'Gaming Consoles', 'Solar & Inverters'],
    'Vehicles': ['Cars', 'SUVs & Trucks', 'Motorcycles', 'Vehicle Parts'],
    'Real Estate': ['Apartments & Flats', 'Houses', 'Land & Plots', 'Commercial Property', 'Shortlet'],
    'Fashion': ['Men Clothing', 'Women Clothing', 'Shoes', 'Bags & Watches', 'Jewelry'],
    'Home & Furniture': ['Living Room', 'Bedroom', 'Kitchen Appliances', 'Office Furniture'],
    'Health & Beauty': ['Skincare', 'Perfumes', 'Hair Care', 'Makeup'],
    'Services & Jobs': ['Tech & IT', 'Repairs', 'Logistics', 'Professional Services'],
    'Others': ['General']
  };

  const getEditSpecFields = (category) => {
    switch (category) {
      case 'Computers':
        return [
          { key: 'brand', label: 'Brand', placeholder: 'e.g. Dell, HP, Apple' },
          { key: 'model', label: 'Model', placeholder: 'e.g. Latitude 7400' },
          { key: 'processor', label: 'Processor', placeholder: 'e.g. Core i7 8th Gen' },
          { key: 'ram', label: 'RAM', placeholder: 'e.g. 16GB' },
          { key: 'storage', label: 'Storage', placeholder: 'e.g. 256GB SSD' },
          { key: 'screenSize', label: 'Screen Size', placeholder: 'e.g. 14 inch Touchscreen' }
        ];
      case 'Phones & Tablets':
        return [
          { key: 'brand', label: 'Brand', placeholder: 'e.g. Apple, Samsung' },
          { key: 'model', label: 'Model', placeholder: 'e.g. iPhone 14 Pro Max' },
          { key: 'storage', label: 'Storage', placeholder: 'e.g. 256GB' },
          { key: 'ram', label: 'RAM', placeholder: 'e.g. 8GB' },
          { key: 'battery', label: 'Battery Health / mAh', placeholder: 'e.g. 92% / 5000mAh' },
          { key: 'color', label: 'Color', placeholder: 'e.g. Space Black' }
        ];
      case 'Vehicles':
        return [
          { key: 'brand', label: 'Make', placeholder: 'e.g. Toyota, Mercedes' },
          { key: 'model', label: 'Model', placeholder: 'e.g. Camry, GLE 350' },
          { key: 'year', label: 'Year', placeholder: 'e.g. 2018' },
          { key: 'mileage', label: 'Mileage', placeholder: 'e.g. 45,000 km' },
          { key: 'transmission', label: 'Transmission', placeholder: 'e.g. Automatic' },
          { key: 'fuelType', label: 'Fuel Type', placeholder: 'e.g. Petrol / Hybrid' }
        ];
      case 'Real Estate':
        return [
          { key: 'propertyType', label: 'Property Type', placeholder: 'e.g. 3 Bedroom Flat' },
          { key: 'bedrooms', label: 'Bedrooms', placeholder: 'e.g. 3' },
          { key: 'bathrooms', label: 'Bathrooms', placeholder: 'e.g. 3' },
          { key: 'furnishing', label: 'Furnishing', placeholder: 'e.g. Furnished / Unfurnished' },
          { key: 'size', label: 'Plot / Floor Size', placeholder: 'e.g. 600 sqm' }
        ];
      case 'Fashion':
        return [
          { key: 'brand', label: 'Brand', placeholder: 'e.g. Nike, Zara' },
          { key: 'size', label: 'Size', placeholder: 'e.g. XL, 43 EU' },
          { key: 'color', label: 'Color', placeholder: 'e.g. Black' },
          { key: 'material', label: 'Material', placeholder: 'e.g. Leather, Cotton' }
        ];
      default:
        return [
          { key: 'brand', label: 'Brand', placeholder: 'e.g. Brand name' },
          { key: 'model', label: 'Model / Type', placeholder: 'e.g. Model number' },
          { key: 'color', label: 'Color', placeholder: 'e.g. Black / Silver' },
          { key: 'warranty', label: 'Warranty', placeholder: 'e.g. 6 Months' }
        ];
    }
  };

  const openEditModal = (item) => {
    const existingSpecs = {
      brand: item.brand || '',
      model: item.model || '',
      processor: item.processor || '',
      ram: item.ram || '',
      storage: item.storage || '',
      ...(item.specifications || {})
    };
    setEditingItem(item);
    setEditForm({
      title: item.title || '',
      price: item.price || '',
      location: item.location || '',
      condition: item.condition || 'UK Used',
      category: item.category || 'Computers',
      subCategory: item.subCategory || '',
      specifications: existingSpecs,
      description: item.description || ''
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;

    setSavingEdit(true);
    try {
      const cleanedSpecs = {};
      Object.entries(editForm.specifications || {}).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== '') {
          cleanedSpecs[k] = String(v).trim();
        }
      });

      const updatedFields = {
        title: editForm.title.trim(),
        price: Number(editForm.price),
        location: editForm.location.trim(),
        condition: editForm.condition || 'UK Used',
        category: editForm.category || 'Others',
        subCategory: editForm.subCategory || '',
        specifications: cleanedSpecs,
        brand: cleanedSpecs.brand || '',
        model: cleanedSpecs.model || '',
        ram: cleanedSpecs.ram || '',
        storage: cleanedSpecs.storage || '',
        description: editForm.description.trim(),
        updatedAt: new Date().toISOString()
      };

      await updateDoc(doc(db, 'products', editingItem.id), updatedFields);

      setListings(prev =>
        prev.map(item =>
          item.id === editingItem.id ? { ...item, ...updatedFields } : item
        )
      );
      setEditingItem(null);
    } catch (error) {
      console.error("Error updating listing:", error);
      alert("Failed to update listing. Please try again.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handlePromoTier = async (item, targetTier) => {
    const nextTier = item.promoTier === targetTier ? 'none' : targetTier;
    const updates = {
      promoTier: nextTier,
      isPromoted: nextTier === 'promoted' || nextTier === 'premium',
      isPremium: nextTier === 'premium'
    };
    try {
      await updateDoc(doc(db, 'products', item.id), updates);
      setListings(prev =>
        prev.map(l => (l.id === item.id ? { ...l, ...updates } : l))
      );
    } catch (error) {
      console.error("Error updating promo status:", error);
      alert("Failed to update promotion status. Please try again.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this listing?")) return;
    try {
      await deleteDoc(doc(db, 'products', id));
      setListings(prev => prev.filter(item => item.id !== id));
    } catch (error) {
      console.error("Error deleting item:", error);
      alert("Failed to delete listing.");
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      setSettingsErrorMsg('You must be logged in to save settings.');
      return;
    }

    setSavingSettings(true);
    setSettingsSavedMsg('');
    setSettingsErrorMsg('');

    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const privateKycRef = doc(db, 'users', currentUser.uid, 'private', 'kyc');

      await Promise.all([
        // 1. Public contact profile (readable by buyers on ProductDetails)
        setDoc(userRef, {
          sellerProfile: {
            whatsapp: whatsapp.trim(),
            phone: phone.trim(),
            area: area.trim(),
            location: area.trim(),
            shopOrMeetup: shopOrMeetup.trim(),
            updatedAt: new Date().toISOString()
          }
        }, { merge: true }),

        // 2. Private KYC record (strictly locked to Owner & CEO in Firestore Rules)
        setDoc(privateKycRef, {
          homeAddress: privateHomeAddress.trim(),
          email: currentUser.email,
          updatedAt: new Date().toISOString()
        }, { merge: true })
      ]);

      setSettingsSavedMsg('Saved! Your public contact details are live and your home address is locked.');
      setTimeout(() => setSettingsSavedMsg(''), 5000);
    } catch (error) {
      console.error("Error saving settings:", error);
      setSettingsErrorMsg(`Failed to save: ${error.message}`);
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060B19] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#FF5A00] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060B19] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Dashboard Header */}
        <div className="bg-[#0D152D] rounded-[2rem] p-8 border border-white/[0.04] shadow-2xl flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF5A00]/10 blur-[80px] rounded-full pointer-events-none"></div>
          
          <div className="flex items-center gap-5 z-10">
            <div className="w-20 h-20 bg-gradient-to-br from-[#FF5A00] to-orange-600 rounded-2xl flex items-center justify-center text-white font-black text-3xl shadow-lg">
              <Store size={36} />
            </div>
            <div>
              <h1 className="text-3xl font-black text-white tracking-tight">My Shop Dashboard</h1>
              <p className="text-slate-400 text-sm mt-1">Manage your active inventory and direct buyer contact preferences.</p>
              {currentUser && (
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={handleCopyMyStoreLink}
                    className="inline-flex items-center gap-1.5 bg-[#FF5A00] hover:bg-[#e55000] text-white text-xs font-black px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <Copy size={14} />
                    {copiedStoreLink ? 'Store Link Copied!' : 'Copy My Store Link'}
                  </button>
                  <a
                    href={getMyStoreUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors"
                  >
                    <ExternalLink size={14} />
                    Open Store
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="flex bg-white/[0.03] p-1.5 rounded-2xl border border-white/[0.05] z-10">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'inventory' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
              }`}
            >
              ?? My Inventory ({listings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'orders' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
              }`}
            >
              Incoming Orders ({merchantOrders.length})
            </button>
            <button
            onClick={() => setActiveTab('insights')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'insights' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            Insights
          </button>
          <button
              type="button"
              onClick={() => setActiveTab('messages')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-2 ${
                activeTab === 'messages' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>Messages</span>
              <UnreadMessagesBadge isActive={activeTab === 'messages'} />
            </button>
          <button
              onClick={() => setActiveTab('settings')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'settings' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
              }`}
            >
              ?? Contact Settings
            </button>
          </div>
        </div>

        {/* TAB 1: INVENTORY */}
        {activeTab === 'inventory' && (
          <div className="space-y-6">
            {listings.length === 0 ? (
              <div className="text-center py-20 bg-[#0D152D] rounded-[2rem] border border-white/[0.04]">
                <Package size={48} className="mx-auto text-slate-600 mb-4" />
                <h3 className="text-xl font-bold text-white">Your shop is currently empty</h3>
                <p className="text-slate-400 text-sm mt-2">List your first item using the 'Add Product' menu above.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {listings.map(item => (
                  <div key={item.id} className="bg-[#0D152D] rounded-[2rem] p-4 border border-white/[0.04] flex flex-col justify-between shadow-xl">
                    <div>
                      <div className="w-full h-48 bg-[#060B19] rounded-[1.5rem] overflow-hidden mb-4 relative flex items-center justify-center">
                        {item.img?.startsWith('http') ? (
                          <img src={item.img} alt={item.title} className="w-full h-full object-contain p-2" />
                        ) : (
                          <span className="text-5xl">{item.img || '??'}</span>
                        )}
                      </div>
                      <h3 className="text-white font-bold text-base line-clamp-1">{item.title}</h3>
                      <p className="text-[#FF5A00] font-black text-xl mt-1">₦{Number(item.price).toLocaleString()}</p>
                      <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                        <MapPin size={12} /> {item.location || 'Location not specified'}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/[0.05] flex gap-2">
                      <button
                        onClick={() => openEditModal(item)}
                        className="flex-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 font-bold py-2.5 rounded-xl text-xs transition-colors border border-blue-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold py-2.5 rounded-xl text-xs transition-colors border border-red-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                                              <Trash2 size={14} /> Delete
                    </button>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <AdFlyerButton
                      product={item}
                      sellerMeta={sellerVerification}
                      format="square"
                      variant="compact"
                      label="Feed Flyer"
                      className="flex-1"
                    />
                    <AdFlyerButton
                      product={item}
                      sellerMeta={sellerVerification}
                      format="status"
                      variant="compact"
                      label="Status Flyer"
                      className="flex-1"
                    />
                  </div>
                  {item.adStatus === 'pending' && (
                    <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold">
                      ⏳ Ad Pending Review ({item.adDurationDays}d • ₦{Number(item.adAmountNaira || 0).toLocaleString()})
                    </div>
                  )}
                  {(() => {
                    const promo = item.promotionSettings;
                    const promoExpiry = promo?.expiresAt || item.adExpiresAt;
                    const msLeft = promoExpiry ? new Date(promoExpiry).getTime() - Date.now() : Infinity;
                    const isExpired = promoExpiry ? msLeft <= 0 : false;
                    const isLive = (Boolean(promo?.active) || item.adStatus === 'active') && !isExpired;

                    if (!isLive) return null;

                    const viewsCount = Number(promo?.impressions ?? item.adViews ?? 0);
                    const clicksCount = Number(promo?.clicks ?? item.adContactClicks ?? 0);
                    const ctr = viewsCount > 0 ? ((clicksCount / viewsCount) * 100).toFixed(1) : '0.0';
                    const daysLeft = promoExpiry ? Math.max(1, Math.ceil(msLeft / (1000 * 60 * 60 * 24))) : null;
                    const expiringSoon = msLeft > 0 && msLeft < 24 * 60 * 60 * 1000;
                    const tierLabel = promo?.tierName || (item.adType === 'sponsored' ? 'Sponsored' : 'Promoted Ad');

                    return (
                      <div className="mt-2 space-y-1.5">
                        <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold flex flex-wrap items-center justify-between gap-2">
                          <span>
                            ✓ Live {tierLabel}{daysLeft ? ` • ${daysLeft}d left` : ''}
                          </span>
                          <span className="inline-flex flex-wrap items-center gap-2 bg-[#0B132B] px-2 py-0.5 rounded-md border border-emerald-500/20 text-white">
                            <span>👁 {viewsCount.toLocaleString()} {viewsCount === 1 ? 'View' : 'Views'}</span>
                            <span className="text-slate-600">•</span>
                            <span className="text-[#FF5A00]">🖱 {clicksCount.toLocaleString()} {clicksCount === 1 ? 'Click' : 'Clicks'}</span>
                            <span className="text-slate-600">•</span>
                            <span className="text-emerald-400">CTR {ctr}%</span>
                          </span>
                        </div>
                        {expiringSoon && (
                          <div className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                            ⏰ Less than 24h left ({viewsCount} views, {clicksCount} clicks) — renew your boost on Promotions to stay pinned!
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {item.adStatus === 'rejected' && (
                    <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-[11px] font-bold">
                      ✕ Ad Rejected: {item.adRejectionReason || 'Payment/Listing issue'}
                    </div>
                  )}
                  {(item.adStatus || item.promotionSettings?.active) && (
                    <button
                      type="button"
                      onClick={() => setPerfModalItem(item)}
                      className="w-full mt-2 font-black py-2 rounded-xl text-[11px] uppercase tracking-wider transition-colors border cursor-pointer bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border-sky-500/30 flex items-center justify-center gap-1.5"
                    >
                      📊 View Ad Performance
                    </button>
                  )}
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => openAdModal(item, 'ad')}
                      className="flex-1 font-bold py-2 rounded-xl text-[11px] uppercase tracking-wider transition-colors border cursor-pointer bg-[#FF5A00]/10 hover:bg-[#FF5A00]/20 text-[#FF5A00] border-[#FF5A00]/30"
                    >
                      Run Ad
                    </button>
                    <button
                      type="button"
                      onClick={() => openAdModal(item, 'sponsored')}
                      className="flex-1 font-bold py-2 rounded-xl text-[11px] uppercase tracking-wider transition-colors border cursor-pointer bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30"
                    >
                      Sponsor
                    </button>
                  </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CONTACT SETTINGS (Public Contact + Locked Private KYC + Escrow Bank) */}
        {/* TAB: INCOMING MERCHANT ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-4">
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Package className="text-[#FF5A00]" size={22} /> Incoming Escrow Orders &amp; Payout Ledger ({merchantOrders.length})
            </h2>

            {/* Live Escrow & 5% Fee Payout Ledger Summary */}
            {(() => {
              const FEE_RATE = 0.05;
              let grossTotal = 0;
              let heldNet = 0;
              let releasedNet = 0;
              let totalFee = 0;

              merchantOrders.forEach((tx) => {
                const amt = Number(tx.amount || tx.price || 0);
                const st = String(tx.status || 'In Escrow Vault').toLowerCase();
                if (st.includes('cancel') || st.includes('refund')) return;
                const fee = Math.round(amt * FEE_RATE);
                const net = Math.max(0, amt - fee);
                grossTotal += amt;
                totalFee += fee;
                if (st.includes('release') || st.includes('complet') || st.includes('paid')) {
                  releasedNet += net;
                } else {
                  heldNet += net;
                }
              });

              return (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1 pb-2">
                  <div className="p-4 rounded-2xl bg-[#0B132B] border border-white/10">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Gross Escrow Volume</p>
                    <p className="text-lg font-black text-white font-mono mt-1">{'\u20A6'}{grossTotal.toLocaleString('en-NG')}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                    <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">Held in Escrow (95%)</p>
                    <p className="text-lg font-black text-amber-300 font-mono mt-1">{'\u20A6'}{heldNet.toLocaleString('en-NG')}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-[10px] font-black uppercase tracking-wider text-emerald-400">Released Payouts (95%)</p>
                    <p className="text-lg font-black text-emerald-300 font-mono mt-1">{'\u20A6'}{releasedNet.toLocaleString('en-NG')}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FF5A00]/10 border border-[#FF5A00]/20">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#FF5A00]">Bold.ng Fee (5%)</p>
                    <p className="text-lg font-black text-white font-mono mt-1">{'\u20A6'}{totalFee.toLocaleString('en-NG')}</p>
                  </div>
                </div>
              );
            })()}
            {merchantOrders.length === 0 ? (
              <div className="text-center py-14 text-slate-400 text-sm">
                No escrow orders yet. Once a buyer pays, their delivery address and phone number will appear here.
              </div>
            ) : (
              <div className="space-y-4">
                {merchantOrders.map((tx) => (
                  <div
                    key={tx.docId || tx.id}
                    className="p-5 bg-white/[0.02] border border-white/[0.06] rounded-2xl space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-[#FF5A00] font-bold bg-[#FF5A00]/10 px-2.5 py-0.5 rounded-md border border-[#FF5A00]/20">
                          {tx.id || tx.txRef || tx.docId}
                        </span>
                        <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border bg-amber-500/20 text-amber-400 border-amber-500/30">
                          {tx.status || 'In Escrow Vault'}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-black text-emerald-400">
                        ₦{Number(tx.amount || tx.price || 0).toLocaleString('en-NG')}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-white">{tx.title || tx.productName}</h3>
                    {(() => {
                      const gross = Number(tx.amount || tx.price || 0);
                      const fee = Math.round(gross * 0.05);
                      const net = Math.max(0, gross - fee);
                      return (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] bg-[#0B132B] border border-white/10 rounded-xl px-3 py-2 font-mono">
                          <span className="text-slate-400">Gross: <strong className="text-white">{'\u20A6'}{gross.toLocaleString('en-NG')}</strong></span>
                          <span className="text-slate-400">Bold.ng 5% Fee: <strong className="text-[#FF5A00]">-{'\u20A6'}{fee.toLocaleString('en-NG')}</strong></span>
                          <span className="text-slate-400">Your Net (95%): <strong className="text-emerald-400">{'\u20A6'}{net.toLocaleString('en-NG')}</strong></span>
                        </div>
                      );
                    })()}

                    {tx.deliveryDetails ? (
                      <div className="mt-2 p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-slate-300 space-y-1">
                        <p className="font-bold text-[#FF5A00] uppercase text-[10px] tracking-wider">
                          Buyer Delivery &amp; Dispatch Details
                        </p>
                        <p>
                          <span className="text-slate-400">Recipient:</span>{' '}
                          <span className="text-white font-semibold">{tx.deliveryDetails.fullName}</span>
                          {tx.deliveryDetails.phone && (
                            <>
                              {' '}&middot;{' '}
                              <a href={`tel:${tx.deliveryDetails.phone}`} className="text-emerald-400 hover:underline font-mono">
                                {tx.deliveryDetails.phone}
                              </a>
                            </>
                          )}
                        </p>
                        <p>
                          <span className="text-slate-400">Address:</span>{' '}
                          {tx.deliveryDetails.address}, {tx.deliveryDetails.city}, {tx.deliveryDetails.state}
                        </p>
                        {tx.deliveryDetails.note && (
                          <p className="text-slate-400 italic">Note: {tx.deliveryDetails.note}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">No delivery address attached to this older order.</p>
                    )}

                    {tx.shippingInfo && (
                      <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
                        <span className="font-bold uppercase text-[10px] tracking-wider text-emerald-400">
                          Dispatch / Waybill:
                        </span>{' '}
                        <span className="font-mono">{tx.shippingInfo}</span>
                      </div>
                    )}

                    {(!tx.status || tx.status === 'In Escrow Vault') && (
                      <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={shippingNotes[tx.docId || tx.id] || ''}
                          onChange={(e) =>
                            setShippingNotes((prev) => ({
                              ...prev,
                              [tx.docId || tx.id]: e.target.value
                            }))
                          }
                          placeholder="Optional: Waybill # or Dispatch Rider Phone"
                          className="flex-1 rounded-xl bg-[#060B19] border border-white/10 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#FF5A00]"
                        />
                        <button
                          type="button"
                          disabled={shippingId === (tx.docId || tx.id)}
                          onClick={() => handleMarkAsShipped(tx)}
                          className="px-4 py-2 bg-[#FF5A00] hover:bg-[#e05000] text-white text-xs font-black rounded-xl cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {shippingId === (tx.docId || tx.id) ? 'Updating...' : 'Mark as Shipped'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'insights' && (() => {
        const insightListings = Array.isArray(listings) ? listings : [];
        const getItemViews = (it) =>
          Number(it.views || 0) + Number(it.promotionSettings?.impressions ?? it.adViews ?? 0);
        const getItemClicks = (it) =>
          Number(it.clicks || 0) + Number(it.promotionSettings?.clicks ?? it.adContactClicks ?? 0);
        const totalViews = insightListings.reduce((sum, it) => sum + getItemViews(it), 0);
        const totalClicks = insightListings.reduce((sum, it) => sum + getItemClicks(it), 0);
        const avgCtr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : '0.0';

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#0D152D] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Organic &amp; Ad Views</div>
                <div className="text-3xl font-black text-white mt-1">{totalViews.toLocaleString()}</div>
              </div>
              <div className="bg-[#0D152D] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Listing Clicks</div>
                <div className="text-3xl font-black text-[#FF5A00] mt-1">{totalClicks.toLocaleString()}</div>
              </div>
              <div className="bg-[#0D152D] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Click-Through Rate (CTR)</div>
                <div className="text-3xl font-black text-emerald-400 mt-1">{avgCtr}%</div>
              </div>
            </div>

            <div className="bg-[#0D152D] border border-white/[0.06] rounded-3xl p-6 space-y-4">
              <div>
                <h3 className="text-lg font-black text-white">Listing Engagement &amp; Audience Insights</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Live views, clicks, viewer locations, and age brackets for all your products &amp; services (organic &amp; sponsored).
                </p>
              </div>

              {insightListings.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm">
                  Upload a product or service to start tracking live engagement insights.
                </div>
              ) : (
                <div className="space-y-4">
                  {insightListings.map((item) => {
                    const views = getItemViews(item);
                    const clicks = getItemClicks(item);
                    const ctr = views > 0 ? ((clicks / views) * 100).toFixed(1) : '0.0';
                    const isPromoted = Boolean(item.promotionSettings?.active || item.adStatus === 'active' || item.isSponsored);
                    const promoBadge = item.promotionSettings?.tierName || 'Sponsored';
                    const locEntries = Object.entries(item.analytics?.locations || {}).sort((a, b) => b[1] - a[1]).slice(0, 4);
                    const ageEntries = Object.entries(item.analytics?.ageBrackets || {}).sort((a, b) => b[1] - a[1]);

                    return (
                      <div key={item.id} className="p-4 sm:p-5 rounded-2xl bg-[#060B19]/80 border border-white/[0.06] space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-black text-white">{item.title}</div>
                            <div className="text-[11px] text-slate-400">
                              {item.category || 'Listing'} &middot; ₦{Number(item.price || 0).toLocaleString('en-NG')}
                              {isPromoted ? (' \u2022 ' + promoBadge) : ' \u2022 Organic'}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-xs">
                            <span className="px-3 py-1 rounded-lg bg-white/5 text-white font-bold">{views.toLocaleString()} Views</span>
                            <span className="px-3 py-1 rounded-lg bg-[#FF5A00]/15 text-[#FF5A00] font-bold">{clicks.toLocaleString()} Clicks</span>
                            <span className="px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-bold">{ctr}% CTR</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/5">
                          <div className="space-y-2">
                            <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">Top Viewer Locations</div>
                            {locEntries.length === 0 ? (
                              <div className="text-xs text-slate-500">No location data recorded yet.</div>
                            ) : (
                              locEntries.map(([loc, count]) => {
                                const pct = views > 0 ? Math.min(100, Math.round((count / views) * 100)) : 0;
                                return (
                                  <div key={loc} className="space-y-1">
                                    <div className="flex justify-between text-xs text-slate-300">
                                      <span>{loc}</span>
                                      <span className="font-mono text-slate-400">{count} ({pct}%)</span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          <div className="space-y-2">
                            <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">Viewer Age Brackets</div>
                            {ageEntries.length === 0 ? (
                              <div className="text-xs text-slate-500">No age bracket data recorded yet.</div>
                            ) : (
                              ageEntries.map(([bracket, count]) => {
                                const pct = views > 0 ? Math.min(100, Math.round((count / views) * 100)) : 0;
                                return (
                                  <div key={bracket} className="space-y-1">
                                    <div className="flex justify-between text-xs text-slate-300">
                                      <span>{bracket}</span>
                                      <span className="font-mono text-slate-400">{count} ({pct}%)</span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                                      <div className="h-full bg-[#FF5A00] rounded-full" style={{ width: `${pct}%` }} />
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {activeTab === 'messages' && <SellerMessagesInbox />}

      {activeTab === 'settings' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="bg-[#0D152D] p-8 rounded-[2rem] border border-white/[0.04] shadow-2xl">
              <h2 className="text-2xl font-black text-white mb-2 flex items-center gap-3">
                <MessageSquare className="text-[#FF5A00]" /> Buyer Contact Preferences
              </h2>
              <p className="text-slate-400 text-sm mb-8">
                Set up how buyers reach you for your listings, services, or handwork.
              </p>

              <form onSubmit={handleSaveSettings} className="space-y-6">
                
                {/* PUBLIC SECTION */}
                <div className="space-y-5">
                  <p className="text-xs font-black text-emerald-400 uppercase tracking-widest border-b border-white/[0.06] pb-2">
                    Public Contact Info (Visible to Buyers)
                  </p>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <MessageSquare size={14} className="text-emerald-500" /> WhatsApp Number (with Country Code)
                    </label>
                    <input
                      type="text"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="e.g. +2348012345678"
                      className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:outline-none focus:border-[#FF5A00] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Phone size={14} className="text-[#FF5A00]" /> Primary Phone Number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 08012345678"
                      className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:outline-none focus:border-[#FF5A00] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <MapPin size={14} className="text-blue-400" /> State & Area / LGA
                    </label>
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g. Surulere, Lagos or Wuse 2, Abuja"
                      className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FF5A00] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Store size={14} className="text-amber-400" /> Shop Address or Public Meetup Point (Optional)
                    </label>
                    <input
                      type="text"
                      value={shopOrMeetup}
                      onChange={(e) => setShopOrMeetup(e.target.value)}
                      placeholder="e.g. Shop 14, Computer Village Ikeja OR Ikeja City Mall"
                      className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FF5A00] transition-colors"
                    />
                    <p className="text-[11px] text-amber-400/80">
                      For your safety, do not enter your private home address here. Use your shop/workshop address or a public landmark.
                    </p>
                  </div>
                </div>

                {/* LOCKED PRIVATE KYC SECTION */}
                <div className="pt-4 space-y-4 bg-white/[0.02] p-5 rounded-2xl border border-white/[0.06]">
                  <div className="flex items-center gap-2 text-xs font-black text-slate-300 uppercase tracking-widest">
                    <Lock size={14} className="text-[#FF5A00]" /> Private Verification (Admin-Only KYC)
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-emerald-400" /> Private Home Address (Hidden from Buyers)
                    </label>
                    <input
                      type="text"
                      value={privateHomeAddress}
                      onChange={(e) => setPrivateHomeAddress(e.target.value)}
                      placeholder="For Bold.ng safety verification only ? never shown publicly"
                      className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#FF5A00] transition-colors"
                    />
                    <p className="text-[11px] text-slate-500">
                      Stored in a locked private vault strictly restricted to you and Bold.ng administration.
                    </p>
                  </div>
                </div>

                {/* Status Feedback & Save Button */}
                <div className="pt-2 space-y-3">
                  {settingsSavedMsg && (
                    <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 p-4 rounded-xl flex items-center gap-3 font-bold text-sm">
                      <CheckCircle2 size={18} className="shrink-0" /> {settingsSavedMsg}
                    </div>
                  )}

                  {settingsErrorMsg && (
                    <div className="bg-red-500/15 border border-red-500/30 text-red-400 p-4 rounded-xl flex items-center gap-3 font-bold text-sm">
                      ?? {settingsErrorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-4 rounded-xl transition-all shadow-[0_4px_15px_rgba(255,90,0,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Save size={18} /> {savingSettings ? 'Saving...' : 'Save Contact Preferences'}
                  </button>
                </div>
              </form>
            </div>

            {/* NIN / CAC VERIFIED SELLER BADGE SUBMISSION (Saves to /users/{uid}/private/kyc) */}
            {currentUser && (
              <SellerKycVerification
                db={db}
                uid={currentUser.uid}
                userEmail={currentUser.email}
              />
            )}

            {/* PAYSTACK SETTLEMENT BANK VERIFICATION (Saves to /users/{uid}/private/kyc) */}
            {currentUser && (
              <div className="bg-[#0D152D] p-6 sm:p-8 rounded-[2rem] border border-white/[0.04] shadow-2xl">
                <MerchantBankVerification
                  db={db}
                  uid={currentUser.uid}
                  onVerified={() => {
                    setSettingsSavedMsg('Verified bank account saved to your locked KYC record.');
                    setTimeout(() => setSettingsSavedMsg(''), 5000);
                  }}
                />
              </div>
            )}
          </div>
        )}

      </div>

      {/* EDIT LISTING MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D152D] border border-white/10 rounded-[2rem] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-4">
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Edit3 size={20} className="text-[#FF5A00]" /> Edit Listing
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg bg-white/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Item Name</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Price (₦)</label>
                  <input
                    type="number"
                    required
                    value={editForm.price}
                    onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono focus:outline-none focus:border-[#FF5A00]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Location</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Condition</label>
                  <select
                    value={editForm.condition || 'UK Used'}
                    onChange={(e) => setEditForm({ ...editForm, condition: e.target.value })}
                    className="w-full bg-[#060B19] border border-white/10 rounded-xl px-3 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00]"
                  >
                    <option value="Brand New">Brand New</option>
                    <option value="UK Used">UK Used</option>
                    <option value="Foreign Used">Foreign Used</option>
                    <option value="Nigerian Used">Nigerian Used</option>
                    <option value="Refurbished">Refurbished</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Category</label>
                  <select
                    value={editForm.category || 'Computers'}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      const subs = EDIT_CATEGORIES[nextCat] || [];
                      setEditForm({
                        ...editForm,
                        category: nextCat,
                        subCategory: subs[0] || '',
                        specifications: {}
                      });
                    }}
                    className="w-full bg-[#060B19] border border-white/10 rounded-xl px-3 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00]"
                  >
                    {Object.keys(EDIT_CATEGORIES).map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Sub-Category</label>
                  <select
                    value={editForm.subCategory || ''}
                    onChange={(e) => setEditForm({ ...editForm, subCategory: e.target.value })}
                    className="w-full bg-[#060B19] border border-white/10 rounded-xl px-3 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00]"
                  >
                    <option value="">Select Sub-Category</option>
                    {(EDIT_CATEGORIES[editForm.category] || []).map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-[#060B19]/70 border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="text-xs font-black text-[#FF5A00] uppercase tracking-wider">
                  Key Specifications ({editForm.category || 'General'})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {getEditSpecFields(editForm.category).map((field) => (
                    <div key={field.key} className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-400 uppercase">{field.label}</label>
                      <input
                        type="text"
                        placeholder={field.placeholder}
                        value={(editForm.specifications && editForm.specifications[field.key]) || ''}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            specifications: {
                              ...(editForm.specifications || {}),
                              [field.key]: e.target.value
                            }
                          })
                        }
                        className="w-full bg-[#0D152D] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF5A00]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Description</label>
                <textarea
                  rows="4"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] resize-none"
                ></textarea>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-slate-300 font-bold py-3 rounded-xl text-xs uppercase tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save size={15} /> {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {perfModalItem && (() => {
        const promo = perfModalItem.promotionSettings;
        const views = Number(promo?.impressions ?? perfModalItem.adViews ?? 0);
        const clicks = Number(promo?.clicks ?? perfModalItem.adContactClicks ?? 0);
        const ctr = views > 0 ? ((clicks / views) * 100).toFixed(1) : '0.0';
        const expDate = promo?.expiresAt || perfModalItem.adExpiresAt || null;
        const expMs = expDate ? new Date(expDate).getTime() : null;
        const isLive = Boolean(promo?.active) || perfModalItem.adStatus === 'active';
        const isExpired = isLive && expMs && !Number.isNaN(expMs) && expMs <= Date.now();
        const statusLabel = isExpired ? 'expired' : (isLive ? 'active' : (perfModalItem.adStatus || 'pending'));
        const tierLabel = promo?.tierName || perfModalItem.adType || 'ad';
        const durationDays = Math.max(1, Number(promo?.durationDays || perfModalItem.adDurationDays || 7));
        const activatedDate =
          promo?.startedAt ||
          promo?.activatedAt ||
          perfModalItem.adApprovedAt ||
          (isLive && perfModalItem.adRequestedAt) ||
          (isLive && expMs ? new Date(expMs - durationDays * 24 * 60 * 60 * 1000).toISOString() : null);

        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#0D152D] border border-slate-700 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-sky-400">
                    Bold.ng Ad Analytics
                  </span>
                  <h3 className="text-base font-black text-white mt-0.5 line-clamp-2">
                    {perfModalItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPerfModalItem(null)}
                  className="text-slate-400 hover:text-white text-sm font-black px-2 py-1 rounded-lg bg-white/5 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="bg-[#060B19] border border-slate-800 rounded-2xl p-3">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Ad Views</div>
                  <div className="text-xl font-black text-white mt-1">{views.toLocaleString()}</div>
                </div>
                <div className="bg-[#060B19] border border-slate-800 rounded-2xl p-3">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Buyer Clicks</div>
                  <div className="text-xl font-black text-[#FF5A00] mt-1">{clicks.toLocaleString()}</div>
                </div>
                <div className="bg-[#060B19] border border-slate-800 rounded-2xl p-3">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Click Rate</div>
                  <div className="text-xl font-black text-emerald-400 mt-1">{ctr}%</div>
                </div>
              </div>

              <div className="bg-[#060B19] border border-slate-800 rounded-2xl p-3.5 grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Status</span>
                  <strong className={`uppercase ${
                    statusLabel === 'active' ? 'text-emerald-400' :
                    statusLabel === 'pending' ? 'text-amber-300' :
                    statusLabel === 'expired' ? 'text-slate-300' : 'text-red-400'
                  }`}>
                    {statusLabel}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Tier & Duration</span>
                  <strong className="text-white uppercase">
                    {tierLabel} ({durationDays} Days)
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Amount Paid</span>
                  <strong className="text-[#FF5A00]">
                    ₦{Number(perfModalItem.adAmountNaira || 0).toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Target Area</span>
                  <strong className="text-white">{perfModalItem.adTargetLocation || 'All Nigeria'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Activated</span>
                  <strong className="text-white">
                    {activatedDate ? new Date(activatedDate).toLocaleDateString() : 'Pending'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Expires</span>
                  <strong className="text-white">
                    {expDate ? new Date(expDate).toLocaleDateString() : 'Pending'}
                  </strong>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-800 space-y-2">
                  {(() => {
                    const totalAmt = Number(promo?.amountPaid ?? perfModalItem.adAmountNaira ?? 0);
                    const totalDays = durationDays;
                    const dailyRate = Math.round(totalAmt / totalDays);
                    const dayMs = 24 * 60 * 60 * 1000;
                    const msRem = expDate ? Math.max(0, new Date(expDate).getTime() - Date.now()) : totalDays * dayMs;
                    const remDays = statusLabel === 'pending' ? totalDays : Math.min(totalDays, Math.ceil(msRem / dayMs));
                    const usedDays = Math.max(0, totalDays - remDays);
                    const usedAmt = remDays === 0 ? totalAmt : Math.min(totalAmt, Math.round((usedDays / totalDays) * totalAmt));
                    const remAmt = Math.max(0, totalAmt - usedAmt);
                    const externalReachAmt = Math.round(totalAmt * 0.7);
                    const platformFeeAmt = Math.max(0, totalAmt - externalReachAmt);
                    const pct = Math.min(100, Math.round((usedDays / totalDays) * 100));
                    return (
                      <div className="bg-[#0B132B] border border-slate-800 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 font-bold uppercase">Promo Budget Usage</span>
                          <span className="text-[#FF5A00] font-black">&#8358;{dailyRate.toLocaleString()}/day</span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-[#FF5A00] rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
                          <div>
                            <span className="text-slate-400 block text-[10px]">Used ({usedDays}/{totalDays}d)</span>
                            <strong className="text-emerald-400">&#8358;{usedAmt.toLocaleString()}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">Remaining ({remDays}d)</span>
                            <strong className="text-white">&#8358;{remAmt.toLocaleString()}</strong>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 block text-[10px]">Progress</span>
                            <strong className="text-amber-300">{pct}%</strong>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-800/80">
                          <div>
                            <span className="text-slate-400 block text-[10px]">External Reach (70%)</span>
                            <strong className="text-sky-300">&#8358;{externalReachAmt.toLocaleString()}</strong>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 block text-[10px]">Bold.ng Fee (30%)</span>
                            <strong className="text-amber-300">&#8358;{platformFeeAmt.toLocaleString()}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase">Payment Reference</span>
                  <strong className="text-slate-200 break-all">{perfModalItem.adPaymentRef || 'N/A'}</strong>
                </div>
              </div>

              <div className="flex gap-2">
                <a
                  href={`/product/${perfModalItem.id}`}
                  className="flex-1 text-center bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-2.5 rounded-xl text-xs uppercase tracking-wider transition-colors"
                >
                  Open Live Listing
                </a>
                <button
                  type="button"
                  onClick={() => setPerfModalItem(null)}
                  className="px-4 bg-white/10 hover:bg-white/15 text-white font-black py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {adModalItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0F1A38] border border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-black text-white uppercase tracking-wider">Launch Ad Campaign</h2>
                <p className="text-xs text-slate-400 truncate max-w-xs">{adModalItem.title}</p>
              </div>
              <button type="button" onClick={() => setAdModalItem(null)} className="text-slate-400 hover:text-white p-1.5 rounded-lg bg-white/5 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => handleSubmitAdCampaign(e, false)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAdForm(f => ({ ...f, adType: 'ad' }))}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    adForm.adType === 'ad' ? 'bg-[#FF5A00]/20 border-[#FF5A00] text-white' : 'bg-[#16223F] border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-black uppercase">Standard Ad</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">"Ad" badge & priority rank</div>
                </button>
                <button
                  type="button"
                  onClick={() => setAdForm(f => ({ ...f, adType: 'sponsored' }))}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    adForm.adType === 'sponsored' ? 'bg-amber-500/20 border-amber-400 text-white' : 'bg-[#16223F] border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-black uppercase text-amber-400">Sponsored Top</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">"Sponsored" badge & #1 slot</div>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Duration</label>
                  <select
                    value={adForm.durationDays}
                    onChange={(e) => setAdForm(f => ({ ...f, durationDays: Number(e.target.value) }))}
                    className="w-full bg-[#16223F] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
                  >
                    <option value={3}>3 Days</option>
                    <option value={7}>1 Week (7 Days)</option>
                    <option value={14}>2 Weeks (14 Days)</option>
                    <option value={30}>1 Month (30 Days)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    Target Location (State / Country)
                  </label>
                  <select
                    value={adForm.targetLocation}
                    onChange={(e) => setAdForm(f => ({ ...f, targetLocation: e.target.value }))}
                    className="w-full bg-[#16223F] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
                  >
                    <optgroup label="Nationwide Reach">
                      <option value="All Nigeria">All Nigeria</option>
                      <option value="Category-Matched Buyers, Nigeria">Category-Matched Buyers (Nigeria)</option>
                    </optgroup>
                    <optgroup label="Nigerian States & FCT">
                      <option value="Abia State, Nigeria">Abia State, Nigeria</option>
                      <option value="Adamawa State, Nigeria">Adamawa State, Nigeria</option>
                      <option value="Akwa Ibom State, Nigeria">Akwa Ibom State, Nigeria</option>
                      <option value="Anambra State, Nigeria">Anambra State, Nigeria</option>
                      <option value="Bauchi State, Nigeria">Bauchi State, Nigeria</option>
                      <option value="Bayelsa State, Nigeria">Bayelsa State, Nigeria</option>
                      <option value="Benue State, Nigeria">Benue State, Nigeria</option>
                      <option value="Borno State, Nigeria">Borno State, Nigeria</option>
                      <option value="Cross River State, Nigeria">Cross River State, Nigeria</option>
                      <option value="Delta State, Nigeria">Delta State, Nigeria</option>
                      <option value="Ebonyi State, Nigeria">Ebonyi State, Nigeria</option>
                      <option value="Edo State, Nigeria">Edo State, Nigeria</option>
                      <option value="Ekiti State, Nigeria">Ekiti State, Nigeria</option>
                      <option value="Enugu State, Nigeria">Enugu State, Nigeria</option>
                      <option value="Abuja (FCT), Nigeria">Abuja (FCT), Nigeria</option>
                      <option value="Gombe State, Nigeria">Gombe State, Nigeria</option>
                      <option value="Imo State, Nigeria">Imo State, Nigeria</option>
                      <option value="Jigawa State, Nigeria">Jigawa State, Nigeria</option>
                      <option value="Kaduna State, Nigeria">Kaduna State, Nigeria</option>
                      <option value="Kano State, Nigeria">Kano State, Nigeria</option>
                      <option value="Katsina State, Nigeria">Katsina State, Nigeria</option>
                      <option value="Kebbi State, Nigeria">Kebbi State, Nigeria</option>
                      <option value="Kogi State, Nigeria">Kogi State, Nigeria</option>
                      <option value="Kwara State, Nigeria">Kwara State, Nigeria</option>
                      <option value="Lagos State, Nigeria">Lagos State, Nigeria</option>
                      <option value="Nasarawa State, Nigeria">Nasarawa State, Nigeria</option>
                      <option value="Niger State, Nigeria">Niger State, Nigeria</option>
                      <option value="Ogun State, Nigeria">Ogun State, Nigeria</option>
                      <option value="Ondo State, Nigeria">Ondo State, Nigeria</option>
                      <option value="Osun State, Nigeria">Osun State, Nigeria</option>
                      <option value="Oyo State, Nigeria">Oyo State, Nigeria</option>
                      <option value="Plateau State, Nigeria">Plateau State, Nigeria</option>
                      <option value="Rivers State, Nigeria">Rivers State, Nigeria</option>
                      <option value="Sokoto State, Nigeria">Sokoto State, Nigeria</option>
                      <option value="Taraba State, Nigeria">Taraba State, Nigeria</option>
                      <option value="Yobe State, Nigeria">Yobe State, Nigeria</option>
                      <option value="Zamfara State, Nigeria">Zamfara State, Nigeria</option>
                    </optgroup>
                    <optgroup label="International / Diaspora">
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="United States">United States</option>
                      <option value="Canada">Canada</option>
                      <option value="Ghana">Ghana</option>
                      <option value="South Africa">South Africa</option>
                      <option value="Worldwide">Worldwide</option>
                    </optgroup>
                  </select>
                </div>
              </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handlePaystackAdPayment}
                    className="w-full bg-[#00C3F7] hover:bg-[#00aee0] text-[#0B132B] font-black py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg cursor-pointer transition-colors"
                  >
                    ⚡ Pay ₦{(AD_PRICING[adForm.adType][adForm.durationDays] || 0).toLocaleString()} Instantly with Paystack (Auto-Approve)
                  </button>
                  <div className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest my-2">
                    — OR PAY VIA MANUAL BANK TRANSFER —
                  </div>
                </div>
              <div className="bg-[#16223F] border border-slate-700 rounded-xl p-3.5 space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-400 font-bold">Total Campaign Cost:</span>
                  <span className="text-lg font-black text-[#FF5A00]">
                    ₦{(AD_PRICING[adForm.adType][adForm.durationDays] || 0).toLocaleString()}
                  </span>
                </div>
                <div className="mt-2 p-3 rounded-lg bg-[#0B132B] border border-slate-700/80 space-y-1.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Bank Name:</span>
                    <span className="font-bold text-white">Moniepoint</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Account Number:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-[#FF5A00] tracking-wider">5125375276</span>
                      <button
                        type="button"
                        onClick={() => { navigator.clipboard.writeText('5125375276'); alert('Account number copied!'); }}
                        className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Account Name:</span>
                    <span className="font-bold text-white">EBIGBO VITUS CHUKWUEBUKA</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 pt-1">
                  Transfer the exact amount above, then enter your sender name and transfer reference below for fast approval.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Bank Sender Name"
                  value={adForm.senderName}
                  onChange={(e) => setAdForm(f => ({ ...f, senderName: e.target.value }))}
                  className="w-full bg-[#16223F] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Transfer Ref / Receipt ID"
                  value={adForm.paymentRef}
                  onChange={(e) => setAdForm(f => ({ ...f, paymentRef: e.target.value }))}
                  className="w-full bg-[#16223F] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdModalItem(null)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-slate-300 font-bold py-3 rounded-xl text-xs uppercase tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAd}
                  className="flex-1 bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg cursor-pointer disabled:opacity-50"
                >
                  {submittingAd ? 'Submitting...' : 'Submit for Review'}
                </button>
                {currentUser?.email?.toLowerCase() === 'boldcassy2@gmail.com' && (
                  <button
                    type="button"
                    disabled={submittingAd}
                    onClick={() => handleSubmitAdCampaign(null, true)}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer"
                  >
                    CEO Instant Activate (Bypass Review)
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}