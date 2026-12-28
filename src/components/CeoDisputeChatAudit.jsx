import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { ShieldAlert, MessageSquare, Search, Lock } from 'lucide-react';

export default function CeoDisputeChatAudit() {
  const [threads, setThreads] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  // Load all private buyer-seller chat threads (sorted in memory to avoid index errors)
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'chats'),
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
        console.error('CEO Chat Audit load error:', err);
        setLoadingThreads(false);
      }
    );
    return () => unsub();
  }, []);

  // Load messages for the selected thread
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
        console.error('CEO Chat Audit messages error:', err);
        setLoadingMsgs(false);
      }
    );
    return () => unsub();
  }, [selectedThread?.id]);

  const filtered = threads.filter((t) => {
    if (!searchTerm.trim()) return true;
    const s = searchTerm.toLowerCase();
    return (
      (t.productTitle || '').toLowerCase().includes(s) ||
      (t.lastMessage || '').toLowerCase().includes(s) ||
      (t.lastSenderName || '').toLowerCase().includes(s) ||
      (t.buyerId || '').toLowerCase().includes(s) ||
      (t.sellerId || '').toLowerCase().includes(s)
    );
  });

  return (
    <div className="bg-[#0D152D] border border-white/[0.06] rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-rose-400">
            <Lock size={12} /> CEO-Only Private Audit (Not Public)
          </div>
          <h2 className="text-xl font-black text-white mt-0.5">Dispute Chat Audit Log</h2>
          <p className="text-xs text-slate-400">
            Read-only access to private buyer-seller Bold.ng chats for escrow &amp; dispute resolution.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search product, user, or text..."
            className="w-full bg-[#060B19] border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF5A00]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[460px]">
        {/* Left: Private Thread List */}
        <div className="bg-[#060B19] border border-slate-800 rounded-2xl p-3 space-y-2 overflow-y-auto max-h-[520px]">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
            Private Threads ({filtered.length})
          </div>
          {loadingThreads ? (
            <div className="text-xs text-slate-500 py-10 text-center">Loading private threads...</div>
          ) : filtered.length === 0 ? (
            <div className="text-xs text-slate-500 py-10 text-center">
              No private chat threads recorded yet.
            </div>
          ) : (
            filtered.map((t) => {
              const active = selectedThread?.id === t.id;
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
                  <div className="text-xs font-black line-clamp-1 text-white">
                    {t.productTitle || 'Bold.ng Listing'}
                  </div>
                  <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                    {t.lastSenderName ? `${t.lastSenderName}: ` : ''}{t.lastMessage || 'No messages'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 font-mono truncate">
                    Buyer: {(t.buyerId || '').slice(0, 8)}... | Seller: {(t.sellerId || '').slice(0, 8)}...
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Read-Only Message Transcript */}
        <div className="lg:col-span-2 bg-[#060B19] border border-slate-800 rounded-2xl flex flex-col max-h-[520px]">
          {!selectedThread ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-500">
              <MessageSquare size={36} className="mb-3 opacity-40" />
              <p className="text-sm font-bold text-slate-300">Select a conversation to audit</p>
              <p className="text-xs mt-1">All messages remain private between buyer, seller, and CEO.</p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-white">{selectedThread.productTitle || 'Bold.ng Listing'}</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Thread ID: {selectedThread.id}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-black uppercase">
                  <ShieldAlert size={11} /> Read-Only Audit
                </span>
              </div>
              <div className="flex-1 p-4 overflow-y-auto space-y-3">
                {loadingMsgs ? (
                  <div className="text-xs text-slate-500 text-center py-8">Loading transcript...</div>
                ) : messages.length === 0 ? (
                  <div className="text-xs text-slate-500 text-center py-8">No messages in this thread.</div>
                ) : (
                  messages.map((m) => {
                    const isSeller = m.senderId === selectedThread.sellerId;
                    const timeStr = m.timestamp?.toDate
                      ? m.timestamp.toDate().toLocaleString()
                      : '';
                    return (
                      <div
                        key={m.id}
                        className={`p-3 rounded-xl border text-xs ${
                          isSeller
                            ? 'bg-sky-500/10 border-sky-500/25 ml-6'
                            : 'bg-white/[0.04] border-slate-800 mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className={`font-black ${isSeller ? 'text-sky-300' : 'text-[#FF5A00]'}`}>
                            {m.senderName || 'User'} ({isSeller ? 'Seller' : 'Buyer'})
                          </span>
                          <span className="text-[10px] text-slate-500">{timeStr}</span>
                        </div>
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">{m.text}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}