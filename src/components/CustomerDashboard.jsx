import UnreadMessagesBadge from './UnreadMessagesBadge';
import { MessageSquare } from 'lucide-react';
import BuyerMessagesInbox from './BuyerMessagesInbox';
import React, { useState, useEffect } from 'react';
import { Package, User, Landmark, ShieldCheck, CheckCircle, Save, Loader2, Store, Share2, TrendingUp } from 'lucide-react';
import { db } from '../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import AffiliatePanel from './AffiliatePanel';

export default function CustomerDashboard({ user, role, orders = [], userListings = [], setCurrentPage, onOpenProductUpload }) {
  const [activeTab, setActiveTab] = useState('overview');
  
  // Bank Details State (Merchant Only)
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [savingBank, setSavingBank] = useState(false);
  const [bankSavedMessage, setBankSavedMessage] = useState('');

  const isMerchant = role?.toLowerCase() === 'merchant' || role?.toLowerCase() === 'ceo';

  // Load existing bank details when component mounts (if merchant)
  useEffect(() => {
    const fetchBankDetails = async () => {
      if (user?.uid && isMerchant) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists() && userDoc.data().bankDetails) {
            const { bankName, accountNumber, accountName } = userDoc.data().bankDetails;
            setBankName(bankName || '');
            setAccountNumber(accountNumber || '');
            setAccountName(accountName || '');
          }
        } catch (error) {
          console.error("Error fetching bank details:", error);
        }
      }
    };
    fetchBankDetails();
  }, [user, isMerchant]);

  const handleSaveBankDetails = async (e) => {
    e.preventDefault();
    if (!user?.uid) return;
    
    setSavingBank(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        bankDetails: {
          bankName,
          accountNumber,
          accountName,
          updatedAt: new Date().toISOString()
        }
      });
      setBankSavedMessage('Merchant payout bank details securely saved!');
      setTimeout(() => setBankSavedMessage(''), 4000);
    } catch (error) {
      console.error("Error saving bank details:", error);
      alert("Failed to save bank details. Make sure your account is fully set up.");
    } finally {
      setSavingBank(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060B19] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Profile Section */}
        <div className="bg-[#0D152D] rounded-[2rem] p-8 border border-white/[0.04] shadow-2xl flex flex-col md:flex-row items-center md:items-start gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF5A00]/10 blur-[80px] rounded-full pointer-events-none"></div>
          
          <div className="w-24 h-24 bg-gradient-to-br from-[#FF5A00] to-orange-600 rounded-3xl flex items-center justify-center text-white font-black text-4xl shadow-lg shrink-0 z-10">
            {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
          </div>
          
          <div className="text-center md:text-left z-10 flex-1">
            <h1 className="text-3xl font-black text-white tracking-tight">{user?.displayName || 'Bold Member'}</h1>
            <p className="text-slate-400 font-medium mb-4">{user?.email}</p>
            <div className="flex flex-wrap justify-center md:justify-start gap-3">
              <span className="bg-white/5 border border-white/10 px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <User size={14} className="text-[#FF5A00]" /> Account Type: {isMerchant ? 'Registered Merchant' : 'Solo Classified Seller'}
              </span>
              <span className="bg-emerald-500/10 border border-emerald-500/20 px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck size={14} /> Verified Account
              </span>
            </div>
          </div>
          
          <div className="z-10 w-full md:w-auto mt-4 md:mt-0">
            <button 
              onClick={onOpenProductUpload}
              className="w-full md:w-auto bg-[#FF5A00] hover:bg-[#e05000] text-white px-6 py-4 rounded-2xl font-black transition-all shadow-[0_0_20px_rgba(255,90,0,0.3)] hover:shadow-[0_0_25px_rgba(255,90,0,0.5)] flex items-center justify-center gap-2"
            >
              <Package size={20} /> List New Item
            </button>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div className="flex overflow-x-auto gap-2 border-b border-white/10 pb-4 custom-scrollbar hide-scroll-bar">
          <button 
            onClick={() => setActiveTab('overview')}
            className={`px-6 py-3 rounded-2xl font-bold text-sm transition-all shrink-0 ${activeTab === 'overview' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}
          >
            Overview
          </button>

          <button 
            onClick={() => setActiveTab('affiliate')}
            className={`px-6 py-3 rounded-2xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${activeTab === 'affiliate' ? 'bg-[#FF5A00] text-white shadow-[0_0_15px_rgba(255,90,0,0.3)]' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
          >
            <Share2 size={16} /> Affiliate &amp; Earn
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`px-6 py-3 rounded-2xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 cursor-pointer ${activeTab === 'messages' ? 'bg-[#FF5A00] text-white shadow-[0_0_15px_rgba(255,90,0,0.3)]' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
          >
            <MessageSquare size={16} />
            <span>Messages</span>
            <UnreadMessagesBadge user={user} isActive={activeTab === 'messages'} />
          </button>

          {isMerchant && (
            <button 
              onClick={() => setActiveTab('payouts')}
              className={`px-6 py-3 rounded-2xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${activeTab === 'payouts' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}
            >
              <Landmark size={16} /> Merchant Payout Settings
            </button>
          )}
        </div>

        {/* Tab Content: Overview */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Stats Card */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-[#0D152D] p-6 rounded-[2rem] border border-white/[0.04]">
                <h3 className="text-slate-400 font-bold mb-4 uppercase tracking-wider text-xs">Total Active Listings</h3>
                <p className="text-5xl font-black text-white">{userListings.length}</p>
                <button 
                  onClick={() => setCurrentPage('seller_dashboard')}
                  className="mt-6 w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white py-3 rounded-xl font-bold text-sm transition-colors"
                >
                  Manage My Shop
                </button>
              </div>
            </div>

            {/* Quick Actions / Getting Started */}
            <div className="lg:col-span-2 bg-[#0D152D] p-8 rounded-[2rem] border border-white/[0.04]">
              <h3 className="text-xl font-black text-white mb-6">{isMerchant ? 'Merchant Setup Checklist' : 'Solo Seller Guidelines'}</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl">
                  <div className="w-10 h-10 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center shrink-0">
                    <CheckCircle size={20} />
                  </div>
                  <div>
                    <h4 className="text-white font-bold">Verified Account Active</h4>
                    <p className="text-slate-400 text-xs mt-1">You are authorized to publish listings on Bold.ng.</p>
                  </div>
                </div>
                
                {isMerchant ? (
                  <div className="flex items-center gap-4 p-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${accountNumber ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-500'}`}>
                      {accountNumber ? <CheckCircle size={20} /> : <Landmark size={20} />}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-white font-bold">Store Payout Bank</h4>
                      <p className="text-slate-400 text-xs mt-1">Required for automated escrow disbursals.</p>
                    </div>
                    {!accountNumber && (
                      <button onClick={() => setActiveTab('payouts')} className="text-[#FF5A00] font-bold text-xs bg-[#FF5A00]/10 px-3 py-1.5 rounded-lg">Add Bank</button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-4 p-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl">
                    <div className="w-10 h-10 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center shrink-0">
                      <Store size={20} />
                    </div>
                    <div>
                      <h4 className="text-white font-bold">Solo Classified Mode</h4>
                      <p className="text-slate-400 text-xs mt-1">You manage your buyer communications and direct item handovers personally.</p>
                    </div>
                  </div>
                )}

                {/* Affiliate Program Quick Entry */}
                <div className="flex items-center gap-4 p-4 bg-[#FF5A00]/5 border border-[#FF5A00]/20 rounded-2xl">
                  <div className="w-10 h-10 bg-[#FF5A00]/20 text-[#FF5A00] rounded-full flex items-center justify-center shrink-0">
                    <Share2 size={20} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-white font-bold">Earn Naira Commissions as an Affiliate</h4>
                    <p className="text-slate-400 text-xs mt-1">Share Verified Merchant products or invite new sellers with your personal link.</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('affiliate')}
                    className="text-white font-bold text-xs bg-[#FF5A00] hover:bg-[#e05000] px-3 py-1.5 rounded-lg transition-colors shrink-0"
                  >
                    Open Links
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content: Affiliate & Earn */}
        {activeTab === 'affiliate' && (
          <AffiliatePanel user={user} orders={orders} />
        )}

        {/* Tab Content: Messages */}
        {activeTab === 'messages' && (
          <BuyerMessagesInbox user={user} />
        )}

        {/* Tab Content: Payout Settings (Merchant Only) */}
        {activeTab === 'payouts' && isMerchant && (
          <div className="max-w-2xl bg-[#0D152D] p-8 rounded-[2rem] border border-white/[0.04] relative">
            <h2 className="text-2xl font-black text-white mb-2 flex items-center gap-3">
              <Landmark className="text-[#FF5A00]" /> Merchant Payout Bank Account
            </h2>
            <p className="text-slate-400 text-sm mb-8">
              As a registered merchant, customer payments for your items go into the central Escrow Vault. Once delivery is confirmed, funds are automatically transferred to this bank account minus platform commission.
            </p>

            {bankSavedMessage && (
              <div className="mb-6 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl flex items-center gap-3 font-bold text-sm">
                <CheckCircle size={18} /> {bankSavedMessage}
              </div>
            )}

            <form onSubmit={handleSaveBankDetails} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Bank Name</label>
                <input 
                  type="text" 
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. Guarantee Trust Bank (GTB)"
                  className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FF5A00] transition-colors"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Account Number</label>
                <input 
                  type="text" 
                  required
                  maxLength="10"
                  pattern="\d{10}"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="10-digit account number"
                  className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:outline-none focus:border-[#FF5A00] transition-colors"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Account Name (Must Match Business/ID)</label>
                <input 
                  type="text" 
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Chukwu Enterprises"
                  className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FF5A00] transition-colors"
                />
              </div>

              <div className="pt-4">
                <button 
                  type="submit" 
                  disabled={savingBank}
                  className="w-full bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-4 rounded-xl transition-all shadow-[0_4px_15px_rgba(255,90,0,0.3)] flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {savingBank ? <><Loader2 size={18} className="animate-spin" /> Saving Securely...</> : <><Save size={18} /> Save Merchant Payout Details</>}
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}