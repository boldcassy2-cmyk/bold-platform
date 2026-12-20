import React, { useState } from 'react';

export default function EscrowDashboard({ transactions = [], onNavigate }) {
  const [filter, setFilter] = useState('all');

  const totalLocked = transactions
    .filter(t => t.status !== 'Completed' && t.status !== 'REFUNDED')
    .reduce((sum, t) => sum + Number(t.price || t.amount || 0), 0);

  const totalReleased = transactions
    .filter(t => t.status === 'Completed')
    .reduce((sum, t) => sum + Number(t.price || t.amount || 0), 0);

  const filteredTransactions = transactions.filter(t => {
    if (filter === 'locked') return t.status !== 'Completed' && t.status !== 'REFUNDED';
    if (filter === 'completed') return t.status === 'Completed';
    if (filter === 'disputed') return t.status === 'Disputed' || t.status === 'In Escrow Vault';
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 text-white space-y-8">
      {/* Header Banner */}
      <div className="bg-[#16223F] border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black">🏦 Escrow Financial Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">Real-time metrics on platform liquidity, secure vaults, and escrow settlements.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('escrow-tracker')}
            className="text-xs bg-[#FF5A00] hover:bg-orange-600 px-4 py-2.5 rounded-xl font-bold cursor-pointer transition"
          >
            🔒 View Escrow Tracker
          </button>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('marketplace')}
            className="text-xs bg-slate-900 border border-slate-700 px-3 py-2.5 rounded-xl text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            ← Marketplace
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-[#16223F] border border-slate-800 p-6 rounded-2xl shadow-xl space-y-2">
          <span className="text-xs font-mono text-slate-400">Total Funds in Vault (Locked)</span>
          <h2 className="text-2xl font-black text-[#FF5A00]">₦{totalLocked.toLocaleString()}</h2>
          <p className="text-[11px] text-slate-500">Secured pending buyer delivery confirmation</p>
        </div>
        <div className="bg-[#16223F] border border-slate-800 p-6 rounded-2xl shadow-xl space-y-2">
          <span className="text-xs font-mono text-slate-400">Successfully Released</span>
          <h2 className="text-2xl font-black text-emerald-400">₦{totalReleased.toLocaleString()}</h2>
          <p className="text-[11px] text-slate-500">Disbursed to verified merchants</p>
        </div>
        <div className="bg-[#16223F] border border-slate-800 p-6 rounded-2xl shadow-xl space-y-2">
          <span className="text-xs font-mono text-slate-400">Total Tracked Items</span>
          <h2 className="text-2xl font-black text-blue-400">{transactions.length}</h2>
          <p className="text-[11px] text-slate-500">Across all platform categories</p>
        </div>
      </div>

      {/* Filter Tabs & Transactions Table */}
      <div className="bg-[#16223F] border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
          <h3 className="font-bold text-sm">Vault Ledger</h3>
          <div className="flex gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-700 text-xs font-bold">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition ${filter === 'all' ? 'bg-[#FF5A00] text-white' : 'text-slate-400 hover:text-white'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('locked')}
              className={`px-3 py-1.5 rounded-lg transition ${filter === 'locked' ? 'bg-[#FF5A00] text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Locked
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-3 py-1.5 rounded-lg transition ${filter === 'completed' ? 'bg-[#FF5A00] text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Completed
            </button>
            <button
              onClick={() => setFilter('disputed')}
              className={`px-3 py-1.5 rounded-lg transition ${filter === 'disputed' ? 'bg-[#FF5A00] text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Disputed
            </button>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs font-mono">
            📦 No transactions match this filter category.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTransactions.map(tx => (
              <div key={tx.id} className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#FF5A00] font-bold">{tx.id}</span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {tx.status || 'Active Vault'}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm mt-1">{tx.title || tx.productName}</h4>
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
                </div>
                <div className="text-right">
                  {(() => {
                      const gross = Number(tx.grossAmount ?? tx.price ?? tx.amount ?? 0);
                      const comm = Number(tx.boldCommission ?? Math.round(gross * 0.05));
                      const net = Number(tx.merchantNetPayout ?? Math.max(0, gross - comm));
                      const isPaid = tx.payoutStatus === 'Paid Out' || tx.status === 'Completed';

                      return (
                        <div className="space-y-1 text-right">
                          <p className="font-extrabold text-sm text-white">
                            Gross: {'₦'}{gross.toLocaleString()}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Bold.ng (5%): <span className="text-rose-400 font-bold">-{'₦'}{comm.toLocaleString()}</span>
                          </p>
                          <p className="text-xs font-black text-emerald-400">
                            Net Payout: {'₦'}{net.toLocaleString()}
                          </p>
                          <div className="flex items-center justify-end gap-1.5 pt-0.5">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isPaid ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-300'}`}>
                              {tx.payoutStatus || (isPaid ? 'Paid Out' : 'Held in Escrow')}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {tx.sellerName || 'Bold Merchant'}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}