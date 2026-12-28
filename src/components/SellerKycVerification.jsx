import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ShieldCheck, Lock, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';

const maskNin = (val) => {
  const s = String(val || '').trim();
  if (s.length < 4) return '';
  return `${'*'.repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`;
};

export default function SellerKycVerification({ db, uid, userEmail = '' }) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [legalName, setLegalName] = useState('');
  const [verificationType, setVerificationType] = useState('nin');
  const [ninInput, setNinInput] = useState('');
  const [savedNin, setSavedNin] = useState('');
  const [cacNumber, setCacNumber] = useState('');

  const [privateStatus, setPrivateStatus] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittedAt, setSubmittedAt] = useState('');
  const [publicBadges, setPublicBadges] = useState({
    isVerified: false,
    ninVerified: false,
    cacVerified: false,
    kycStatus: ''
  });

  useEffect(() => {
    if (!db || !uid) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const loadKyc = async () => {
      setLoading(true);
      try {
        const [userSnap, kycSnap] = await Promise.all([
          getDoc(doc(db, 'users', uid)),
          getDoc(doc(db, 'users', uid, 'private', 'kyc'))
        ]);

        if (cancelled) return;

        if (userSnap.exists()) {
          const u = userSnap.data();
          setPublicBadges({
            isVerified: Boolean(u.isVerified || u.verified),
            ninVerified: Boolean(u.ninVerified),
            cacVerified: Boolean(u.cacVerified),
            kycStatus: String(u.kycStatus || '').toLowerCase()
          });
        }

        if (kycSnap.exists()) {
          const k = kycSnap.data();
          setLegalName(k.legalName || '');
          setVerificationType(k.verificationType || (k.cacNumber && k.nin ? 'both' : k.cacNumber ? 'cac' : 'nin'));
          setSavedNin(k.nin || '');
          setCacNumber(k.cacNumber || '');
          setPrivateStatus(String(k.verificationStatus || '').toLowerCase());
          setRejectionReason(k.kycRejectionReason || '');
          setSubmittedAt(k.kycSubmittedAt || '');
        }
      } catch (err) {
        console.error('Failed to load seller KYC:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadKyc();
    return () => {
      cancelled = true;
    };
  }, [db, uid]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    setErrorMsg('');

    const cleanLegalName = legalName.trim();
    const cleanNin = ninInput.trim() || savedNin.trim();
    const cleanCac = cacNumber.trim().toUpperCase();

    if (cleanLegalName.length < 3) {
      setErrorMsg('Please enter your full legal name or registered business name.');
      return;
    }

    if (verificationType === 'nin' || verificationType === 'both') {
      if (!/^\d{11}$/.test(cleanNin)) {
        setErrorMsg('Please enter a valid 11-digit NIN.');
        return;
      }
    }

    if (verificationType === 'cac' || verificationType === 'both') {
      if (!/^(RC|BN|IT|LP|LLP)?[\s-]*\d{4,}$/i.test(cleanCac)) {
        setErrorMsg('Please enter a valid CAC number (for example: RC 1234567 or BN 1234567).');
        return;
      }
    }

    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      const payload = {
        legalName: cleanLegalName,
        verificationType,
        verificationStatus: 'pending',
        kycRejectionReason: '',
        kycSubmittedAt: nowIso,
        email: userEmail || '',
        updatedAt: nowIso
      };

      if (verificationType === 'nin' || verificationType === 'both') {
        payload.nin = cleanNin;
      } else if (savedNin) {
        payload.nin = savedNin;
      }

      if (verificationType === 'cac' || verificationType === 'both') {
        payload.cacNumber = cleanCac;
      }

      // Write ONLY to the locked owner+CEO private KYC vault
      await setDoc(doc(db, 'users', uid, 'private', 'kyc'), payload, { merge: true });

      if (payload.nin) setSavedNin(payload.nin);
      if (payload.cacNumber) setCacNumber(payload.cacNumber);
      setNinInput('');
      setPrivateStatus('pending');
      setRejectionReason('');
      setSubmittedAt(nowIso);
      setSavedMsg('Submitted privately! Bold.ng Admin will review your NIN/CAC details and activate your Verified badge.');
    } catch (err) {
      console.error('Failed to submit KYC:', err);
      setErrorMsg(`Could not submit verification: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const badgeLabel =
    publicBadges.ninVerified && publicBadges.cacVerified
      ? 'NIN + CAC Verified'
      : publicBadges.cacVerified
      ? 'CAC Verified'
      : publicBadges.ninVerified
      ? 'NIN Verified'
      : publicBadges.isVerified
      ? 'Verified Seller'
      : '';

  if (loading) {
    return (
      <div className="bg-[#0D152D] p-6 rounded-[2rem] border border-white/[0.04] text-xs text-slate-400">
        Loading identity verification status...
      </div>
    );
  }

  return (
    <div className="bg-[#0D152D] p-6 sm:p-8 rounded-[2rem] border border-white/[0.04] shadow-2xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#FF5A00]">
            <Lock size={12} /> Private Vault (Never Shown Publicly)
          </div>
          <h3 className="text-xl font-black text-white mt-0.5 flex items-center gap-2">
            <ShieldCheck size={20} className="text-emerald-400" /> Verified Seller Badge (NIN / CAC)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Submit your NIN or CAC registration number to earn a trust badge on your store and product listings.
          </p>
        </div>

        {badgeLabel ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black shrink-0">
            <CheckCircle2 size={14} /> {badgeLabel}
          </span>
        ) : privateStatus === 'pending' ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-black shrink-0">
            <Clock size={14} /> Pending Review
          </span>
        ) : privateStatus === 'rejected' ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-black shrink-0">
            <AlertTriangle size={14} /> Action Needed
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold shrink-0">
            Not Verified Yet
          </span>
        )}
      </div>

      {privateStatus === 'rejected' && rejectionReason && (
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-200 p-3.5 rounded-xl text-xs">
          <strong>Admin note:</strong> {rejectionReason}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-400">Verification Type</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: 'nin', label: 'Individual (NIN)' },
              { id: 'cac', label: 'Business (CAC)' },
              { id: 'both', label: 'Both (NIN + CAC)' }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVerificationType(opt.id)}
                className={`px-3 py-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                  verificationType === opt.id
                    ? 'bg-[#FF5A00]/20 border-[#FF5A00] text-white'
                    : 'bg-[#060B19] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400">
            Full Legal Name / CAC Registered Business Name
          </label>
          <input
            type="text"
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            placeholder="Must match the name on your NIN or CAC certificate"
            className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#FF5A00]"
          />
        </div>

        {(verificationType === 'nin' || verificationType === 'both') && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400">
              NIN (11 digits)
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={11}
              value={ninInput}
              onChange={(e) => setNinInput(e.target.value.replace(/\D/g, '').slice(0, 11))}
              placeholder={savedNin ? `On file: ${maskNin(savedNin)} (enter to replace)` : 'Enter your 11-digit NIN'}
              className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-[#FF5A00]"
            />
            {savedNin && (
              <p className="text-[11px] text-emerald-400 font-mono">
                NIN saved privately on file: {maskNin(savedNin)}
              </p>
            )}
          </div>
        )}

        {(verificationType === 'cac' || verificationType === 'both') && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400">
              CAC Registration Number (RC / BN)
            </label>
            <input
              type="text"
              value={cacNumber}
              onChange={(e) => setCacNumber(e.target.value)}
              placeholder="e.g. RC 1234567 or BN 1234567"
              className="w-full bg-[#060B19] border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-mono uppercase focus:outline-none focus:border-[#FF5A00]"
            />
          </div>
        )}

        {savedMsg && (
          <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 p-3.5 rounded-xl text-xs font-bold flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" /> {savedMsg}
          </div>
        )}

        {errorMsg && (
          <div className="bg-rose-500/15 border border-rose-500/30 text-rose-300 p-3.5 rounded-xl text-xs font-bold flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" /> {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm cursor-pointer"
        >
          <ShieldCheck size={17} />
          {submitting
            ? 'Submitting Securely...'
            : badgeLabel
            ? 'Update & Resubmit for Re-Verification'
            : privateStatus === 'pending'
            ? 'Update Submitted KYC Details'
            : 'Submit for Verified Badge'}
        </button>

        {submittedAt && (
          <p className="text-[11px] text-slate-500 text-center">
            Last submitted: {new Date(submittedAt).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
        )}
      </form>
    </div>
  );
}