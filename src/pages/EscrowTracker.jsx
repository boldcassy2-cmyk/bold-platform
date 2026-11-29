import React, { useState } from 'react';
import { ShieldCheck, Package, ArrowLeft, Search, CheckCircle, Clock } from 'lucide-react';

export default function EscrowTracker({ transactions = [], onUpdateStatus, onNavigate }) {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter out any solo P2P items and match search queries
  const filteredTransactions = transactions.filter(t => {
    // Exclude solo seller transactions if marked as solo
    if (t.sellerType === 'solo') return false;

    const matchesSearch = t.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          t.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          t.productName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#060B19] py-10 px-4 sm:px-6 lg:px-8 text-white">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2.5rem] p-8 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF5A00]/10 blur-[80px] rounded-full pointer-events-none"></div>
          
          <div className="space-y-1 z-10">
            <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
              <ShieldCheck className="text-[#FF5A00]" size={32} /> Merchant Escrow Vault & Tracker
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Monitor milestone safety, secure merchant funds, and confirm delivery releases. (Solo P2P deals bypass this vault).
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
              <p className="text-xs text-slate-500">Solo seller transactions use direct WhatsApp and do not enter the Escrow Vault.</p>
            </div>
          ) : (
            filteredTransactions.map((tx) => (
              <div key={tx.id} className="p-5 bg-white/[0.02] border border-white/[0.05] rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all hover:border-white/10">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#FF5A00] font-bold bg-[#FF5A00]/10 px-2.5 py-0.5 rounded-md border border-[#FF5A00]/20">
                      {tx.id}
                    </span>
                    <span className={`text-[10px] uppercase font-black px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                      tx.status === 'Completed' 
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                        : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    }`}>
                      {tx.status === 'Completed' ? <CheckCircle size={10} /> : <Clock size={10} />}
                      {tx.status || 'In Escrow Vault'}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-white mt-1">{tx.title || tx.productName}</h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Amount: <span className="text-white font-bold">₦{Number(tx.price || tx.amount || 0).toLocaleString()}</span>
                  </p>
                </div>

                {onUpdateStatus && tx.status !== 'Completed' && (
                  <button
                    onClick={() => onUpdateStatus(tx.id, 'Completed')}
                    className="px-5 py-3 bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 text-xs font-black rounded-xl cursor-pointer transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] shrink-0"
                  >
                    ✓ Confirm Delivery & Release
                  </button>
                )}
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}