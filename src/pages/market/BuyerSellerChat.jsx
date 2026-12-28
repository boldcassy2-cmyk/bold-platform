import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { db, auth } from '../../firebase';
import { collection, doc, setDoc, query, where, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { ShieldCheck, Send, ArrowLeft, AlertTriangle } from 'lucide-react';

export default function BuyerSellerChat({ allItems = [] }) {
  const { sellerId } = useParams();
  const [searchParams] = useSearchParams();
  const itemId = searchParams.get('item');
  const prefillMsg = searchParams.get('msg') || '';
  const navigate = useNavigate();
  
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState(prefillMsg);

  useEffect(() => {
    if (prefillMsg) setNewMessage(prefillMsg);
  }, [prefillMsg]);
  const messagesEndRef = useRef(null);
  
  // Find the specific item being discussed
  const activeProduct = allItems.find(item => item.id === itemId || item.docId === itemId);

  // Scroll to bottom of chat automatically
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Real-time chat listener
  useEffect(() => {
    if (!auth.currentUser || !sellerId || !itemId) return;

    // Generate a unique chat room ID based on Buyer + Seller + Item
    const chatId = [auth.currentUser.uid, sellerId, itemId].sort().join('_');
    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [sellerId, itemId]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !auth.currentUser) return;

    const chatId = [auth.currentUser.uid, sellerId, itemId].sort().join('_');
    const messageText = newMessage.trim();
    setNewMessage(''); // Clear input instantly for snappy UI

    try {
      const senderName = auth.currentUser.displayName || auth.currentUser.email || 'Buyer';
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        text: messageText,
        senderId: auth.currentUser.uid,
        senderName,
        timestamp: serverTimestamp()
      });
      await setDoc(doc(db, 'chats', chatId), {
        chatId,
        participants: [auth.currentUser.uid, sellerId],
        buyerId: auth.currentUser.uid,
        sellerId,
        itemId: itemId || '',
        productTitle: activeProduct?.title || 'Bold.ng Listing',
        lastMessage: messageText,
        lastSenderId: auth.currentUser.uid,
        lastSenderName: senderName,
        isPrivate: true,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message. Please try again.");
    }
  };

  const handleEscrowCheckout = () => {
    if (!activeProduct) return;
    // Route the user to checkout, passing the active product as state
    navigate('/escrow-checkout', { state: { checkoutItem: activeProduct } });
  };

  if (!auth.currentUser) {
    return (
      <div className="min-h-screen bg-[#0B132B] flex items-center justify-center p-6 text-center">
        <div className="bg-[#16223F] p-8 rounded-2xl border border-slate-700 max-w-md w-full">
          <AlertTriangle size={48} className="mx-auto text-amber-500 mb-4" />
          <h2 className="text-xl font-black text-white mb-2">Login Required</h2>
          <p className="text-slate-400 mb-6">You must be logged in to chat with sellers.</p>
          <button onClick={() => navigate('/signup')} className="w-full bg-[#FF5A00] text-white py-3 rounded-xl font-bold">
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B132B] flex flex-col items-center py-6 px-4">
      <div className="w-full max-w-3xl bg-[#16223F] rounded-3xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col h-[75vh]">
        
        {/* Chat Header & Escrow Bridge */}
        <div className="bg-slate-900 p-4 flex items-center justify-between border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-white transition-colors">
              <ArrowLeft size={24} />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-slate-800 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
                {activeProduct?.img && activeProduct.img !== '📦' ? (
                  <img src={activeProduct.img} alt="Product" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl">📦</span>
                )}
              </div>
              <div>
                <h3 className="font-bold text-white leading-tight">{activeProduct?.title || 'Loading Item...'}</h3>
                <p className="text-[#FF5A00] font-black text-sm">₦{Number(activeProduct?.price || 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
          
          <button 
            onClick={handleEscrowCheckout}
            className="hidden sm:flex items-center gap-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-4 py-2 rounded-xl font-bold hover:bg-emerald-500 hover:text-white transition-all shadow-[0_0_15px_rgba(16,185,129,0.15)]"
          >
            <ShieldCheck size={18} /> Pay via Escrow
          </button>
        </div>

        {/* Mobile Escrow Button */}
        <div className="sm:hidden p-3 bg-slate-900 border-b border-slate-800">
          <button 
            onClick={handleEscrowCheckout}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-4 py-2.5 rounded-xl font-bold"
          >
            <ShieldCheck size={18} /> Pay via Escrow to Prevent Scams
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#0B132B]">
          <div className="text-center text-xs font-bold text-slate-500 my-4 uppercase tracking-wider">
            Chat started securely
          </div>
          
          {messages.map((msg) => {
            const isMe = msg.senderId === auth.currentUser?.uid;
            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] text-slate-500 mb-1 ml-1">{msg.senderName}</span>
                <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm ${
                  isMe 
                    ? 'bg-[#FF5A00] text-white rounded-tr-sm shadow-lg shadow-orange-500/20' 
                    : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-tl-sm'
                }`}>
                  {msg.text}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-900 border-t border-slate-700 shrink-0">
          <form onSubmit={handleSendMessage} className="flex gap-2 relative">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-[#0B132B] text-white px-5 py-4 rounded-2xl border border-slate-700 focus:ring-2 focus:ring-[#FF5A00] outline-none placeholder-slate-500"
            />
            <button 
              type="submit" 
              disabled={!newMessage.trim()}
              className="bg-[#FF5A00] text-white p-4 rounded-2xl hover:bg-orange-600 disabled:bg-slate-700 disabled:text-slate-500 transition-colors flex items-center justify-center"
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>

      {/* Cross-Selling: Related Products Injection */}
    </div>
  );
}
