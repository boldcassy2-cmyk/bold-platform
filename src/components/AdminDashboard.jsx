import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { ref, onValue, remove, update } from 'firebase/database';

export default function AdminDashboard({ user }) {
  const [activeTab, setActiveTab] = useState('products'); // 'products', 'disputes', 'ads'
  const [allProducts, setAllProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Mediation / Dispute states
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [message, setMessage] = useState('');

  // Fetch all listings/products from Firebase Realtime Database
  useEffect(() => {
    if (!db) return;
    const productsRef = ref(db, 'products');
    
    const unsubscribe = onValue(productsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const loaded = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));
        setAllProducts(loaded);
      } else {
        setAllProducts([]);
      }
    });

    return () => unsubscribe();
  }, [db]);

  // Filter items for disputes vs regular products
  const disputes = allProducts.filter(p => p.status === 'Disputed' || p.status === 'In Escrow Vault');
  const filteredProducts = allProducts.filter(p => 
    p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sellerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Toggle product block status
  const handleToggleBlock = (product) => {
    const newStatus = product.status === 'blocked' ? 'active' : 'blocked';
    const productRef = ref(db, `products/${product.id}`);
    update(productRef, { status: newStatus }).catch((err) => console.error("Error updating status:", err));
  };

  // Delete product permanently
  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to permanently delete this listing?")) {
      const productRef = ref(db, `products/${id}`);
      remove(productRef).catch((err) => console.error("Error deleting:", err));
    }
  };

  // Resolve Dispute
  const handleResolveDispute = (txId, decision) => {
    const updatedStatus = decision === 'release' ? 'Completed' : 'REFUNDED';
    if (!window.confirm(`Are you sure you want to ${decision === 'release' ? 'release funds to merchant' : 'refund buyer'}?`)) return;

    const productRef = ref(db, `products/${txId}`);
    update(productRef, {
      status: updatedStatus,
      resolutionNote,
      'disputeDetails.resolved': true,
      'disputeDetails.resolvedAt': new Date().toISOString(),
      'disputeDetails.resolutionDecision': decision.toUpperCase()
    }).then(() => {
      setMessage(`Dispute successfully resolved as: ${updatedStatus}`);
      setSelectedDispute(null);
      setResolutionNote('');
    }).catch(err => {
      console.error("Error resolving dispute:", err);
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 text-white space-y-6">
      {/* Header */}
      <div className="bg-[#16223F] border border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-2xl">
        <div>
          <h1 className="text-2xl font-black">🛡️ Bold.ng Executive Admin Center</h1>
          <p className="text-xs text-slate-400 mt-0.5">Manage marketplace submissions, block fraudulent listings, and arbitrate escrow disputes.</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-700">
          <button
            onClick={() => setActiveTab('products')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'products' ? 'bg-[#FF5A00] text-white' : 'text-slate-400 hover:text-white'}`}
          >
            📦 Products ({allProducts.length})
          </button>
          <button
            onClick={() => setActiveTab('disputes')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'disputes' ? 'bg-[#FF5A00] text-white' : 'text-slate-400 hover:text-white'}`}
          >
            ⚖️ Mediation Vault ({disputes.length})
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-blue-950/40 border border-blue-500/50 rounded-xl text-blue-400 text-xs font-semibold">
          ℹ️ {message}
        </div>
      )}

      {/* Tab Content: Products Moderation */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="bg-[#16223F] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
            <span className="text-slate-400 pl-2">🔍</span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search listings by title, store name, or category..."
              className="w-full bg-transparent border-none text-sm text-white focus:outline-none placeholder-slate-500"
            />
          </div>

          <div className="bg-[#16223F] rounded-2xl border border-slate-800 overflow-hidden shadow-xl divide-y divide-slate-800">
            {filteredProducts.length === 0 ? (
              <div className="p-12 text-center text-slate-500 font-mono text-xs">No product listings found.</div>
            ) : (
              filteredProducts.map((item) => {
                const isBlocked = item.status === 'blocked';
                return (
                  <div key={item.id} className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-slate-900 rounded-xl flex items-center justify-center text-2xl border border-slate-700">
                        {item.img || '📦'}
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-800 text-[#FF5A00] rounded-md">
                          {item.category}
                        </span>
                        <h3 className="font-bold text-white mt-1 text-sm">{item.title}</h3>
                        <p className="text-[#FF5A00] font-extrabold text-xs mt-0.5">₦{Number(item.price || 0).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleBlock(item)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${isBlocked ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-amber-950 text-amber-400 border border-amber-800'}`}
                      >
                        {isBlocked ? 'Unblock' : 'Block'}
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="px-3 py-2 bg-red-950 text-red-400 border border-red-800 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab Content: Mediation / Disputes */}
      {activeTab === 'disputes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            {disputes.length === 0 ? (
              <div className="bg-[#16223F] p-8 rounded-2xl border border-slate-800 text-center text-slate-400 text-xs font-mono">
                ✅ No active escrow vault disputes requiring executive attention.
              </div>
            ) : (
              disputes.map((tx) => (
                <div
                  key={tx.id}
                  onClick={() => setSelectedDispute(tx)}
                  className={`p-4 rounded-xl border cursor-pointer transition ${selectedDispute?.id === tx.id ? 'border-[#FF5A00] bg-[#0B132B]' : 'border-slate-800 bg-[#16223F]'}`}
                >
                  <p className="font-bold text-sm">{tx.title}</p>
                  <p className="text-xs text-slate-400 font-mono mt-1">₦{Number(tx.price || 0).toLocaleString()} | Status: {tx.status}</p>
                </div>
              ))
            )}
          </div>

          {selectedDispute ? (
            <div className="bg-[#16223F] border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-bold text-xs text-amber-400 font-mono">Case File: {selectedDispute.id}</h3>
              <p className="text-sm font-semibold">{selectedDispute.title}</p>
              <textarea
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Document inspection findings or arbitration reason..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-[#FF5A00]"
                rows="3"
              />
              <div className="flex gap-3">
                <button onClick={() => handleResolveDispute(selectedDispute.id, 'release')} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black py-2.5 rounded-xl cursor-pointer">
                  Release to Vendor
                </button>
                <button onClick={() => handleResolveDispute(selectedDispute.id, 'refund')} className="flex-1 bg-red-600 hover:bg-red-500 text-white text-xs font-black py-2.5 rounded-xl cursor-pointer">
                  Refund Buyer
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#16223F]/50 border border-dashed border-slate-800 rounded-2xl flex items-center justify-center p-8 text-center text-xs text-slate-500 font-mono">
              Select a disputed case to inspect and issue a ruling.
            </div>
          )}
        </div>
      )}
    </div>
  );
}