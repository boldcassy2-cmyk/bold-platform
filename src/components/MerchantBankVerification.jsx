import React, { useEffect, useMemo, useRef, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

const POPULAR_BANK_CODES = [
  '058',    // GTBank
  '044',    // Access Bank
  '057',    // Zenith Bank
  '033',    // UBA
  '011',    // First Bank
  '999992', // OPay
  '999991', // PalmPay
  '50515',  // Moniepoint MFB
  '50211',  // Kuda Bank
];

export default function MerchantBankVerification({ db, uid, onVerified }) {
  const [banks, setBanks] = useState([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [banksError, setBanksError] = useState('');

  const [bankQuery, setBankQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedBank, setSelectedBank] = useState(null);
  const [accountNumber, setAccountNumber] = useState('');

  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifiedAccount, setVerifiedAccount] = useState(null);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const pickerRef = useRef(null);

  // Close bank dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // 1. Load full Nigerian bank directory (293 active banks & fintechs)
  const loadBanks = async () => {
    setBanksLoading(true);
    setBanksError('');
    try {
      const res = await fetch('/api/verify-bank');
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not load Nigerian banks.');
      }
      setBanks(data.banks || []);
    } catch (err) {
      setBanksError(err.message || 'Network error loading bank list.');
    } finally {
      setBanksLoading(false);
    }
  };

  useEffect(() => {
    loadBanks();
  }, []);

  // 2. Pre-fill existing verified bank record if the merchant already saved one
  useEffect(() => {
    if (!db || !uid) return;
    let active = true;

    const loadSavedKyc = async () => {
      try {
        const snap = await getDoc(doc(db, 'users', uid, 'private', 'kyc'));
        if (!active || !snap.exists()) return;
        const data = snap.data();
        if (data.bankCode && data.bankName && data.accountNumber && data.accountName) {
          setSelectedBank({ code: data.bankCode, name: data.bankName });
          setBankQuery(data.bankName);
          setAccountNumber(String(data.accountNumber));
          setVerifiedAccount({
            bankCode: data.bankCode,
            accountNumber: String(data.accountNumber),
            accountName: data.accountName,
            bankId: data.bankId ?? null,
          });
        }
      } catch (err) {
        console.error('Unable to load saved bank details:', err);
      }
    };

    loadSavedKyc();
    return () => {
      active = false;
    };
  }, [db, uid]);

  // 3. Filter banks cleanly for the searchable dropdown
  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return banks.slice(0, 60);
    return banks
      .filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          String(b.code).toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [banks, bankQuery]);

  const popularBanks = useMemo(() => {
    if (!banks.length) return [];
    const byCode = new Map(banks.map((b) => [b.code, b]));
    return POPULAR_BANK_CODES.map((code) => byCode.get(code)).filter(Boolean);
  }, [banks]);

  // 4. Automatically resolve account name when a bank is chosen and 10 digits are entered
  useEffect(() => {
    if (!selectedBank?.code || accountNumber.length !== 10) {
      setVerifyError('');
      if (accountNumber.length !== 10) {
        setVerifiedAccount(null);
      }
      return;
    }

    // Skip duplicate Paystack call if this exact pair is already verified
    if (
      verifiedAccount &&
      verifiedAccount.bankCode === selectedBank.code &&
      verifiedAccount.accountNumber === accountNumber
    ) {
      return;
    }

    const controller = new AbortController();

    const resolveAccount = async () => {
      setVerifying(true);
      setVerifyError('');
      setSaveMessage('');
      setSaveError('');
      setVerifiedAccount(null);

      try {
        const res = await fetch('/api/verify-bank', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accountNumber,
            bankCode: selectedBank.code,
          }),
          signal: controller.signal,
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          setVerifyError(
            data.error || 'Could not resolve account name. Check the bank and 10-digit number.'
          );
          return;
        }

        setVerifiedAccount({
          bankCode: selectedBank.code,
          accountNumber: data.accountNumber,
          accountName: data.accountName,
          bankId: data.bankId ?? null,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          setVerifyError('Network error while verifying account. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setVerifying(false);
        }
      }
    };

    resolveAccount();
    return () => controller.abort();
  }, [selectedBank, accountNumber, verifiedAccount]);

  const handleSelectBank = (bank) => {
    setSelectedBank(bank);
    setBankQuery(bank.name);
    setDropdownOpen(false);
    setSaveMessage('');
    setSaveError('');
  };

  const handleAccountNumberChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
    setAccountNumber(digitsOnly);
    setSaveMessage('');
    setSaveError('');
  };

  // 5. Save verified settlement account into /users/{uid}/private/kyc
  const handleSave = async (e) => {
    e.preventDefault();
    if (!db || !uid) {
      setSaveError('You must be signed in to save settlement bank details.');
      return;
    }
    if (!selectedBank || !verifiedAccount) {
      setSaveError('Please verify a valid 10-digit bank account first.');
      return;
    }

    setSaving(true);
    setSaveError('');
    setSaveMessage('');

    const payload = {
      bankName: selectedBank.name,
      bankCode: selectedBank.code,
      accountNumber: verifiedAccount.accountNumber,
      accountName: verifiedAccount.accountName,
      bankId: verifiedAccount.bankId ?? null,
      bankVerified: true,
      bankVerifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const kycRef = doc(db, 'users', uid, 'private', 'kyc');
      await setDoc(kycRef, payload, { merge: true });

      setSaveMessage('Settlement bank account verified and saved securely.');
      if (typeof onVerified === 'function') {
        onVerified({
          bankName: selectedBank.name,
          bankCode: selectedBank.code,
          accountNumber: verifiedAccount.accountNumber,
          accountName: verifiedAccount.accountName,
        });
      }
    } catch (err) {
      console.error('Failed to save KYC bank details:', err);
      setSaveError('Could not save bank details. Please confirm you are signed in.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-5 border-b border-slate-100 pb-4">
        <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF6B00]">
          Escrow Payout Verification
        </span>
        <h3 className="mt-2 text-lg font-bold text-[#0B1B3A]">
          Merchant Settlement Bank Account
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Select your Nigerian bank or fintech and enter your 10-digit account number.
          Escrow payouts will only be sent to this verified account.
        </p>
      </div>

      {/* Quick-pick popular Nigerian banks */}
      {popularBanks.length > 0 && (
        <div className="mb-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
            Quick Select
          </p>
          <div className="flex flex-wrap gap-1.5">
            {popularBanks.map((bank) => {
              const isSelected = selectedBank?.code === bank.code;
              const shortLabel = bank.name
                .replace('OPay Digital Services Limited (OPay)', 'OPay')
                .replace('Guaranty Trust Bank', 'GTBank')
                .replace('First Bank of Nigeria', 'First Bank')
                .replace('United Bank For Africa', 'UBA');
              return (
                <button
                  key={bank.code}
                  type="button"
                  onClick={() => handleSelectBank(bank)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    isSelected
                      ? 'bg-[#0B1B3A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-orange-50 hover:text-[#FF6B00]'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Searchable Bank Dropdown */}
      <div className="relative mb-4" ref={pickerRef}>
        <label className="mb-1.5 block text-sm font-semibold text-[#0B1B3A]">
          Bank or Fintech ({banks.length || '...'})
        </label>
        <input
          type="text"
          value={bankQuery}
          disabled={banksLoading}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            setBankQuery(e.target.value);
            setSelectedBank(null);
            setVerifiedAccount(null);
            setDropdownOpen(true);
          }}
          placeholder={
            banksLoading
              ? 'Loading Nigerian banks...'
              : 'Search PalmPay, OPay, GTBank, Moniepoint...'
          }
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-100 disabled:bg-slate-50"
        />

        {banksError && (
          <div className="mt-1.5 flex items-center justify-between text-xs text-red-600">
            <span>{banksError}</span>
            <button
              type="button"
              onClick={loadBanks}
              className="font-semibold underline hover:text-red-800"
            >
              Retry
            </button>
          </div>
        )}

        {dropdownOpen && !banksLoading && (
          <ul className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            {filteredBanks.length === 0 ? (
              <li className="px-3.5 py-2.5 text-sm text-slate-500">
                No matching bank found.
              </li>
            ) : (
              filteredBanks.map((bank) => (
                <li key={bank.code}>
                  <button
                    type="button"
                    onClick={() => handleSelectBank(bank)}
                    className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm hover:bg-orange-50 ${
                      selectedBank?.code === bank.code
                        ? 'bg-orange-50 font-semibold text-[#FF6B00]'
                        : 'text-slate-800'
                    }`}
                  >
                    <span>{bank.name}</span>
                    <span className="text-xs text-slate-400">{bank.code}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {/* 10-Digit NUBAN Account Number */}
      <div className="mb-4">
        <label className="mb-1.5 block text-sm font-semibold text-[#0B1B3A]">
          10-Digit Account Number
        </label>
        <input
          type="text"
          inputMode="numeric"
          maxLength={10}
          value={accountNumber}
          onChange={handleAccountNumberChange}
          placeholder="e.g. 0123456789"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm tracking-wider text-slate-900 outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-100"
        />
        <p className="mt-1 text-xs text-slate-500">
          {accountNumber.length}/10 digits entered
        </p>
      </div>

      {/* Live Verification Status Box */}
      {verifying && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-700">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#FF6B00] border-t-transparent" />
          <span>Verifying account name with Paystack...</span>
        </div>
      )}

      {verifyError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
          {verifyError}
        </div>
      )}

      {verifiedAccount && !verifying && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Verified Account Holder
          </p>
          <p className="mt-1 text-base font-bold text-[#0B1B3A]">
            {verifiedAccount.accountName}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {selectedBank?.name} - {verifiedAccount.accountNumber}
          </p>
        </div>
      )}

      {saveError && (
        <p className="mb-3 text-sm font-medium text-red-600">{saveError}</p>
      )}
      {saveMessage && (
        <p className="mb-3 text-sm font-medium text-emerald-700">{saveMessage}</p>
      )}

      <button
        type="submit"
        disabled={!verifiedAccount || verifying || saving}
        className="w-full rounded-xl bg-[#FF6B00] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {saving ? 'Saving Verified Bank Account...' : 'Confirm & Save Bank Account'}
      </button>
    </form>
  );
}
