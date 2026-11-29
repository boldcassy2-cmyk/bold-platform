import React, { useState, useMemo } from 'react';

export default function AffiliatePanel({ user, orders = [] }) {
  const [copied, setCopied] = useState(false);

  const recruiterLink = user?.uid
    ? `${window.location.origin}/signup?ref=${user.uid}`
    : '';

  // Filter transactions referred by this user
  const affiliateSales = useMemo(() => {
    if (!user?.uid) return [];
    return orders.filter(
      (tx) => tx.affiliateId === user.uid && Number(tx.affiliateEarnings || 0) > 0
    );
  }, [orders, user?.uid]);

  const pendingEarnings = useMemo(() => {
    return affiliateSales
      .filter((tx) => tx.status !== 'Delivery Confirmed' && tx.affiliatePayoutStatus !== 'Paid')
      .reduce((sum, tx) => sum + Number(tx.affiliateEarnings || 0), 0);
  }, [affiliateSales]);

  const availableEarnings = useMemo(() => {
    return affiliateSales
      .filter((tx) => tx.status === 'Delivery Confirmed' && tx.affiliatePayoutStatus !== 'Paid')
      .reduce((sum, tx) => sum + Number(tx.affiliateEarnings || 0), 0);
  }, [affiliateSales]);

  const handleCopy = () => {
    if (!recruiterLink) return;
    navigator.clipboard.writeText(recruiterLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const canWithdraw = availableEarnings >= 5000;

  return (
    <div className="bg-[#16223F] border border-slate-700/80 rounded-2xl p-6 space-y-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/60 pb-4">
        <div>
          <h3 className="text-xl font-black text-white flex items-center gap-2">
            ðŸ¤ Bold.ng Affiliate &amp; Earn
          </h3>
          <p className="text-xs text-slate-300 mt-1">
            Share Verified Merchant products or invite new sellers to earn Naira commissions on completed Escrow orders.
          </p>
        </div>
        <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full bg-[#FF5A00]/20 text-[#FF5A00] border border-[#FF5A00]/40 self-start">
          Active Partner
        </span>
      </div>

      {/* Personal Seller Recruiter Link */}
      <div className="bg-[#0B132B] border border-slate-700 rounded-xl p-4 space-y-2">
        <label className="text-xs font-bold text-slate-300 uppercase tracking-wide">
          Your Seller Recruiter Link
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={recruiterLink}
            className="flex-1 bg-slate-900 text-slate-200 text-xs font-mono px-3 py-2.5 rounded-lg border border-slate-700 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2.5 bg-[#FF5A00] hover:bg-orange-600 text-white text-xs font-black rounded-lg transition-colors cursor-pointer shrink-0"
          >
            {copied ? 'âœ“ Link Copied!' : 'ðŸ“‹ Copy Link'}
          </button>
        </div>
        <p className="text-[11px] text-slate-400">
          Tip: You can also append <span className="font-mono text-slate-300">?ref={user?.uid}</span> to any Verified Merchant product URL to earn product commissions.
        </p>
      </div>

      {/* Earnings Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#0B132B] border border-slate-700/80 rounded-xl p-4">
          <p className="text-xs text-slate-400 font-bold">Pending (In Escrow)</p>
          <p className="text-2xl font-black text-amber-400 mt-1">
            â‚¦{pendingEarnings.toLocaleString()}
          </p>
        </div>
        <div className="bg-[#0B132B] border border-slate-700/80 rounded-xl p-4">
          <p className="text-xs text-slate-400 font-bold">Available to Withdraw</p>
          <p className="text-2xl font-black text-emerald-400 mt-1">
            â‚¦{availableEarnings.toLocaleString()}
          </p>
        </div>
        <div className="bg-[#0B132B] border border-slate-700/80 rounded-xl p-4">
          <p className="text-xs text-slate-400 font-bold">Referred Sales</p>
          <p className="text-2xl font-black text-white mt-1">{affiliateSales.length}</p>
        </div>
      </div>

      {/* Payout Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-xl p-4">
        <div className="text-xs text-slate-300">
          <strong className="text-white">Minimum Payout: â‚¦5,000.</strong> First-time withdrawals require a one-time Nigerian bank &amp; ID verification check.
        </div>
        <a
          href={`https://wa.me/2340866982563?text=${encodeURIComponent(
            `Hello Bold.ng Support, I want to request my Affiliate Payout. Account Email: ${user?.email}, Available Balance: â‚¦${availableEarnings.toLocaleString()}`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`px-4 py-2.5 rounded-xl text-xs font-black text-center shrink-0 transition-opacity ${
            canWithdraw
              ? 'bg-emerald-500 text-slate-950 hover:opacity-90'
              : 'bg-slate-800 text-slate-500 pointer-events-none'
          }`}
        >
          {canWithdraw ? 'ðŸ’¸ Request Payout' : 'ðŸ”’ Reach â‚¦5,000 to Withdraw'}
        </a>
      </div>

      {/* Recent Referred Transactions */}
      {affiliateSales.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Recent Referred Escrow Orders
          </h4>
          <div className="space-y-2">
            {affiliateSales.map((tx) => (
              <div
                key={tx.docId || tx.id}
                className="flex items-center justify-between bg-[#0B132B] border border-slate-800 rounded-xl px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{tx.title}</p>
                  <p className="text-[11px] text-slate-400">
                    {tx.id} â€¢ {tx.status} ({tx.affiliateCommissionRate}% commission)
                  </p>
                </div>
                <span className="font-black text-emerald-400">
                  +â‚¦{Number(tx.affiliateEarnings || 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
