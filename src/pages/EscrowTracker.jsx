import React, { useState } from 'react';
import {
  ShieldCheck,
  Package,
  ArrowLeft,
  Search,
  CheckCircle,
  Clock,
  AlertTriangle,
  Lock,
  X,
} from 'lucide-react';

const APPEAL_REASONS = [
  'Item has not been delivered yet',
  'Item received is damaged, fake, or different from listing',
  'Merchant is not responding',
  'Other issue requiring Bold.ng Admin review',
];

export default function EscrowTracker({ transactions = [], onUpdateStatus, onNavigate }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [releaseTarget, setReleaseTarget] = useState(null);
  const [appealTarget, setAppealTarget] = useState(null);
  const [appealReason, setAppealReason] = useState(APPEAL_REASONS[0]);

  const filteredTransactions = transactions.filter((t) => {
    if (t.sellerType === 'solo') return false;
    const q = searchTerm.toLowerCase();
    return (
      t.id?.toLowerCase().includes(q) ||
      t.title?.toLowerCase().includes(q) ||
      t.productName?.toLowerCase().includes(q)
    );
  });

  const handleConfirmRelease = () => {
    if (releaseTarget && onUpdateStatus) {
      onUpdateStatus(releaseTarget.id, 'Completed');
    }
    setReleaseTarget(null);
  };

  const handleConfirmAppeal = () => {
    if (appealTarget && onUpdateStatus) {
      onUpdateStatus(appealTarget.id, 'Disputed');
    }
    setAppealTarget(null);
    setAppealReason(APPEAL_REASONS[0]);
  };

  return (
    <div className="min-h-screen bg-[#060B19] py-10 px-4 sm:px-6 lg:px-8 text-white">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2.5rem] p-8 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF5A00]/10 blur-[80px] rounded-full pointer-events-none"></div>

          <div className="space-y-1 z-10">
            <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
              <ShieldCheck className="text-[#FF5A00]" size={32} /> Merchant Escrow Vault &amp; Tracker
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Funds stay locked until you confirm delivery. If there is a problem, open an Appeal to freeze payout for Admin review.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="z-10 flex items-center gap-2 text-xs font-bold bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 px-4 py-2.5 rounded-xl text-slate-300 transition-all cursor-pointer"
          >
            <ArrowLeft size={14} /> Marketplace
          </button>
        </div>

        {/* Search Bar */}
        <div className="bg-[#0D152D] p-4 rounded-2xl border border-white/[0.05] flex items-center gap-3 shadow-xl">
          <Search size={18} className="text-slate-400 ml-2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by transaction ID or merchant item title..."
            className="w-full bg-transparent border-none text-sm text-white focus:outline-none placeholder-slate-500 font-medium"
          />
        </div>

        {/* Transactions List */}
        <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-4">
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-16 text-slate-400 space-y-3">
              <Package size={48} className="mx-auto text-slate-600" />
              <p className="text-sm font-medium">No active merchant escrow transactions found.</p>
              <p className="text-xs text-slate-500">
                Solo seller transactions use direct WhatsApp and do not enter the Escrow Vault.
              </p>
            </div>
          ) : (
            filteredTransactions.map((tx) => {
              const isCompleted = tx.status === 'Completed';
              const isDisputed = tx.status === 'Disputed';

              return (
                <div
                  key={tx.id}
                  className="p-5 bg-white/[0.02] border border-white/[0.05] rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all hover:border-white/10"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#FF5A00] font-bold bg-[#FF5A00]/10 px-2.5 py-0.5 rounded-md border border-[#FF5A00]/20">
                        {tx.id}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-black px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                          isCompleted
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            : isDisputed
                            ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle size={10} />
                        ) : isDisputed ? (
                          <AlertTriangle size={10} />
                        ) : (
                          <Clock size={10} />
                        )}
                        {isDisputed ? 'Appeal Under Review' : tx.status || 'In Escrow Vault'}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-white mt-1">
                      {tx.title || tx.productName}
                    </h3>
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
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Amount:{' '}
                      <span className="text-white font-bold">
                        &#8358;{Number(tx.price || tx.amount || 0).toLocaleString('en-NG')}
                      </span>
                    </p>
                  </div>

                  {onUpdateStatus && !isCompleted && !isDisputed && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setAppealTarget(tx)}
                        className="px-4 py-3 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold rounded-xl cursor-pointer transition-all flex items-center gap-1.5"
                      >
                        <AlertTriangle size={14} /> Appeal
                      </button>
                      <button
                        type="button"
                        onClick={() => setReleaseTarget(tx)}
                        className="px-5 py-3 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 text-xs font-black rounded-xl cursor-pointer transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center gap-1.5"
                      >
                        <CheckCircle size={14} /> Confirm &amp; Release
                      </button>
                    </div>
                  )}

                  {isDisputed && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300 bg-rose-500/10 border border-rose-500/20 px-3.5 py-2 rounded-xl shrink-0">
                      <Lock size={13} /> Funds Frozen for Admin
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Confirm Release Modal (Binance/Bybit Style) */}
      {releaseTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D152D] border border-white/10 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <CheckCircle className="text-emerald-400" size={20} /> Confirm Release of Funds
              </h3>
              <button
                type="button"
                onClick={() => setReleaseTarget(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Only release funds after you have physically received and inspected{' '}
              <span className="text-white font-bold">
                {releaseTarget.title || releaseTarget.productName}
              </span>
              . Once released,{' '}
              <span className="text-emerald-400 font-bold">
                &#8358;{Number(releaseTarget.price || releaseTarget.amount || 0).toLocaleString('en-NG')}
              </span>{' '}
              will be queued for payout to the merchant and cannot be reversed.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReleaseTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleConfirmRelease}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
              >
                Yes, Release Funds
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Open Appeal Modal */}
      {appealTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D152D] border border-rose-500/30 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <AlertTriangle className="text-rose-400" size={20} /> Open Escrow Appeal
              </h3>
              <button
                type="button"
                onClick={() => setAppealTarget(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Opening an appeal immediately freezes the merchant&apos;s payout so Bold.ng Admin can review your order and protect your money.
            </p>
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Reason for Appeal
              </label>
              <select
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                className="w-full rounded-xl bg-[#060B19] border border-white/10 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-400"
              >
                {APPEAL_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAppealTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAppeal}
                className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black cursor-pointer"
              >
                Freeze Funds &amp; Appeal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
