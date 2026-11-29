import React from 'react';

export default function CartSummaryPage({ cartItems, setCartItems, setCurrentPage, onProceedToEscrow }) {
  const updateQuantity = (id, delta) => {
    setCartItems(prev => prev.map(item => {
      if (item.id === id || item.docId === id) {
        const newQty = Math.max(1, (item.quantity || 1) + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeItem = (id) => {
    setCartItems(prev => prev.filter(item => item.id !== id && item.docId !== id));
  };

  const subtotal = cartItems.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
  const escrowFee = subtotal > 0 ? 1500 : 0; // Standard trusted escrow protection fee
  const total = subtotal + escrowFee;

  return (
    <div className="min-h-screen bg-[#0B132B] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white">Your Secure Shopping Basket</h1>
          <p className="text-slate-400 mt-1">Protected by Bold.ng Escrow Vault. Funds are held safely until delivery is confirmed.</p>
        </div>

        {cartItems.length === 0 ? (
          <div className="bg-[#16223F] rounded-2xl border border-slate-700/50 p-12 text-center">
            <span className="text-6xl block mb-4">🛒</span>
            <h2 className="text-2xl font-bold text-white mb-2">Your basket is empty</h2>
            <p className="text-slate-400 mb-6">Discover verified merchant stores and secure products across Nigeria.</p>
            <button
              onClick={() => setCurrentPage('marketplace')}
              className="bg-[#FF5A00] text-white font-bold py-3 px-8 rounded-xl hover:bg-orange-600 transition-colors"
            >
              Discover Stores Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Items List */}
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map((item) => (
                <div key={item.id || item.docId} className="bg-[#16223F] rounded-2xl p-6 border border-slate-700/50 flex flex-col sm:flex-row items-center gap-6">
                  <div className="w-24 h-24 bg-slate-800 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {item.img && item.img.startsWith('http') ? (
                      <img src={item.img} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-4xl">{item.img || '📦'}</span>
                    )}
                  </div>

                  <div className="flex-1 text-center sm:text-left">
                    <span className="bg-blue-900/50 text-blue-400 text-[10px] font-black uppercase px-2 py-0.5 rounded border border-blue-500/30">Escrow Protected</span>
                    <h3 className="font-bold text-white text-lg mt-1">{item.title}</h3>
                    <div className="text-[#FF5A00] font-black text-lg mt-1">₦{(item.price || 0).toLocaleString()}</div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-[#0B132B] rounded-xl border border-slate-700">
                      <button 
                        onClick={() => updateQuantity(item.id || item.docId, -1)}
                        className="px-3 py-1 text-slate-300 font-bold hover:text-white"
                      >
                        -
                      </button>
                      <span className="px-3 py-1 text-white font-bold">{item.quantity || 1}</span>
                      <button 
                        onClick={() => updateQuantity(item.id || item.docId, 1)}
                        className="px-3 py-1 text-slate-300 font-bold hover:text-white"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => removeItem(item.id || item.docId)}
                      className="text-red-400 hover:text-red-300 p-2 rounded-lg bg-red-950/30 border border-red-500/20 text-xs font-bold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary Card */}
            <div className="bg-[#16223F] rounded-2xl p-6 border border-slate-700/50 h-fit">
              <h3 className="text-xl font-bold text-white mb-6">Order Summary</h3>
              
              <div className="space-y-4 text-slate-300 text-sm mb-6">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-white">₦{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Escrow Protection Fee</span>
                  <span className="font-bold text-green-400">₦{escrowFee.toLocaleString()}</span>
                </div>
                <div className="border-t border-slate-700 pt-4 flex justify-between text-base">
                  <span className="font-bold text-white">Total</span>
                  <span className="font-black text-xl text-[#FF5A00]">₦{total.toLocaleString()}</span>
                </div>
              </div>

              <button
                onClick={onProceedToEscrow}
                className="w-full bg-[#FF5A00] text-white font-black py-4 rounded-xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-600/20 flex items-center justify-center gap-2"
              >
                <span>🛡️</span> Proceed to Escrow Checkout
              </button>
              
              <p className="text-xs text-slate-400 text-center mt-4">
                🔒 Zero Risk: Your money is locked safely until you inspect your item upon delivery.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}