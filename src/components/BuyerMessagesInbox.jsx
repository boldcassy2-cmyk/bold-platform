import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { MessageSquare, Send, ShieldCheck, Search, ExternalLink } from 'lucide-react';

export default function BuyerMessagesInbox({ user }) {
  const navigate = useNavigate();
  const [threads, setThreads] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const activeUser = user || auth.currentUser;
  const currentUid = activeUser?.uid;

  // Load all private chats where this user is a participant (sorted in memory)
  useEffect(() => {
    if (!currentUid) {
      setThreads([]);
      setLoadingThreads(false);
      return;
    }

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUid)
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
        console.error('Buyer inbox load error:', err);
        setLoadingThreads(false);
      }
    );

    return () => unsub();
  }, [currentUid]);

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
        console.error('Buyer thread messages error:', err);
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
    if (!text || !selectedThread?.id || !currentUid || sending) return;

    setSending(true);
    setReplyText('');
    const senderName = activeUser?.displayName || activeUser?.email || 'Buyer';

    try {
      await addDoc(collection(db, 'chats', selectedThread.id, 'messages'), {
        text,
        senderId: currentUid,
        senderName,
        timestamp: serverTimestamp()
      });

      const participants = Array.isArray(selectedThread.participants) && selectedThread.participants.length > 0
        ? selectedThread.participants
        : [currentUid, selectedThread.sellerId].filter(Boolean);

      await setDoc(
        doc(db, 'chats', selectedThread.id),
        {
          participants,
          lastMessage: text,
          lastSenderId: currentUid,
          lastSenderName: senderName,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch (err) {
      console.error('Failed to send message:', err);
      setReplyText(text);
      alert('Could not send message. Please try again.');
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

  const quickFollowUps = [
    'Is this still available?',
    'What is your last price?',
    'Can you confirm delivery timeline?',
    'I am ready to pay via Bold.ng Escrow.'
  ];

  const canOpenEscrowBridge = Boolean(
    selectedThread?.sellerId &&
    selectedThread?.itemId &&
    selectedThread.sellerId !== currentUid
  );

  return (
    <div className="bg-[#0D152D] border border-white/[0.06] rounded-[2rem] p-5 sm:p-6 shadow-2xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-400">
            <ShieldCheck size={12} /> Private Bold.ng Chats
          </div>
          <h2 className="text-xl font-black text-white mt-0.5">My Messages</h2>
          <p className="text-xs text-slate-400">
            Continue your private conversations with sellers and stay protected by Bold.ng Escrow.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search product or message..."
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
              No chats yet. Tap &ldquo;Quick Ask Seller&rdquo; on any product page to start a private chat.
            </div>
          ) : (
            filtered.map((t) => {
              const active = selectedThread?.id === t.id;
              const hasNewReply = currentUid && t.lastSenderId && t.lastSenderId !== currentUid;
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
                    {hasNewReply && (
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
              <p className="text-sm font-bold text-slate-300">Select a conversation</p>
              <p className="text-xs mt-1">Only you, the seller, and Bold.ng Dispute Audit can view these chats.</p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-white">
                    {selectedThread.productTitle || 'Bold.ng Listing'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Private chat &bull; Audited only during disputes
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {canOpenEscrowBridge && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/chat/${selectedThread.sellerId}?item=${encodeURIComponent(selectedThread.itemId)}`)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FF5A00] hover:bg-[#e05000] text-white text-[10px] font-black uppercase cursor-pointer transition-colors"
                    >
                      <ExternalLink size={11} /> Full Chat / Escrow
                    </button>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] font-black uppercase">
                    <ShieldCheck size={11} /> Protected
                  </span>
                </div>
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-3">
                {loadingMsgs ? (
                  <div className="text-xs text-slate-500 text-center py-8">Loading chat...</div>
                ) : messages.length === 0 ? (
                  <div className="text-xs text-slate-500 text-center py-8">No messages yet.</div>
                ) : (
                  messages.map((m) => {
                    const isMe = currentUid && m.senderId === currentUid;
                    const timeStr = m.timestamp?.toDate
                      ? m.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : '';
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <span className="text-[10px] text-slate-500 mb-0.5 px-1">
                          {isMe ? 'You' : (m.senderName || 'Seller')} {timeStr ? `| ${timeStr}` : ''}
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

              {/* 1-Tap Quick Follow-Ups */}
              <div className="px-4 pt-2 flex flex-wrap gap-1.5 border-t border-slate-800/80">
                {quickFollowUps.map((qf) => (
                  <button
                    key={qf}
                    type="button"
                    onClick={() => setReplyText(qf)}
                    className="px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-[#FF5A00]/20 border border-slate-700 hover:border-[#FF5A00] text-[10px] font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {qf}
                  </button>
                ))}
              </div>

              {/* Reply Form */}
              <form onSubmit={handleSendReply} className="p-3 flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your message to the seller..."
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