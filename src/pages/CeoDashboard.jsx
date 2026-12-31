import CeoKycVerifier from '../components/CeoKycVerifier';
import CeoDisputeChatAudit from '../components/CeoDisputeChatAudit';
import React, { useState, useEffect } from 'react';
import CeoBlogManager from '../components/CeoBlogManager';
import { db } from '../firebase';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import AdminActivityMonitor from './AdminActivityMonitor';
import {
  ShieldCheck,
  Flag,
  CheckCircle2,
  Trash2,
  XCircle,
  Package,
  Users,
  DollarSign,
  AlertTriangle,
  ArrowLeft,
  Clock,
  Building2,
  Activity,
  ChevronRight
} from 'lucide-react';

const DEPARTMENTS = [
  {
    id: 'admin',
    name: 'Administration & Trust',
    lead: 'CEO / Executive Office',
    scope: 'Platform governance, KYC verification, account suspensions & dispute overrides.',
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30'
  },
  {
    id: 'finance',
    name: 'Finance & Escrow Vault',
    lead: 'Escrow Operations',
    scope: 'Merchant escrow holds, delivery payout releases, and bank settlement reconciliation.',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
  },
  {
    id: 'support',
    name: 'Customer Support & Moderation',
    lead: 'Trust & Safety Desk',
    scope: 'Buyer scam reports, listing takedowns, and solo seller safety escalations.',
    badge: 'bg-blue-500/15 text-blue-400 border-blue-500/30'
  },
  {
    id: 'logistics',
    name: 'Regional Fulfillment Hubs',
    lead: 'Lagos • Abuja • Port Harcourt',
    scope: 'Merchant order inspection, hub drop-offs, and verified dispatch coordination.',
    badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30'
  }
];

export default function CeoDashboard({
  transactions = [],
  items = [],
  usersList = [],
  onNavigate
, isCeo = true, isViceChairman = false }) {
  const [activeTab, setActiveTab] = useState('escrow');
  const [userSearch, setUserSearch] = useState(''); // 'escrow' | 'reports' | 'departments' | 'activity' | 'inventory'
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [actionBusyId, setActionBusyId] = useState(null);
  const adCampaigns = Array.isArray(items)
    ? items.filter((entry) => entry && Boolean(entry.adStatus))
    : [];

  useEffect(() => {
    if (!db) {
      setLoadingReports(false);
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, 'reports'),
      (snapshot) => {
        const fetched = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data()
        }));

        fetched.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setReports(fetched);
        setLoadingReports(false);
      },
      (error) => {
        console.error('Error listening to reports:', error);
        setLoadingReports(false);
      }
    );
  const handleApproveAd = async (item) => {
    if (!item?.id) return;
    setActionBusyId(item.id);
    try {
      const days = Number(item.adDurationDays || 7);
      const adType = item.adType === 'sponsored' ? 'sponsored' : 'ad';
      const now = new Date();
      const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'active',
        adType,
        adApprovedAt: now.toISOString(),
        adExpiresAt: expires.toISOString(),
        adRejectionReason: '',
        promoTier: adType === 'sponsored' ? 'premium' : 'promoted',
        isPromoted: true,
        isPremium: adType === 'sponsored'
      });
      alert(`Approved! "${item.title}" is now live for ${days} days.`);
    } catch (err) {
      console.error('Error approving ad:', err);
      alert('Could not approve ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectAd = async (item) => {
    if (!item?.id) return;
    const reason = window.prompt('Reason for rejecting this ad (optional):', 'Payment transfer not yet confirmed') || 'Payment or listing requirements not met';
    setActionBusyId(item.id);
    try {
      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'rejected',
        adRejectionReason: reason,
        promoTier: 'none',
        isPromoted: false,
        isPremium: false
      });
      alert(`Rejected ad for "${item.title}".`);
    } catch (err) {
      console.error('Error rejecting ad:', err);
      alert('Could not reject ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  return () => unsubscribe();
  }, []);

  const pendingReportsCount = reports.filter((r) => (r.status || 'Pending') === 'Pending').length;
  const totalEscrowVolume = transactions.reduce((sum, tx) => sum + Number(tx.amount || tx.price || 0), 0);
  // Live Paystack Automated Payout + Firestore Escrow Release
  const handleReleaseEscrow = async (tx) => {
    const targetDocId = tx.docId || tx.id;
    if (!targetDocId) return;

    const grossAmount = Number(tx.amount || tx.price || 0);
    const platformFee = Math.round(grossAmount * 0.05);
    const affiliateRate = tx.affiliateId && Number(tx.affiliateCommission || 0) > 0 ? Number(tx.affiliateCommission) : 0;
    const affiliateFee = Math.round(grossAmount * (affiliateRate / 100));
    const netPayout = Math.max(0, grossAmount - platformFee - affiliateFee);

    setActionBusyId(targetDocId);
    try {
      // 1. Resolve merchant bank details from transaction or merchant's user profile
      let bankCode = tx.merchantBankCode || tx.bankCode || tx.sellerBankCode || '';
      let accountNumber = tx.merchantAccountNumber || tx.accountNumber || tx.sellerAccountNumber || '';
      let accountName = tx.merchantAccountName || tx.accountName || tx.sellerAccountName || tx.sellerName || 'BOLD.NG Merchant';

      const merchantUid = tx.sellerUid || tx.merchantId || tx.sellerId;
      if ((!bankCode || !accountNumber) && merchantUid) {
        const userSnap = await getDoc(doc(db, 'users', merchantUid));
        if (userSnap.exists()) {
          const u = userSnap.data();
          bankCode = bankCode || u.bankCode || u.bankDetails?.bankCode || '';
          accountNumber = accountNumber || u.accountNumber || u.bankDetails?.accountNumber || '';
          accountName = accountName || u.accountName || u.bankDetails?.accountName || u.businessName || u.fullName || 'BOLD.NG Merchant';
        }
      }

      if (!bankCode || !accountNumber) {
        alert('Cannot send Paystack payout: this merchant has not saved a verified bank account and bank code in Seller Dashboard -> Settings yet.');
        return;
      }

      const confirmed = window.confirm(
        `Send ₦${netPayout.toLocaleString('en-NG')} via Paystack to:\n\n` +
        `Account Name: ${accountName}\n` +
        `Account Number: ${accountNumber}\n` +
        `(Gross: ₦${grossAmount.toLocaleString('en-NG')} - 5% BOLD Fee: ₦${platformFee.toLocaleString('en-NG')})`
      );
      if (!confirmed) return;

      // 2. Trigger Paystack Transfer via /api/payout
      const res = await fetch('/api/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          txId: targetDocId,
          amountNaira: netPayout,
          bankCode,
          accountNumber,
          accountName,
          reason: `BOLD.NG Payout - ${tx.title || targetDocId}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Paystack payout request failed.');
      }

      // 3. Mark order Completed in Firestore with Paystack transfer reference
      await updateDoc(doc(db, 'transactions', targetDocId), {
        status: 'Completed',
        payoutStatus: data.status === 'otp' ? 'Pending Paystack OTP' : 'Paid via Paystack',
        paystackTransferCode: data.transferCode || '',
        paystackTransferRef: data.reference || '',
        netPayoutAmount: netPayout,
        platformFeeAmount: platformFee,
        releasedAt: new Date().toISOString(),
      });

      alert(
        data.status === 'otp'
          ? `Transfer initiated! Open Paystack Dashboard -> Transfers to enter your OTP (Ref: ${data.reference}).`
          : `Payout of ₦${netPayout.toLocaleString('en-NG')} sent to ${accountName} (Ref: ${data.reference}).`
      );
    } catch (err) {
      console.error('Error releasing escrow payout:', err);
      alert('Payout failed: ' + err.message);
    } finally {
      setActionBusyId(null);
    }
  };

  // Live Firestore Escrow Refund (for Disputed / Appealed orders)
  const handleRefundBuyer = async (tx) => {
    const targetDocId = tx.docId || tx.id;
    if (!targetDocId) return;
    const ok = window.confirm(
      `Refund ₦${Number(tx.amount || tx.price || 0).toLocaleString()} to the buyer for "${tx.title || targetDocId}"? This marks the order REFUNDED.`
    );
    if (!ok) return;

    setActionBusyId(targetDocId);
    try {
      await updateDoc(doc(db, 'transactions', targetDocId), {
        status: 'REFUNDED',
        payoutStatus: 'Refunded to Buyer',
        resolutionAction: 'Refunded to Buyer by CEO',
        refundedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error refunding buyer:', err);
      alert('Failed to refund buyer: ' + err.message);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleTakedownAndResolve = async (report) => {
    if (
      !window.confirm(
        `Delete "${report.productTitle}" from the marketplace and mark this report as Resolved?`
      )
    ) {
      return;
    }

    setActionBusyId(report.id);
    try {
      if (report.productId) {
        await deleteDoc(doc(db, 'products', report.productId));
      }
      await updateDoc(doc(db, 'reports', report.id), {
        status: 'Resolved',
        resolutionAction: 'Listing Removed by CEO',
        resolvedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error taking down listing:', err);
      alert('Failed to complete takedown: ' + err.message);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDismissReport = async (reportId) => {
    setActionBusyId(reportId);
    try {
      await updateDoc(doc(db, 'reports', reportId), {
        status: 'Dismissed',
        resolutionAction: 'Dismissed by CEO',
        resolvedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error dismissing report:', err);
      alert('Failed to dismiss report.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm('Permanently delete this report log?')) return;
    setActionBusyId(reportId);
    try {
      await deleteDoc(doc(db, 'reports', reportId));
    } catch (err) {
      console.error('Error deleting report:', err);
      alert('Failed to delete report.');
    } finally {
      setActionBusyId(null);
    }
  };

  const activeDeptObj = DEPARTMENTS.find((d) => d.id === selectedDepartment);
  const handleApproveAd = async (item) => {
    if (!item?.id) return;
    setActionBusyId(item.id);
    try {
      const days = Number(item.adDurationDays || 7);
      const adType = item.adType === 'sponsored' ? 'sponsored' : 'ad';
      const now = new Date();
      const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'active',
        adType,
        adApprovedAt: now.toISOString(),
        adExpiresAt: expires.toISOString(),
        adRejectionReason: '',
        promoTier: adType === 'sponsored' ? 'premium' : 'promoted',
        isPromoted: true,
        isPremium: adType === 'sponsored'
      });
      alert(`Approved! "${item.title}" is now live for ${days} days.`);
    } catch (err) {
      console.error('Error approving ad:', err);
      alert('Could not approve ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectAd = async (item) => {
    if (!item?.id) return;
    const reason = window.prompt('Reason for rejecting this ad (optional):', 'Payment transfer not yet confirmed') || 'Payment or listing requirements not met';
    setActionBusyId(item.id);
    try {
      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'rejected',
        adRejectionReason: reason,
        promoTier: 'none',
        isPromoted: false,
        isPremium: false
      });
      alert(`Rejected ad for "${item.title}".`);
    } catch (err) {
      console.error('Error rejecting ad:', err);
      alert('Could not reject ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#060B19] py-10 px-4 sm:px-6 lg:px-8 text-white">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2.5rem] p-8 shadow-2xl flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 bg-amber-500/10 blur-[90px] rounded-full pointer-events-none"></div>

          <div className="space-y-1 z-10">
            <span className="text-[11px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
              👑 Executive Command Center
            </span>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight mt-2">
              Bold.ng CEO Dashboard
            </h1>
            {isViceChairman && (
            <div className="inline-flex items-center gap-2 mt-2 mb-1 px-3 py-1 rounded-full bg-[#FF5A00]/15 border border-[#FF5A00]/40 text-[#FF5A00] text-[11px] font-black uppercase tracking-wider">
              <span>★</span> Vice Chairman Access &middot; Operational Oversight
            </div>
          )}
          <p className="text-slate-400 text-sm">
              Oversee Merchant Escrow releases, moderate buyer scam reports, manage departments, and monitor live activity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 z-10">
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className="flex items-center gap-2 text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 px-4 py-2.5 rounded-xl text-amber-300 cursor-pointer transition-colors"
            >
              <Activity size={14} /> Admin Activity Monitor
            </button>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('marketplace')}
              className="flex items-center gap-2 text-xs font-bold bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-4 py-2.5 rounded-xl text-slate-300 cursor-pointer transition-colors"
            >
              <ArrowLeft size={14} /> Marketplace
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
              <span>Escrow Volume</span>
              <DollarSign size={18} className="text-emerald-400" />
            </div>
            <p className="text-3xl font-black mt-3 font-mono">₦{totalEscrowVolume.toLocaleString()}</p>
            <p className="text-xs text-slate-500 mt-1">{transactions.length} merchant orders</p>
          </div>

          <div className="bg-[#0D152D] border border-white/[0.05] rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
              <span>Pending Scam Reports</span>
              <Flag size={18} className="text-red-400" />
            </div>
            <p className="text-3xl font-black mt-3 font-mono text-red-400">{pendingReportsCount}</p>
            <p className="text-xs text-slate-500 mt-1">{reports.length} total reports logged</p>
          </div>

          <div className="bg-[#0D152D] border border-white/[0.05] rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
              <span>Active Listings</span>
              <Package size={18} className="text-[#FF5A00]" />
            </div>
            <p className="text-3xl font-black mt-3 font-mono">{items.length}</p>
            <p className="text-xs text-slate-500 mt-1">Merchant & Solo items</p>
          </div>

          <div className="bg-[#0D152D] border border-white/[0.05] rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
              <span>Departments & Accounts</span>
              <Building2 size={18} className="text-blue-400" />
            </div>
            <p className="text-3xl font-black mt-3 font-mono">{DEPARTMENTS.length}</p>
            <p className="text-xs text-slate-500 mt-1">{usersList.length} registered accounts</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-[#0D152D] p-2 rounded-2xl border border-white/[0.05] w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('escrow')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'escrow' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck size={15} /> Escrow Vault ({transactions.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'reports' ? 'bg-red-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flag size={15} /> Scam Reports
            {pendingReportsCount > 0 && (
              <span className="bg-white text-red-600 text-[10px] font-black px-2 py-0.5 rounded-full">
                {pendingReportsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('departments');
              setSelectedDepartment(null);
            }}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'departments' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 size={15} /> Departments ({DEPARTMENTS.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'activity' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Activity size={15} /> Activity Monitor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ads')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'ads' ? 'bg-amber-500 text-[#0B132B] shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <DollarSign size={14} /> Ad Reviews ({adCampaigns.filter(a => a.adStatus === 'pending').length})
          </button>
          <button
            onClick={() => setActiveTab('blog')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'blog' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            Blog Manager
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('press')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'press' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            Press Releases
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dispute_chats')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'dispute_chats' ? 'bg-rose-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            Dispute Chats
          </button>

          <button
          onClick={() => setActiveTab('users')}
          className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'users' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
          }`}
        >
          Users ({(usersList || []).length})
        </button>
        <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'inventory' ? 'bg-[#FF5A00] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Package size={15} /> All Listings ({items.length})
          </button>
        </div>

        {/* TAB 1: ESCROW VAULT */}
        {activeTab === 'escrow' && (
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-4">
            <h2 className="text-xl font-black flex items-center gap-2">
              <ShieldCheck className="text-[#FF5A00]" size={22} /> Merchant Escrow Payout Queue
            </h2>

            {transactions.length === 0 ? (
              <p className="text-slate-400 text-sm py-12 text-center">No escrow transactions yet.</p>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => {
                  const txKey = tx.docId || tx.id;
                  const isBusy = actionBusyId === txKey;
  const handleApproveAd = async (item) => {
    if (!item?.id) return;
    setActionBusyId(item.id);
    try {
      const days = Number(item.adDurationDays || 7);
      const adType = item.adType === 'sponsored' ? 'sponsored' : 'ad';
      const now = new Date();
      const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'active',
        adType,
        adApprovedAt: now.toISOString(),
        adExpiresAt: expires.toISOString(),
        adRejectionReason: '',
        promoTier: adType === 'sponsored' ? 'premium' : 'promoted',
        isPromoted: true,
        isPremium: adType === 'sponsored'
      });
      alert(`Approved! "${item.title}" is now live for ${days} days.`);
    } catch (err) {
      console.error('Error approving ad:', err);
      alert('Could not approve ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectAd = async (item) => {
    if (!item?.id) return;
    const reason = window.prompt('Reason for rejecting this ad (optional):', 'Payment transfer not yet confirmed') || 'Payment or listing requirements not met';
    setActionBusyId(item.id);
    try {
      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'rejected',
        adRejectionReason: reason,
        promoTier: 'none',
        isPromoted: false,
        isPremium: false
      });
      alert(`Rejected ad for "${item.title}".`);
    } catch (err) {
      console.error('Error rejecting ad:', err);
      alert('Could not reject ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  return (
                    <div
                      key={txKey}
                      className="p-5 bg-white/[0.02] border border-white/[0.05] rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-[#FF5A00] font-bold">{tx.txRef || tx.id}</span>
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                              tx.status === 'Completed'
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                : tx.status === 'Disputed'
                                ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                                : tx.status === 'REFUNDED'
                                ? 'bg-slate-700/50 text-slate-300 border-slate-600'
                                : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                            }`}
                          >
                            {tx.status || 'In Escrow Vault'}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm text-white">{tx.title}</h3>
                      {tx.deliveryDetails && (
                        <div className="mt-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] text-slate-300 space-y-0.5">
                          <p className="font-bold text-[#FF5A00] uppercase text-[10px] tracking-wider">
                            Delivery &amp; Dispatch Details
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
                      )}
                      {tx.shippingInfo && (
                        <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300">
                          <span className="font-bold uppercase text-[10px] tracking-wider text-emerald-400">
                            Dispatch / Waybill:
                          </span>{' '}
                          <span className="font-mono">{tx.shippingInfo}</span>
                        </div>
                      )}
                        <p className="text-xs text-slate-400">
                          Hub: {tx.hub || 'Lagos Hub'} • Date: {tx.date || 'N/A'}
                          {tx.buyerEmail ? ` • Buyer: ${tx.buyerEmail}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="font-mono font-black text-lg text-white">
                          ₦{Number(tx.amount || tx.price || 0).toLocaleString()}
                        </span>
                        {tx.status !== 'Completed' && tx.status !== 'REFUNDED' && (isCeo ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {tx.status === 'Disputed' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleRefundBuyer(tx)}
                                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-black rounded-xl cursor-pointer transition-colors disabled:opacity-50"
                              >
                                {isBusy ? 'Processing...' : 'Refund Buyer'}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReleaseEscrow(tx)}
                              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl cursor-pointer transition-colors disabled:opacity-50"
                            >
                              {isBusy
                                ? 'Releasing...'
                                : tx.status === 'Disputed'
                                ? 'Release to Merchant'
                                : 'Approve Release'}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400">
                            CEO-Only Payout Action
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: BUYER SCAM REPORTS */}
        {activeTab === 'reports' && (
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <h2 className="text-xl font-black flex items-center gap-2">
                <AlertTriangle className="text-red-400" size={22} /> Buyer Scam & Listing Reports
              </h2>
              <p className="text-xs text-slate-400">Submitted live from ProductDetails.jsx</p>
            </div>

            {loadingReports ? (
              <div className="py-12 flex justify-center">
                <div className="w-7 h-7 border-4 border-[#FF5A00] border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-16 text-slate-400 space-y-2">
                <CheckCircle2 size={44} className="mx-auto text-emerald-500/60" />
                <p className="font-bold text-white">All Clear</p>
                <p className="text-xs">No buyer scam reports have been submitted yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reports.map((report) => {
                  const status = report.status || 'Pending';
                  const isBusy = actionBusyId === report.id;
  const handleApproveAd = async (item) => {
    if (!item?.id) return;
    setActionBusyId(item.id);
    try {
      const days = Number(item.adDurationDays || 7);
      const adType = item.adType === 'sponsored' ? 'sponsored' : 'ad';
      const now = new Date();
      const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'active',
        adType,
        adApprovedAt: now.toISOString(),
        adExpiresAt: expires.toISOString(),
        adRejectionReason: '',
        promoTier: adType === 'sponsored' ? 'premium' : 'promoted',
        isPromoted: true,
        isPremium: adType === 'sponsored'
      });
      alert(`Approved! "${item.title}" is now live for ${days} days.`);
    } catch (err) {
      console.error('Error approving ad:', err);
      alert('Could not approve ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectAd = async (item) => {
    if (!item?.id) return;
    const reason = window.prompt('Reason for rejecting this ad (optional):', 'Payment transfer not yet confirmed') || 'Payment or listing requirements not met';
    setActionBusyId(item.id);
    try {
      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'rejected',
        adRejectionReason: reason,
        promoTier: 'none',
        isPromoted: false,
        isPremium: false
      });
      alert(`Rejected ad for "${item.title}".`);
    } catch (err) {
      console.error('Error rejecting ad:', err);
      alert('Could not reject ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  return (
                    <div
                      key={report.id}
                      className="p-5 bg-white/[0.02] border border-white/[0.06] rounded-2xl space-y-4"
                    >
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                                status === 'Pending'
                                  ? 'bg-red-500/20 text-red-400 border-red-500/30'
                                  : status === 'Resolved'
                                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                  : 'bg-slate-700/50 text-slate-300 border-slate-600'
                              }`}
                            >
                              {status === 'Pending' ? <Clock size={10} /> : <CheckCircle2 size={10} />}
                              {status}
                            </span>
                            <span className="text-xs font-black text-amber-400">{report.reason}</span>
                          </div>

                          <h3 className="text-base font-black text-white">
                            {report.productTitle}{' '}
                            <span className="text-[#FF5A00] font-mono text-sm">
                              (₦{Number(report.productPrice || 0).toLocaleString()})
                            </span>
                          </h3>

                          <p className="text-xs text-slate-400">
                            Seller: <span className="text-slate-200 font-semibold">{report.sellerName}</span> ({report.sellerType}) •
                            Reported by: <span className="text-slate-200">{report.reporterEmail}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2 shrink-0">
                          {status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleTakedownAndResolve(report)}
                                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-black rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
                              >
                                <Trash2 size={13} /> Remove Listing & Resolve
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDismissReport(report.id)}
                                className="px-4 py-2 bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
                              >
                                <XCircle size={13} /> Dismiss
                              </button>
                            </>
                          )}
                          {isCeo && (<button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteReport(report.id)}
                            className="px-3 py-2 bg-white/5 hover:bg-red-500/20 text-slate-400 hover:text-red-400 text-xs font-bold rounded-xl cursor-pointer transition-colors disabled:opacity-50"
                            title="Delete Report Log"
                          >
                            <Trash2 size={14} />
                          </button>)}
                        </div>
                      </div>

                      {report.details && (
                        <div className="bg-[#060B19] border border-white/[0.05] rounded-xl p-3.5 text-xs text-slate-300">
                          <span className="text-slate-500 font-bold uppercase text-[10px] block mb-1">
                            Buyer Note:
                          </span>
                          {report.details}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CLICKABLE DEPARTMENTS WORKSPACE */}
        {activeTab === 'departments' && (
          <div className="space-y-6">
            {!selectedDepartment ? (
              <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <h2 className="text-xl font-black flex items-center gap-2">
                    <Building2 className="text-[#FF5A00]" size={22} /> Operational Departments
                  </h2>
                  <span className="text-xs text-slate-400">Click any department to open its workspace</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {DEPARTMENTS.map((dept) => (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => setSelectedDepartment(dept.id)}
                      className="text-left p-5 bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] hover:border-[#FF5A00]/50 rounded-2xl space-y-2.5 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-black text-base text-white group-hover:text-[#FF5A00] transition-colors">
                          {dept.name}
                        </h3>
                        <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${dept.badge}`}>
                          {dept.id}
                        </span>
                      </div>
                      <p className="text-xs text-amber-400 font-bold">{dept.lead}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{dept.scope}</p>
                      <div className="pt-2 flex items-center gap-1 text-xs font-bold text-[#FF5A00]">
                        Open Department <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/[0.06] pb-5">
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedDepartment(null)}
                      className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1.5 mb-2 cursor-pointer"
                    >
                      <ArrowLeft size={14} /> Back to All Departments
                    </button>
                    <h2 className="text-2xl font-black text-white">{activeDeptObj?.name}</h2>
                    <p className="text-xs text-amber-400 font-bold mt-0.5">{activeDeptObj?.lead}</p>
                  </div>
                  <span className={`text-xs font-black uppercase px-3 py-1.5 rounded-full border ${activeDeptObj?.badge}`}>
                    {activeDeptObj?.id}
                  </span>
                </div>

                {selectedDepartment === 'admin' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                        <Users size={16} className="text-blue-400" /> Registered Platform Accounts ({usersList.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('activity')}
                        className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
                      >
                        Open Live Telemetry Stream →
                      </button>
                    </div>
                    {usersList.length === 0 ? (
                      <p className="text-xs text-slate-400">No registered accounts found yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {usersList.map((u) => (
                          <div key={u.id} className="p-4 bg-white/[0.02] border border-white/[0.05] rounded-xl flex items-center justify-between">
                            <div className="min-w-0">
                              <p className="font-bold text-sm text-white truncate">{u.name}</p>
                              <p className="text-xs text-slate-400 truncate">{u.email}</p>
                            </div>
                            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300 shrink-0">
                              {u.role}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {selectedDepartment === 'finance' && (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-300">
                      Total Escrow Volume: <span className="font-mono font-black text-emerald-400">₦{totalEscrowVolume.toLocaleString()}</span> across {transactions.length} orders.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('escrow')}
                      className="px-5 py-2.5 bg-[#FF5A00] hover:bg-[#e05000] text-white text-xs font-black rounded-xl cursor-pointer"
                    >
                      Open Full Escrow Payout Queue
                    </button>
                  </div>
                )}

                {selectedDepartment === 'support' && (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-300">
                      Pending Scam Reports: <span className="font-mono font-black text-red-400">{pendingReportsCount}</span> ({reports.length} total logged).
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reports')}
                      className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-black rounded-xl cursor-pointer"
                    >
                      Open Scam Moderation Queue
                    </button>
                  </div>
                )}

                {selectedDepartment === 'logistics' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {['Lagos Hub', 'Abuja Hub', 'Port Harcourt Hub'].map((hub) => {
                      const hubItems = items.filter((i) => (i.location || '').toLowerCase().includes(hub.split(' ')[0].toLowerCase()));
  const handleApproveAd = async (item) => {
    if (!item?.id) return;
    setActionBusyId(item.id);
    try {
      const days = Number(item.adDurationDays || 7);
      const adType = item.adType === 'sponsored' ? 'sponsored' : 'ad';
      const now = new Date();
      const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'active',
        adType,
        adApprovedAt: now.toISOString(),
        adExpiresAt: expires.toISOString(),
        adRejectionReason: '',
        promoTier: adType === 'sponsored' ? 'premium' : 'promoted',
        isPromoted: true,
        isPremium: adType === 'sponsored'
      });
      alert(`Approved! "${item.title}" is now live for ${days} days.`);
    } catch (err) {
      console.error('Error approving ad:', err);
      alert('Could not approve ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectAd = async (item) => {
    if (!item?.id) return;
    const reason = window.prompt('Reason for rejecting this ad (optional):', 'Payment transfer not yet confirmed') || 'Payment or listing requirements not met';
    setActionBusyId(item.id);
    try {
      await updateDoc(doc(db, 'products', item.id), {
        adStatus: 'rejected',
        adRejectionReason: reason,
        promoTier: 'none',
        isPromoted: false,
        isPremium: false
      });
      alert(`Rejected ad for "${item.title}".`);
    } catch (err) {
      console.error('Error rejecting ad:', err);
      alert('Could not reject ad. Check Firestore permissions and console.');
    } finally {
      setActionBusyId(null);
    }
  };

  return (
                        <div key={hub} className="p-5 bg-white/[0.02] border border-white/[0.06] rounded-2xl space-y-2">
                          <h4 className="font-black text-white">{hub}</h4>
                          <p className="text-2xl font-mono font-black text-[#FF5A00]">{hubItems.length}</p>
                          <p className="text-xs text-slate-400">Active listings in this region</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: EMBEDDED LIVE ACTIVITY MONITOR */}
        {activeTab === 'activity' && (
          <div className="rounded-[2rem] overflow-hidden border border-white/[0.05]">
            <AdminActivityMonitor onNavigate={() => setActiveTab('escrow')} />
          </div>
        )}

        {/* TAB 5: AD APPROVALS & LIVE PERFORMANCE MONITOR */}
        {activeTab === 'blog' && <CeoBlogManager key="blog" mode="blog" />}
        {activeTab === 'press' && <CeoBlogManager key="press" mode="press" />}
        {activeTab === 'dispute_chats' && <CeoDisputeChatAudit />}
        {activeTab === 'ads' && (() => {
          const nowMs = Date.now();
          const enrichedAds = adCampaigns.map((entry) => {
            const promo = entry.promotionSettings;
            const expDate = promo?.expiresAt || entry.adExpiresAt || null;
            const expMs = expDate ? new Date(expDate).getTime() : null;
            const isLive = Boolean(promo?.active) || entry.adStatus === 'active';
            const isExpired = isLive && expMs && !Number.isNaN(expMs) && expMs <= nowMs;
            const effectiveStatus = isExpired ? 'expired' : (isLive ? 'active' : entry.adStatus);
            const views = Number(entry.views || 0) + Number(promo?.impressions ?? entry.adViews ?? 0);
            const clicks = Number(entry.clicks || 0) + Number(promo?.clicks ?? entry.adContactClicks ?? 0);
            const ctr = views > 0 ? ((clicks / views) * 100).toFixed(1) : '0.0';
            return { ...entry, effectiveStatus, views, clicks, ctr };
          });

          const totalActive = enrichedAds.filter((a) => a.effectiveStatus === 'active').length;
          const totalViews = enrichedAds.reduce((acc, a) => acc + a.views, 0);
          const totalClicks = enrichedAds.reduce((acc, a) => acc + a.clicks, 0);
          const avgCtr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : '0.0';

          const buildPromoText = (ad) => {
            const adId = ad.id || ad.docId;
            const priceText = `₦${Number(ad.price || 0).toLocaleString('en-NG')}`;
            const locText = ad.location || ad.adTargetLocation || 'Nigeria';
            const link = `https://thebold.com.ng/product/${adId}`;
            return `🔥 VERIFIED DEAL ON BOLD.NG!\n\n📦 ${ad.title}\n💰 Price: ${priceText}\n📍 Location: ${locText}\n🛡️ Buy safely or contact the seller directly on Bold.ng\n\n👉 View listing now: ${link}`;
          };

          const handleShareDeal = async (ad) => {
            const promoText = buildPromoText(ad);
            try {
              await navigator.clipboard.writeText(promoText);
              alert(`Copied ready-to-post promo for "${ad.title}"!\n\nPaste it directly into WhatsApp Status, WhatsApp Channels, or Facebook Groups.`);
            } catch (err) {
              console.error('Clipboard copy failed:', err);
              window.prompt('Copy this promo message:', promoText);
            }
          };

          return (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-white uppercase tracking-wider">
                    Sponsored & Ad Review + Performance Monitor
                  </h2>
                  <p className="text-xs text-slate-400">
                    Audit live views, buyer clicks, and expiration status to resolve seller performance questions transparently
                  </p>
                </div>
              </div>

              {/* Ad Delivery Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#111C3A] border border-slate-800 rounded-2xl p-4">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Live Running Ads</div>
                  <div className="text-2xl font-black text-emerald-400 mt-1">{totalActive}</div>
                </div>
                <div className="bg-[#111C3A] border border-slate-800 rounded-2xl p-4">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Ad Views</div>
                  <div className="text-2xl font-black text-white mt-1">{totalViews.toLocaleString()}</div>
                </div>
                <div className="bg-[#111C3A] border border-slate-800 rounded-2xl p-4">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Buyer Clicks</div>
                  <div className="text-2xl font-black text-[#FF5A00] mt-1">{totalClicks.toLocaleString()}</div>
                </div>
                <div className="bg-[#111C3A] border border-slate-800 rounded-2xl p-4">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Engagement CTR</div>
                  <div className="text-2xl font-black text-sky-400 mt-1">{avgCtr}%</div>
                </div>
              </div>

              {enrichedAds.length === 0 ? (
                <div className="bg-[#111C3A] border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
                  No ad campaigns submitted yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {enrichedAds.map((item) => (
                    <div key={item.id} className="bg-[#111C3A] border border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="text-sm font-black text-white">{item.title}</div>
                          <div className="text-xs text-slate-400">
                            {item.sellerName || item.businessName || 'Seller'} • {item.adTargetLocation || 'All Nigeria'}
                          </div>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full shrink-0 ${
                          item.effectiveStatus === 'pending' ? 'bg-amber-500/20 text-amber-300' :
                          item.effectiveStatus === 'active' ? 'bg-emerald-500/20 text-emerald-300' :
                          item.effectiveStatus === 'expired' ? 'bg-slate-600/30 text-slate-300' :
                          'bg-red-500/20 text-red-300'
                        }`}>
                          {item.effectiveStatus}
                        </span>
                      </div>

                      {/* Live Delivery & Performance Telemetry */}
                      <div className="grid grid-cols-3 gap-2 text-center bg-[#060B19] p-2.5 rounded-xl border border-slate-800/80">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold">Views</div>
                          <div className="text-sm font-black text-white">{item.views.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold">Buyer Clicks</div>
                          <div className="text-sm font-black text-[#FF5A00]">{item.clicks.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-bold">Click Rate</div>
                          <div className="text-sm font-black text-emerald-400">{item.ctr}%</div>
                        </div>
                      </div>

{/* Audience Demographics Summary */}
                      {item.adDemo && (
                        <div className="bg-[#060B19] border border-slate-800/80 rounded-xl p-2.5 text-[11px] space-y-1">
                          <div className="text-[10px] font-black uppercase tracking-wider text-sky-400">
                            Audience Breakdown
                          </div>
                          <div className="text-slate-300">
                            <span className="text-slate-500">Locations:</span>{' '}
                            {Object.entries(item.adDemo.viewLocations || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v})`).join(', ') || 'N/A'}
                          </div>
                          <div className="text-slate-300">
                            <span className="text-slate-500">Engaged:</span>{' '}
                            {Object.entries(item.adDemo.clickLocations || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v})`).join(', ') || 'None yet'}
                          </div>
                          <div className="flex flex-wrap gap-3 text-slate-300">
                            <span>
                              <span className="text-slate-500">Sex:</span>{' '}
                              {Object.entries(item.adDemo.viewSex || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} (${v})`).join(', ') || 'N/A'}
                            </span>
                            <span>
                              <span className="text-slate-500">Age:</span>{' '}
                              {Object.entries(item.adDemo.viewAge || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} (${v})`).join(', ') || 'N/A'}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-xs bg-[#0B132B] p-3 rounded-xl border border-slate-800">
                        <div><span className="text-slate-400">Plan:</span> <strong className="text-white uppercase">{item.adType || 'ad'}</strong></div>
                        <div><span className="text-slate-400">Duration:</span> <strong className="text-white">{item.adDurationDays || 7} Days</strong></div>
                        <div><span className="text-slate-400">Amount:</span> <strong className="text-[#FF5A00]">₦{Number(item.adAmountNaira || 0).toLocaleString()}</strong></div>
                        <div>
                          <span className="text-slate-400">Expires:</span>{' '}
                          <strong className="text-white">
                            {item.adExpiresAt ? new Date(item.adExpiresAt).toLocaleDateString() : 'Not started'}
                          </strong>
                        </div>
                        <div><span className="text-slate-400">Ref:</span> <strong className="text-white break-all">{item.adPaymentRef || 'N/A'}</strong></div>
                        <div><span className="text-slate-400">Sender:</span> <strong className="text-white">{item.adSenderName || 'N/A'}</strong></div>
                        {(() => {
                          const totalAmt = Number(item.adAmountNaira || 0);
                          const totalDays = Math.max(1, Number(item.adDurationDays || 7));
                          const dailyRate = Math.round(totalAmt / totalDays);
                          const dayMs = 24 * 60 * 60 * 1000;
                          const msRem = item.adExpiresAt ? Math.max(0, new Date(item.adExpiresAt).getTime() - Date.now()) : totalDays * dayMs;
                          const remDays = item.adStatus === 'pending' ? totalDays : Math.min(totalDays, Math.ceil(msRem / dayMs));
                          const usedDays = Math.max(0, totalDays - remDays);
                          const earnedAmt = remDays === 0 ? totalAmt : Math.min(totalAmt, Math.round((usedDays / totalDays) * totalAmt));
                          const deferredAmt = Math.max(0, totalAmt - earnedAmt);
                          const externalReachAmt = Math.round(totalAmt * 0.7);
                          const platformFeeAmt = Math.max(0, totalAmt - externalReachAmt);
                          const pct = Math.min(100, Math.round((usedDays / totalDays) * 100));
                          return (
                            <div className="col-span-2 mt-1 pt-2 border-t border-slate-800 space-y-1.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-slate-400 font-bold uppercase">Promo Spend Breakdown ({usedDays}/{totalDays}d)</span>
                                <span className="text-[#FF5A00] font-black">&#8358;{dailyRate.toLocaleString()}/day</span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${pct}%` }} />
                              </div>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-emerald-400 font-bold">Delivered: &#8358;{earnedAmt.toLocaleString()}</span>
                                <span className="text-slate-300 font-bold">Remaining: &#8358;{deferredAmt.toLocaleString()} ({remDays}d left)</span>
                              </div>
                              <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-800/80">
                                <span className="text-sky-300 font-bold">External Reach (70%): &#8358;{externalReachAmt.toLocaleString()}</span>
                                <span className="text-amber-300 font-bold">Platform Fee (30%): &#8358;{platformFeeAmt.toLocaleString()}</span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {item.effectiveStatus === 'active' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleShareDeal(item)}
                            className="flex-1 bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-colors"
                          >
                            📋 Share Deal (Copy)
                          </button>
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(buildPromoText(item))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-black py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center transition-colors"
                          >
                            💬 WhatsApp
                          </a>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={actionBusyId === item.id}
                          onClick={() => handleApproveAd(item)}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-black py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                        >
                          {item.effectiveStatus === 'active' || item.effectiveStatus === 'expired' ? 'Renew / Re-Activate' : 'Approve & Go Live'}
                        </button>
                          <button
                            type="button"
                            disabled={actionBusyId === item.id}
                            onClick={async () => {
                              if (!item?.id) return;
                              setActionBusyId(item.id);
                              try {
                                const isSpotlightActive = item.adStatus === 'active';
                                const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
                                await updateDoc(doc(db, 'products', item.id), isSpotlightActive
                                  ? {
                                      adStatus: 'paused',
                                      isPromoted: false,
                                      isPremium: false
                                    }
                                  : {
                                      adStatus: 'active',
                                      adType: 'sponsored',
                                      boostWeight: 100,
                                      adExpiresAt: item.adExpiresAt || expires,
                                      promoTier: 'premium',
                                      isPromoted: true,
                                      isPremium: true
                                    });
                              } catch (err) {
                                console.error('Spotlight toggle error:', err);
                                alert('Could not update Spotlight status. Check Firestore permissions.');
                              } finally {
                                setActionBusyId(null);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                              item.adStatus === 'active'
                                ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            }`}
                          >
                            {item.adStatus === 'active' ? 'Remove Spotlight' : 'Pin to Spotlight'}
                          </button>
                        <button
                          type="button"
                          disabled={actionBusyId === item.id}
                          onClick={() => handleRejectAd(item)}
                          className="flex-1 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 font-black py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB: REGISTERED USERS DIRECTORY (FRAUD TRACKING) */}
      {activeTab === 'users' && (() => {
        const q = userSearch.trim().toLowerCase();
        const sortedUsers = [...(usersList || [])]
          .sort((a, b) => {
            const tA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt || 0).getTime();
            const tB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt || 0).getTime();
            return tB - tA;
          })
          .filter((u) => {
            if (!q) return true;
            const hay = [
              u.fullName, u.name, u.displayName, u.businessName,
              u.email, u.phone, u.whatsapp, u.role, u.id, u.uid, u.location, u.state
            ].filter(Boolean).join(' ').toLowerCase();
            return hay.includes(q);
          });

        return (
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-white">
                  Registered Users Directory ({sortedUsers.length})
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Live list of all registered accounts (newest signups first) for verification and fraud tracking.
                </p>
              </div>
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, phone, UID, or role..."
                className="w-full sm:w-80 rounded-xl bg-[#060B19] border border-white/10 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#FF5A00]"
              />
            </div>

            {sortedUsers.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No matching registered users found.
              </div>
            ) : (
              <div className="space-y-3">
                {sortedUsers.map((u) => {
                  const uid = u.uid || u.id || 'N/A';
                  const displayName = u.fullName || u.name || u.displayName || u.businessName || 'Unnamed User';
                  const phone = u.phone || u.whatsapp || u.phoneNumber || '';
                  const joinedMs = u.createdAt?.seconds
                    ? u.createdAt.seconds * 1000
                    : u.createdAt ? new Date(u.createdAt).getTime() : null;
                  const joinedStr = joinedMs && !Number.isNaN(joinedMs)
                    ? new Date(joinedMs).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })
                    : 'Date not recorded';

                  return (
                    <div
                      key={uid}
                      className="p-4 bg-white/[0.02] border border-white/[0.06] rounded-2xl flex flex-col gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-white">{displayName}</span>
                          <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#FF5A00]/15 text-[#FF5A00] border border-[#FF5A00]/30">
                            {u.role || 'BUYER'}
                          </span>
                          {u.businessName && u.businessName !== displayName && (
                            <span className="text-[11px] text-slate-300 font-semibold">
                              ({u.businessName})
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                          {u.email && (
                            <a href={`mailto:${u.email}`} className="text-blue-400 hover:underline">
                              {u.email}
                            </a>
                          )}
                          {phone && (
                            <a href={`tel:${phone}`} className="text-emerald-400 hover:underline font-mono">
                              {phone}
                            </a>
                          )}
                          {(u.location || u.state) && (
                            <span className="text-slate-400">
                              {[u.location, u.state].filter(Boolean).join(', ')}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-500 font-mono">
                          UID: {uid} &middot; Joined: {joinedStr}
                        </div>
                      </div>
                      <CeoKycVerifier targetUser={u} uid={uid} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {activeTab === 'inventory' && (
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-4">
            <h2 className="text-xl font-black flex items-center gap-2">
              <Package className="text-[#FF5A00]" size={22} /> Live Marketplace Inventory
            </h2>
            {items.length === 0 ? (
              <p className="text-slate-400 text-sm py-12 text-center">No active listings on the marketplace yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                  <div
                    key={item.id || item.docId}
                    className="p-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl flex items-center gap-4"
                  >
                    <div className="w-16 h-16 bg-[#060B19] rounded-xl overflow-hidden flex items-center justify-center shrink-0">
                      {item.img?.startsWith('http') ? (
                        <img src={item.img} alt={item.title} className="w-full h-full object-contain p-1" />
                      ) : (
                        <span className="text-2xl">{item.img || '📦'}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-white truncate">{item.title}</p>
                      <p className="text-xs font-mono text-[#FF5A00] font-bold">
                        ₦{Number(item.price || 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {item.sellerType === 'solo' ? '👤 Solo' : '🏢 Merchant'} • {item.location || 'Nigeria'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}