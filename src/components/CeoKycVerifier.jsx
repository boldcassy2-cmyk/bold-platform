import React, { useState } from 'react';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { ShieldCheck, CheckCircle2, XCircle, Eye, EyeOff, Lock, AlertTriangle } from 'lucide-react';

const maskNin = (val) => {
  const s = String(val || '').trim();
  if (s.length < 4) return 'Not provided';
  return `${'*'.repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`;
};

export default function CeoKycVerifier({ targetUser, uid }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showNin, setShowNin] = useState(false);
  const [kycData, setKycData] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [badges, setBadges] = useState({
    isVerified: Boolean(targetUser?.isVerified || targetUser?.verified),
    ninVerified: Boolean(targetUser?.ninVerified),
    cacVerified: Boolean(targetUser?.cacVerified),
    kycStatus: String(targetUser?.kycStatus || '').toLowerCase()
  });

  if (!uid || uid === 'N/A') return null;

  const loadPrivateKyc = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'private', 'kyc'));
      if (snap.exists()) {
        const d = snap.data();
        setKycData(d);
        setRejectReason(d.kycRejectionReason || '');
      } else {
        setKycData({});
      }
    } catch (err) {
      console.error('CEO KYC load error:', err);
      setErrorMsg(`Cannot load private KYC: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleOpen = () => {
    const next = !open;
    setOpen(next);
    setStatusMsg('');
    setErrorMsg('');
    if (next && kycData === null) {
      loadPrivateKyc();
    }
  };

  const syncSellerProducts = async (badgePatch) => {
    const [s1, s2, s3] = await Promise.all([
      getDocs(query(collection(db, 'products'), where('sellerId', '==', uid))),
      getDocs(query(collection(db, 'products'), where('merchantId', '==', uid))),
      getDocs(query(collection(db, 'products'), where('ownerUid', '==', uid)))
    ]);

    const refMap = new Map();
    [s1, s2, s3].forEach((snap) => {
      snap.docs.forEach((d) => refMap.set(d.id, d.ref));
    });

    await Promise.all(
      Array.from(refMap.values()).map((ref) => updateDoc(ref, badgePatch))
    );

    return refMap.size;
  };

  const applyDecision = async (action) => {
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');

    try {
      let nextNin = badges.ninVerified;
      let nextCac = badges.cacVerified;
      let nextVerified = false;
      let nextStatus = 'pending';
      let reason = '';

      if (action === 'verify_nin') {
        nextNin = true;
        nextVerified = true;
        nextStatus = 'verified';
      } else if (action === 'verify_cac') {
        nextCac = true;
        nextVerified = true;
        nextStatus = 'verified';
      } else if (action === 'verify_both') {
        nextNin = true;
        nextCac = true;
        nextVerified = true;
        nextStatus = 'verified';
      } else if (action === 'reject') {
        nextNin = false;
        nextCac = false;
        nextVerified = false;
        nextStatus = 'rejected';
        reason = rejectReason.trim() || 'Details could not be verified. Please check your NIN/CAC and resubmit.';
      } else if (action === 'revoke') {
        nextNin = false;
        nextCac = false;
        nextVerified = false;
        nextStatus = 'revoked';
        reason = rejectReason.trim() || '';
      }

      const nowIso = new Date().toISOString();

      await setDoc(
        doc(db, 'users', uid),
        {
          isVerified: nextVerified,
          verified: nextVerified,
          ninVerified: nextNin,
          cacVerified: nextCac,
          kycStatus: nextStatus,
          kycReviewedAt: nowIso
        },
        { merge: true }
      );

      await setDoc(
        doc(db, 'users', uid, 'private', 'kyc'),
        {
          verificationStatus: nextStatus,
          kycRejectionReason: reason,
          reviewedAt: nowIso,
          reviewedBy: auth.currentUser?.email || 'CEO'
        },
        { merge: true }
      );

      let syncedCount = 0;
      try {
        syncedCount = await syncSellerProducts({
          isVerified: nextVerified,
          ninVerified: nextNin,
          cacVerified: nextCac
        });
      } catch (prodErr) {
        console.error('Product badge sync warning:', prodErr);
        setErrorMsg(`User updated, but product sync failed: ${prodErr.message}`);
      }

      setBadges({
        isVerified: nextVerified,
        ninVerified: nextNin,
        cacVerified: nextCac,
        kycStatus: nextStatus
      });
      setKycData((prev) => ({
        ...(prev || {}),
        verificationStatus: nextStatus,
        kycRejectionReason: reason
      }));
      setStatusMsg(
        `Saved (${nextStatus.toUpperCase()}) & synced ${syncedCount} listing${syncedCount === 1 ? '' : 's'}.`
      );
    } catch (err) {
      console.error('CEO KYC decision failed:', err);
      setErrorMsg(`Update failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-1.5">
          {badges.ninVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase">
              <CheckCircle2 size={11} /> NIN Verified
            </span>
          )}
          {badges.cacVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[10px] font-black uppercase">
              <CheckCircle2 size={11} /> CAC Verified
            </span>
          )}
          {!badges.ninVerified && !badges.cacVerified && badges.isVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase">
              <CheckCircle2 size={11} /> Verified
            </span>
          )}
          {!badges.isVerified && badges.kycStatus === 'rejected' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-black uppercase">
              <XCircle size={11} /> Rejected
            </span>
          )}
          {!badges.isVerified && badges.kycStatus !== 'rejected' && (
            <span className="text-[10px] font-bold uppercase text-slate-500">
              Unverified Seller
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleOpen}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-[#FF5A00] text-white text-[11px] font-black transition-colors cursor-pointer"
        >
          <ShieldCheck size={13} /> {open ? 'Close KYC' : 'Review NIN / CAC'}
        </button>
      </div>

      {open && (
        <div className="bg-[#060B19] border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-rose-300">
              <Lock size={11} /> CEO-Only Private KYC Vault
            </span>
            {kycData?.verificationStatus && (
              <span className="text-[10px] font-black uppercase text-amber-300">
                Status: {kycData.verificationStatus}
              </span>
            )}
          </div>

          {loading ? (
            <div className="text-slate-400 py-3">Loading private KYC record...</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-300">
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-bold">Legal / Business Name</div>
                  <div className="font-bold text-white mt-0.5">{kycData?.legalName || 'Not submitted'}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-bold">Verification Type</div>
                  <div className="font-bold uppercase text-white mt-0.5">{kycData?.verificationType || 'Not specified'}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-bold">NIN</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-white">
                      {kycData?.nin ? (showNin ? kycData.nin : maskNin(kycData.nin)) : 'Not provided'}
                    </span>
                    {kycData?.nin && (
                      <button
                        type="button"
                        onClick={() => setShowNin((v) => !v)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                        title={showNin ? 'Hide NIN' : 'Show NIN'}
                      >
                        {showNin ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-bold">CAC RC / BN</div>
                  <div className="font-mono text-white mt-0.5">{kycData?.cacNumber || 'Not provided'}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-[10px] uppercase text-slate-500 font-bold">Private Home Address</div>
                  <div className="text-slate-200 mt-0.5">{kycData?.homeAddress || 'Not provided'}</div>
                </div>
              </div>

              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Optional admin note if rejecting (shown privately to seller)..."
                className="w-full bg-[#0D152D] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF5A00]"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => applyDecision('verify_nin')}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-[11px] cursor-pointer"
                >
                  Approve NIN
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => applyDecision('verify_cac')}
                  className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-black text-[11px] cursor-pointer"
                >
                  Approve CAC
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => applyDecision('verify_both')}
                  className="px-3 py-2 rounded-xl bg-[#FF5A00] hover:bg-[#e05000] disabled:opacity-50 text-white font-black text-[11px] cursor-pointer"
                >
                  Approve Both
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => applyDecision('reject')}
                  className="px-3 py-2 rounded-xl bg-rose-600/80 hover:bg-rose-600 disabled:opacity-50 text-white font-black text-[11px] cursor-pointer"
                >
                  Reject
                </button>
                {badges.isVerified && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => applyDecision('revoke')}
                    className="px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white font-black text-[11px] cursor-pointer"
                  >
                    Revoke Badge
                  </button>
                )}
              </div>

              {statusMsg && (
                <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 size={14} /> {statusMsg}
                </div>
              )}
              {errorMsg && (
                <div className="text-rose-400 font-bold flex items-center gap-1.5">
                  <AlertTriangle size={14} /> {errorMsg}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}