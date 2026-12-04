import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, deleteDoc, doc, updateDoc, setDoc, getDoc } from 'firebase/firestore';
import { Package, Trash2, Edit3, MessageSquare, Phone, MapPin, Store, Save, CheckCircle2, X, ShieldCheck, Lock } from 'lucide-react';
import MerchantBankVerification from '../components/MerchantBankVerification';

export default function SellerDashboard() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' or 'settings'
  const [currentUser, setCurrentUser] = useState(auth.currentUser);

  // Edit Listing Modal State
  const [editingItem, setEditingItem] = useState(null);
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

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditForm({
      title: item.title || '',
      price: item.price || '',
      location: item.location || '',
      description: item.description || ''
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;

    setSavingEdit(true);
    try {
      const updatedFields = {
        title: editForm.title.trim(),
        price: Number(editForm.price),
        location: editForm.location.trim(),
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
                    <button
                      type="button"
                      onClick={() => handlePromoTier(item, 'promoted')}
                      className={`flex-1 font-bold py-2 rounded-xl text-[11px] uppercase tracking-wider transition-colors border cursor-pointer ${
                        item.promoTier === 'promoted'
                          ? 'bg-[#FF5A00] text-white border-[#FF5A00]'
                          : 'bg-[#FF5A00]/10 hover:bg-[#FF5A00]/20 text-[#FF5A00] border-[#FF5A00]/30'
                      }`}
                    >
                      {item.promoTier === 'promoted' ? '★ Promoted' : 'Promote'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePromoTier(item, 'premium')}
                      className={`flex-1 font-bold py-2 rounded-xl text-[11px] uppercase tracking-wider transition-colors border cursor-pointer ${
                        item.promoTier === 'premium'
                          ? 'bg-amber-500 text-[#0B132B] border-amber-400'
                          : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30'
                      }`}
                    >
                      {item.promoTier === 'premium' ? '👑 Premium' : 'Go Premium'}
                    </button>
                  </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CONTACT SETTINGS (Public Contact + Locked Private KYC + Escrow Bank) */}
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
          <div className="bg-[#0D152D] border border-white/10 rounded-[2rem] max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6">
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
    </div>
  );
}
