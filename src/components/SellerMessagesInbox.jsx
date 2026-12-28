import React, { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase';
import {
  collection,
  doc,
  setDoc,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { MessageSquare, Send, ShieldCheck, Search } from 'lucide-react';

export default function SellerMessagesInbox() {
  const [threads, setThreads] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const currentUser = auth.currentUser;

  // Load all private chats where this seller is a participant (sorted in memory)
  useEffect(() => {
    if (!currentUser?.uid) {
      setLoadingThreads(false);
      return;
    }

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUser.uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          const aMs = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
          const bMs = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
          return bMs - aMs;
        });
        setThreads(list);
        setLoadingThreads(false);
      },
      (err) => {
        console.error('Seller inbox load error:', err);
        setLoadingThreads(false);
      }
    );

    return () => unsub();
  }, [currentUser?.uid]);

  // Load live messages for the selected conversation
  useEffect(() => {
    if (!selectedThread?.id) {
      setMessages([]);
      return;
    }
    setLoadingMsgs(true);
    const q = query(
      collection(db, 'chats', selectedThread.id, 'messages'),
      orderBy('timestamp', 'asc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoadingMsgs(false);
      },
      (err) => {
        console.error('Seller thread messages error:', err);
        setLoadingMsgs(false);
      }
    );
    return () => unsub();
  }, [selectedThread?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!text || !selectedThread?.id || !currentUser || sending) return;

    setSending(true);
    setReplyText('');
    const senderName = currentUser.displayName || currentUser.email || 'Seller';

    try {
      await addDoc(collection(db, 'chats', selectedThread.id, 'messages'), {
        text,
        senderId: currentUser.uid,
        senderName,
        timestamp: serverTimestamp()
      });

      await setDoc(
        doc(db, 'chats', selectedThread.id),
        {
          participants: selectedThread.participants || [selectedThread.buyerId, currentUser.uid].filter(Boolean),
          lastMessage: text,
          lastSenderId: currentUser.uid,
          lastSenderName: senderName,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch (err) {
      console.error('Failed to send seller reply:', err);
      setReplyText(text);
      alert('Could not send reply. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const filtered = threads.filter((t) => {
    if (!searchTerm.trim()) return true;
    const s = searchTerm.toLowerCase();
    return (
      (t.productTitle || '').toLowerCase().includes(s) ||
      (t.lastMessage || '').toLowerCase().includes(s) ||
      (t.lastSenderName || '').toLowerCase().includes(s)
    );
  });

  const quickReplies = [
    'Yes, it is still available!',
    'Delivery is available to your location.',
    'You can pay safely via Bold.ng Escrow.'
  ];

  return (
    <div className="bg-[#0D152D] border border-white/[0.06] rounded-[2rem] p-5 sm:p-6 shadow-2xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-400">
            <ShieldCheck size={12} /> Private Bold.ng Buyer Chats
          </div>
          <h2 className="text-xl font-black text-white mt-0.5">Seller Messages Inbox</h2>
          <p className="text-xs text-slate-400">
            Reply fast to incoming buyer questions to close more Bold.ng Escrow orders.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search product or buyer..."
            className="w-full bg-[#060B19] border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF5A00]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[460px]">
        {/* Left: Conversation List */}
        <div className="bg-[#060B19] border border-slate-800 rounded-2xl p-3 space-y-2 overflow-y-auto max-h-[520px]">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
            Conversations ({filtered.length})
          </div>
          {loadingThreads ? (
            <div className="text-xs text-slate-500 py-10 text-center">Loading messages...</div>
          ) : filtered.length === 0 ? (
            <div className="text-xs text-slate-500 py-10 text-center">
              No buyer messages yet. When buyers tap &ldquo;Quick Ask Seller&rdquo;, they will appear here.
            </div>
          ) : (
            filtered.map((t) => {
              const active = selectedThread?.id === t.id;
              const needsReply = currentUser && t.lastSenderId && t.lastSenderId !== currentUser.uid;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedThread(t)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#FF5A00]/15 border-[#FF5A00] text-white'
                      : 'bg-[#0D152D]/70 border-slate-800 hover:border-slate-600 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black line-clamp-1 text-white">
                      {t.productTitle || 'Bold.ng Listing'}
                    </span>
                    {needsReply && (
                      <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-[#FF5A00] text-white text-[9px] font-black uppercase">
                        New
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 line-clamp-1 mt-1">
                    {t.lastSenderName ? `${t.lastSenderName}: ` : ''}{t.lastMessage || 'No messages'}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Active Chat & Reply Box */}
        <div className="lg:col-span-2 bg-[#060B19] border border-slate-800 rounded-2xl flex flex-col max-h-[520px]">
          {!selectedThread ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-500">
              <MessageSquare size={36} className="mb-3 opacity-40" />
              <p className="text-sm font-bold text-slate-300">Select a buyer conversation</p>
              <p className="text-xs mt-1">All chats are private and protected by Bold.ng Escrow.</p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-white">
                    {selectedThread.productTitle || 'Bold.ng Listing'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Private buyer-seller thread
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] font-black uppercase">
                  <ShieldCheck size={11} /> Escrow Protected
                </span>
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-3">
                {loadingMsgs ? (
                  <div className="text-xs text-slate-500 text-center py-8">Loading chat...</div>
                ) : messages.length === 0 ? (
                  <div className="text-xs text-slate-500 text-center py-8">No messages yet.</div>
                ) : (
                  messages.map((m) => {
                    const isMe = currentUser && m.senderId === currentUser.uid;
                    const timeStr = m.timestamp?.toDate
                      ? m.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : '';
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <span className="text-[10px] text-slate-500 mb-0.5 px-1">
                          {isMe ? 'You' : (m.senderName || 'Buyer')} {timeStr ? `• ${timeStr}` : ''}
                        </span>
                        <div
                          className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                            isMe
                              ? 'bg-[#FF5A00] text-white rounded-br-sm'
                              : 'bg-[#0D152D] border border-slate-700 text-slate-200 rounded-bl-sm'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* 1-Tap Seller Quick Replies */}
              <div className="px-4 pt-2 flex flex-wrap gap-1.5 border-t border-slate-800/80">
                {quickReplies.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => setReplyText(qr)}
                    className="px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-[#FF5A00]/20 border border-slate-700 hover:border-[#FF5A00] text-[10px] font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {qr}
                  </button>
                ))}
              </div>

              {/* Reply Form */}
              <form onSubmit={handleSendReply} className="p-3 flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply to the buyer..."
                  className="flex-1 bg-[#0D152D] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF5A00]"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="bg-[#FF5A00] hover:bg-[#e05000] disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Send size={14} /> Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}