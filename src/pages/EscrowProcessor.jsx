import React, { useState } from 'react';

export default function EscrowProcessor({ selectedItem, onCompleteEscrow, onNavigate }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleProcess = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep(2);
      if (onCompleteEscrow && selectedItem) {
        onCompleteEscrow(selectedItem);
      }
    }, 1500);
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12 text-white space-y-6">
      <div className="bg-[#16223F] border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-black">🔒 Secure Escrow Processor</h1>
            <p className="text-xs text-slate-400 mt-0.5">Funds are held safely until delivery is confirmed.</p>
          </div>
          <button
            onClick={() => onNavigate && onNavigate('marketplace')}
            className="text-xs text-slate-400 hover:text-white bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
        </div>

        {selectedItem ? (
          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-800 text-[#FF5A00] rounded-md">
              {selectedItem.category || 'Product'}
            </span>
            <h3 className="font-bold text-sm text-white">{selectedItem.title}</h3>
            <p className="text-[#FF5A00] font-extrabold text-sm">₦{Number(selectedItem.price || 0).toLocaleString()}</p>
          </div>
        ) : (
          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl text-xs text-slate-400 font-mono">
            ⚠️ No specific item selected. Standard vault protection applies.
          </div>
        )}

        {step === 1 ? (
          <div className="space-y-4">
            <div className="p-4 bg-blue-950/40 border border-blue-500/30 rounded-xl text-xs text-blue-300 space-y-1">
              <p className="font-bold">🛡️ Bold.ng Buyer Protection Guarantee</p>
              <p className="text-[11px] text-slate-300">Your payment will not be released to the vendor until you confirm receipt of your item in good condition.</p>
            </div>
            <button
              onClick={handleProcess}
              disabled={loading}
              className="w-full bg-[#FF5A00] hover:bg-orange-600 text-white font-black text-xs py-3.5 rounded-xl cursor-pointer transition shadow-lg disabled:opacity-50"
            >
              {loading ? 'Securing Funds in Vault...' : '🔒 Initialize Secure Escrow Payment'}
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-center py-6">
            <div className="w-16 h-16 bg-emerald-950 text-emerald-400 border border-emerald-800 rounded-full flex items-center justify-center text-3xl mx-auto">
              ✓
            </div>
            <h3 className="font-bold text-base text-white">Funds Successfully Secured!</h3>
            <p className="text-xs text-slate-400 font-mono">
              The transaction has been locked in the Escrow Vault. The merchant has been notified to fulfill your order.
            </p>
            <button
              onClick={() => onNavigate && onNavigate('escrow-tracker')}
              className="w-full bg-slate-900 border border-slate-700 hover:bg-slate-800 text-white font-bold text-xs py-3 rounded-xl cursor-pointer transition"
            >
              View in Escrow Tracker →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}