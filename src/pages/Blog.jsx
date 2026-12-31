import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collection, doc, increment, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { ArrowLeft, BookOpen, Calendar, ExternalLink, Eye, Film, Heart, Share2, Tag } from 'lucide-react';

const CATEGORIES = ['All', 'Buying Guides', 'Safe Shopping', 'Seller Tips', 'BOLD.NG News', 'Press Releases'];

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/shorts/')) {
        return `https://www.youtube.com/embed/${u.pathname.split('/')[2]}`;
      }
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
  } catch (e) {
    return null;
  }
  return null;
}

export default function Blog() {
  const { slug } = useParams();
  const isPressRoute = ['/press', '/newsroom'].includes(window.location.pathname.toLowerCase());
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(() => {
    const path = window.location.pathname.toLowerCase();
    if (path === '/press' || path === '/newsroom') return 'Press Releases';
    const param = new URLSearchParams(window.location.search).get('category');
    return param && CATEGORIES.includes(param) ? param : 'All';
  });
  const [likedPosts, setLikedPosts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bold_liked_posts') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const q = query(collection(db, 'blogPosts'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => p.published !== false);
        setPosts(list);
        setLoading(false);
      },
      (err) => {
        console.error('Blog load error:', err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Auto-count unique session views when an article is opened
  useEffect(() => {
    if (!slug || posts.length === 0) return;
    const current = posts.find((p) => p.slug === slug || p.id === slug);
    if (!current?.id) return;
    const key = `bold_viewed_blog_${current.id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      updateDoc(doc(db, 'blogPosts', current.id), { views: increment(1) }).catch(() => {});
    }
  }, [slug, posts]);

  const handleLike = async (post) => {
    if (!post?.id) return;
    const alreadyLiked = !!likedPosts[post.id];
    const next = { ...likedPosts, [post.id]: !alreadyLiked };
    setLikedPosts(next);
    try {
      localStorage.setItem('bold_liked_posts', JSON.stringify(next));
    } catch {}
    updateDoc(doc(db, 'blogPosts', post.id), {
      likes: increment(alreadyLiked ? -1 : 1),
    }).catch(() => {});
  };

  const handleShare = (post) => {
    const url = window.location.href;
    if (post?.id) {
      updateDoc(doc(db, 'blogPosts', post.id), { shares: increment(1) }).catch(() => {});
    }
    if (navigator.share) {
      navigator.share({ title: post.title, text: post.excerpt || post.title, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
      alert('Article link copied! Paste it on WhatsApp Status, Facebook, or TikTok.');
    }
  };

  // --- SINGLE ARTICLE VIEW (/blog/:slug) ---
  if (slug) {
    const post = posts.find((p) => p.slug === slug || p.id === slug);

    if (loading) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
          Loading article...
        </div>
      );
    }

    if (!post) {
      return (
        <div className="min-h-screen bg-slate-50 py-20 px-4 text-center">
          <h1 className="text-2xl font-black text-[#0B132B]">Article not found</h1>
          <p className="text-slate-600 mt-2">This post may have been removed or the link is outdated.</p>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-[#FF5A00] text-white font-bold hover:bg-orange-600"
          >
            <ArrowLeft size={16} /> Back to BOLD.NG Blog
          </Link>
        </div>
      );
    }

    const ytEmbed = getYouTubeEmbedUrl(post.videoUrl);

    return (
      <div className="min-h-screen bg-slate-50 pb-16">
        <div className="bg-[#0B132B] text-white py-10 px-4">
          <div className="max-w-3xl mx-auto">
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-sm font-semibold text-orange-400 hover:text-orange-300 mb-5"
            >
              <ArrowLeft size={16} /> All Articles
            </Link>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mb-3">
              <span className="px-2.5 py-1 rounded-full bg-[#FF5A00]/20 text-orange-300 font-bold">
                {post.category || 'Buying Guides'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar size={13} />
                {post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-NG', { dateStyle: 'medium' }) : 'Recent'}
              </span>
              <span>By {post.author || 'BOLD.NG Editorial'}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black leading-tight">{post.title}</h1>
          </div>
        </div>

        <article className="max-w-3xl mx-auto px-4 -mt-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {post.coverImage && (
              <img
                src={post.coverImage}
                alt={post.title}
                className="w-full max-h-[440px] object-cover"
              />
            )}

            {post.videoUrl && (
              <div className="p-4 md:p-6 bg-slate-950">
                {ytEmbed ? (
                  <div className="aspect-video w-full rounded-xl overflow-hidden">
                    <iframe
                      src={ytEmbed}
                      title={post.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <video
                    src={post.videoUrl}
                    controls
                    playsInline
                    className="w-full max-h-[460px] rounded-xl bg-black"
                  />
                )}
              </div>
            )}

            <div className="p-6 md:p-10">
              <div className="prose max-w-none text-slate-700 leading-relaxed whitespace-pre-line text-base md:text-lg">
                {post.content}
              </div>

              <div className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-sm">
                    <Eye size={16} /> {post.views || 0}
                  </span>
                  <button
                    onClick={() => handleLike(post)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border font-bold text-sm transition ${
                      likedPosts[post.id]
                        ? 'bg-rose-50 border-rose-300 text-rose-600'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Heart size={16} className={likedPosts[post.id] ? 'fill-rose-500 text-rose-500' : ''} />
                    {post.likes || 0} {likedPosts[post.id] ? 'Liked' : 'Like'}
                  </button>
                  <button
                    onClick={() => handleShare(post)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-100"
                  >
                    <Share2 size={16} /> Share ({post.shares || 0})
                  </button>
                </div>

                {post.productUrl ? (
                  <a
                    href={post.productUrl}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF5A00] text-white font-bold text-sm hover:bg-orange-600"
                  >
                    Shop Featured Product <ExternalLink size={16} />
                  </a>
                ) : (
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF5A00] text-white font-bold text-sm hover:bg-orange-600"
                  >
                    Shop Safely on BOLD.NG Escrow
                  </Link>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>
    );
  }

  // --- BLOG FEED VIEW (/blog) ---
  const filteredPosts =
    selectedCategory === 'All'
      ? posts
      : posts.filter((p) => (p.category || 'Buying Guides') === selectedCategory);

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <div className="bg-[#0B132B] text-white py-14 px-4 border-b border-slate-800">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5A00]/20 text-orange-300 text-xs font-bold mb-3">
              <BookOpen size={14} /> {isPressRoute ? 'BOLD.NG OFFICIAL NEWSROOM' : 'BOLD.NG JOURNAL'}
            </div>
            <h1 className="text-3xl md:text-5xl font-black">
              {isPressRoute
                ? 'Corporate Announcements &amp; Press Releases'
                : 'Smart Buying, Safe Escrow &amp; Seller Growth'}
            </h1>
            <p className="text-slate-300 mt-3 max-w-2xl text-base md:text-lg">
              {isPressRoute
                ? 'Official statements, platform milestones, and media resources from BOLD.NG (www.thebold.com.ng). Media inquiries: support@thebold.com.ng'
                : "Practical guides, scam-prevention tips, and product spotlights from Nigeria's escrow-protected marketplace."}
            </p>
          </div>
          <Link
            to={isPressRoute ? '/blog' : '/press'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-bold text-orange-300 shrink-0"
          >
            {isPressRoute ? 'Visit BOLD.NG Blog' : 'Official Newsroom'} <ExternalLink size={15} />
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 mt-8">
        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-bold transition ${
                selectedCategory === cat
                  ? 'bg-[#FF5A00] text-white shadow'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-[#FF5A00]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16 text-slate-500">Loading articles...</div>
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <BookOpen size={36} className="mx-auto text-slate-300 mb-3" />
            <h2 className="text-xl font-bold text-[#0B132B]">No articles published yet</h2>
            <p className="text-slate-500 mt-1">Check back soon for buying guides and marketplace updates.</p>
            <Link
              to="/marketplace"
              className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-[#0B132B] text-white font-bold text-sm hover:bg-slate-800"
            >
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPosts.map((post) => (
              <Link
                key={post.id}
                to={`/blog/${post.slug || post.id}`}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
              >
                <div className="relative h-48 w-full bg-[#0B132B]">
                  {post.coverImage ? (
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="h-48 w-full object-cover group-hover:scale-[1.02] transition"
                    />
                  ) : (
                    <div className="h-48 w-full flex items-center justify-center text-orange-400 font-black text-xl">
                      BOLD.NG
                    </div>
                  )}
                  {post.videoUrl && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/75 text-white text-xs font-bold inline-flex items-center gap-1">
                      <Film size={12} className="text-[#FF5A00]" /> Video
                    </span>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                    <span className="inline-flex items-center gap-1 text-[#FF5A00] font-bold">
                      <Tag size={12} /> {post.category || 'Buying Guides'}
                    </span>
                    <span>•</span>
                    <span>
                      {post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-NG', { dateStyle: 'medium' }) : ''}
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-[#0B132B] group-hover:text-[#FF5A00] transition line-clamp-2">
                    {post.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">
                    {post.excerpt || (post.content || '').slice(0, 140)}
                  </p>
                  <span className="mt-4 text-sm font-bold text-[#FF5A00]">Read Article →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
