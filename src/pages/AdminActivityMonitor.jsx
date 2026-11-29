import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, limit, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import {
  Activity,
  ArrowLeft,
  Search,
  Trash2,
  ShieldAlert,
  ShoppingCart,
  Package,
  LogIn,
  Eye,
  Clock,
  RefreshCw
} from 'lucide-react';

const FILTER_TABS = [
  { id: 'all', label: 'All Events' },
  { id: 'checkout', label: 'Checkout & Cart' },
  { id: 'products', label: 'Listings' },
  { id: 'auth', label: 'Logins & Auth' },
  { id: 'views', label: 'Page Views' }
];

export default function AdminActivityMonitor({ onNavigate }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!db) {
      setErrorMsg('Firestore database is not initialized.');
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'app_telemetry'),
      orderBy('timestamp', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const liveLogs = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data()
        }));
        setLogs(liveLogs);
        setErrorMsg('');
        setLoading(false);
      },
      (error) => {
        console.error('Telemetry listener error:', error);
        setErrorMsg('Unable to load live telemetry. Ensure you are logged in as CEO and your Firestore Rules are published.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleDeleteLog = async (logId) => {
    setDeletingId(logId);
    try {
      await deleteDoc(doc(db, 'app_telemetry', logId));
    } catch (err) {
      console.error('Error deleting log:', err);
      alert('Failed to delete log entry.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatTime = (log) => {
    if (log.timestamp?.toDate) {
      return log.timestamp.toDate().toLocaleString();
    }
    if (log.clientLocalDateTime) {
      return new Date(log.clientLocalDateTime).toLocaleString();
    }
    return 'Just now';
  };

  const getActionBadge = (action = '') => {
    if (action.includes('ABANDONMENT') || action.includes('FAIL') || action.includes('DELETE')) {
      return { style: 'bg-red-500/15 text-red-400 border-red-500/30', icon: <ShieldAlert size={12} /> };
    }
    if (action.includes('CHECKOUT') || action.includes('CART')) {
      return { style: 'bg-amber-500/15 text-amber-400 border-amber-500/30', icon: <ShoppingCart size={12} /> };
    }
    if (action.includes('PRODUCT')) {
      return { style: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: <Package size={12} /> };
    }
    if (action.includes('LOGIN') || action.includes('LOGOUT')) {
      return { style: 'bg-blue-500/15 text-blue-400 border-blue-500/30', icon: <LogIn size={12} /> };
    }
    return { style: 'bg-slate-700/40 text-slate-300 border-slate-600/50', icon: <Eye size={12} /> };
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const action = (log.action || '').toUpperCase();
      const email = (log.email || 'guest').toLowerCase();
      const detailsStr = JSON.stringify(log.details || {}).toLowerCase();
      const q = searchQuery.trim().toLowerCase();

      if (q && !email.includes(q) && !action.toLowerCase().includes(q) && !detailsStr.includes(q)) {
        return false;
      }

      if (activeFilter === 'checkout') {
        return action.includes('CHECKOUT') || action.includes('CART');
      }
      if (activeFilter === 'products') {
        return action.includes('PRODUCT');
      }
      if (activeFilter === 'auth') {
        return action.includes('LOGIN') || action.includes('LOGOUT');
      }
      if (activeFilter === 'views') {
        return action.includes('PAGE_VIEW');
      }
      return true;
    });
  }, [logs, activeFilter, searchQuery]);

  const stats = useMemo(() => {
    const abandonments = logs.filter((l) => l.action === 'CHECKOUT_ABANDONMENT').length;
    const uploads = logs.filter((l) => l.action === 'PRODUCT_LIST_SUCCESS').length;
    const uniqueUsers = new Set(logs.map((l) => l.email || l.userId || 'guest')).size;
    return { total: logs.length, abandonments, uploads, uniqueUsers };
  }, [logs]);

  return (
    <div className="min-h-screen bg-[#060B19] py-10 px-4 sm:px-6 lg:px-8 text-white">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2.5rem] p-8 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#FF5A00]/10 blur-[90px] rounded-full pointer-events-none"></div>

          <div className="space-y-1 z-10">
            <span className="text-[11px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
              <RefreshCw size={11} className="animate-spin" /> Live Firestore Telemetry
            </span>
            <h1 className="text-3xl font-black tracking-tight mt-2 flex items-center gap-3">
              <Activity className="text-[#FF5A00]" size={30} /> Admin Activity Monitor
            </h1>
            <p className="text-slate-400 text-sm">
              Real-time audit stream of the latest 100 user and platform events across Bold.ng.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate && onNavigate('ceo')}
            className="flex items-center gap-2 text-xs font-bold bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-4 py-2.5 rounded-xl text-slate-300 cursor-pointer transition-colors z-10"
          >
            <ArrowLeft size={14} /> Back to CEO Dashboard
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-3xl p-5">
            <p className="text-xs font-bold uppercase text-slate-400">Events Loaded</p>
            <p className="text-3xl font-black font-mono mt-2">{stats.total}</p>
          </div>
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-3xl p-5">
            <p className="text-xs font-bold uppercase text-slate-400">Unique Visitors</p>
            <p className="text-3xl font-black font-mono mt-2 text-blue-400">{stats.uniqueUsers}</p>
          </div>
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-3xl p-5">
            <p className="text-xs font-bold uppercase text-slate-400">Checkout Drops</p>
            <p className="text-3xl font-black font-mono mt-2 text-red-400">{stats.abandonments}</p>
          </div>
          <div className="bg-[#0D152D] border border-white/[0.05] rounded-3xl p-5">
            <p className="text-xs font-bold uppercase text-slate-400">Product Uploads</p>
            <p className="text-3xl font-black font-mono mt-2 text-emerald-400">{stats.uploads}</p>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-5 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-[#FF5A00] text-white shadow-lg'
                    : 'bg-white/[0.03] text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search email, action, or page..."
              className="w-full bg-[#060B19] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF5A00]"
            />
          </div>
        </div>

        {/* Live Telemetry Stream */}
        <div className="bg-[#0D152D] border border-white/[0.05] rounded-[2rem] p-6 sm:p-8 shadow-2xl">
          {loading ? (
            <div className="py-16 flex justify-center">
              <div className="w-8 h-8 border-4 border-[#FF5A00] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : errorMsg ? (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-5 rounded-2xl text-sm font-bold">
              ⚠️ {errorMsg}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-sm">
              No telemetry events match your current filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLogs.map((log) => {
                const badge = getActionBadge(log.action);
                return (
                  <div
                    key={log.id}
                    className="p-4 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.05] rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-3 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border inline-flex items-center gap-1 ${badge.style}`}>
                          {badge.icon} {log.action || 'UNKNOWN_EVENT'}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {log.email || 'guest'}
                        </span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1 font-mono">
                          <Clock size={11} /> {formatTime(log)}
                        </span>
                      </div>

                      {log.details && Object.keys(log.details).length > 0 && (
                        <p className="text-xs text-slate-400 font-mono bg-[#060B19] px-3 py-1.5 rounded-lg border border-white/[0.04] overflow-x-auto">
                          {JSON.stringify(log.details)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === log.id}
                      onClick={() => handleDeleteLog(log.id)}
                      className="p-2 bg-white/5 hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-xl transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                      title="Delete Log Entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}