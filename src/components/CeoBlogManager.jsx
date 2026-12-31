import React, { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { BookOpen, ExternalLink, Film, Image as ImageIcon, Pencil, PlusCircle, Trash2, UploadCloud } from 'lucide-react';

const CATEGORIES = ['Buying Guides', 'Safe Shopping', 'Seller Tips', 'BOLD.NG News', 'Press Releases'];
const CLOUDINARY_CLOUD_NAME = 'rylkihnc';
const CLOUDINARY_UPLOAD_PRESET = 'Bold_ng_page';

function makeSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 70);
}

export default function CeoBlogManager({ mode = 'blog' }) {
  const isPressMode = mode === 'press';
  const [posts, setPosts] = useState([]);
  const visiblePosts = isPressMode
    ? posts.filter((p) => p.category === 'Press Releases')
    : posts.filter((p) => p.category !== 'Press Releases');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(isPressMode ? 'Press Releases' : 'Buying Guides');
  const [coverImage, setCoverImage] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'blogPosts'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

return () => unsub();
  }, []);

  const uploadToCloudinary = async (file, resourceType = 'image') => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    fd.append('cloud_name', CLOUDINARY_CLOUD_NAME);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`,
      { method: 'POST', body: fd }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Cloudinary upload failed');
    return data.secure_url;
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadToCloudinary(file, 'image');
      setCoverImage(url);
    } catch (err) {
      alert('Image upload failed: ' + err.message);
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    try {
      const url = await uploadToCloudinary(file, 'video');
      setVideoUrl(url);
    } catch (err) {
      alert('Video upload failed: ' + err.message);
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory(isPressMode ? 'Press Releases' : 'Buying Guides');
    setCoverImage('');
    setVideoUrl('');
    setExcerpt('');
    setProductUrl('');
    setContent('');
  };

  const handleEdit = (post) => {
    setEditingId(post.id);
    setTitle(post.title || '');
    setCategory(post.category || 'Buying Guides');
    setCoverImage(post.coverImage || '');
    setVideoUrl(post.videoUrl || '');
    setExcerpt(post.excerpt || '');
    setProductUrl(post.productUrl || '');
    setContent(post.content || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert('Please enter both an article title and content.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: makeSlug(title) || `post-${Date.now()}`,
        category,
        coverImage: coverImage.trim(),
        videoUrl: videoUrl.trim(),
        excerpt: excerpt.trim() || content.trim().slice(0, 150),
        productUrl: productUrl.trim(),
        content: content.trim(),
        author: 'BOLD.NG Editorial',
        published: true,
        updatedAt: new Date().toISOString(),
      };

      if (editingId) {
        await updateDoc(doc(db, 'blogPosts', editingId), payload);
        alert('Blog post updated!');
      } else {
        await addDoc(collection(db, 'blogPosts'), {
          ...payload,
          createdAt: new Date().toISOString(),
        });
        alert(isPressMode ? 'Press Release published live to www.thebold.com.ng/press!' : 'Blog post published live to www.thebold.com.ng/blog!');
      }
      resetForm();
    } catch (err) {
      console.error('Blog save error:', err);
      alert('Could not save post: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post) => {
    if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
    try {
      await deleteDoc(doc(db, 'blogPosts', post.id));
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <PlusCircle size={18} className="text-[#FF5A00]" />
            {editingId ? (isPressMode ? 'Edit Press Release' : 'Edit Blog Article') : (isPressMode ? 'Write & Publish Official Press Release' : 'Write & Publish New Blog Article')}
          </h2>
          <a
            href={isPressMode ? "/press" : "/blog"}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-bold text-orange-400 hover:text-orange-300 inline-flex items-center gap-1"
          >
            {isPressMode ? 'View Public Newsroom' : 'View Public Blog'} <ExternalLink size={13} />
          </a>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">
                {isPressMode ? 'Press Release Headline *' : 'Article Title *'}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isPressMode
                    ? 'e.g., FOR IMMEDIATE RELEASE: BOLD.NG Launches 3-Step Bold-Escrow Protection'
                    : 'e.g., 5 Things to Check Before Buying a UK-Used Laptop in Nigeria'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                required
              />
            </div>

            {isPressMode ? (
              <div className="flex flex-col justify-between">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Distribution Channel</label>
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-orange-500/40 text-orange-300 text-xs font-bold">
                    Official Newsroom (/press)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date().toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    });
                    setCategory('Press Releases');
                    setTitle('FOR IMMEDIATE RELEASE: BOLD.NG Announces Major Marketplace Milestone in Nigeria');
                    setExcerpt('Official corporate announcement from BOLD.NG (www.thebold.com.ng), Nigeria\u2019s 2-in-1 hybrid marketplace with 3-Step Bold-Escrow protection.');
                    setContent([
                      'FOR IMMEDIATE RELEASE',
                      '',
                      'LAGOS, NIGERIA \u2014 ' + today + ' \u2014 BOLD.NG (www.thebold.com.ng), Nigeria\u2019s CAC-registered 2-in-1 hybrid retail and classifieds marketplace, today announced [insert key milestone, launch, or partnership].',
                      '',
                      '[Paragraph 2: Explain the problem being solved for Nigerian buyers and sellers and how this announcement improves trust, pricing transparency, or escrow safety.]',
                      '',
                      '"Our mission at BOLD.NG is to make buying and selling online across Nigeria 100% scam-free," said the Founder & CEO of BOLD.NG. "[Insert executive quote here.]"',
                      '',
                      'Key Highlights:',
                      '- 3-Step Bold-Escrow protection holding buyer funds safely until delivery is confirmed',
                      '- Verified merchant and solo seller storefronts across Nigeria',
                      '- Direct nationwide access via www.thebold.com.ng',
                      '',
                      'About BOLD.NG',
                      'BOLD.NG (www.thebold.com.ng) is a Nigerian online marketplace combining verified merchant retail with Escrow protection and direct classifieds.',
                      '',
                      'Media Contact:',
                      'BOLD.NG Communications Desk',
                      'Email: support@thebold.com.ng',
                      'Website: https://www.thebold.com.ng',
                      'Newsroom: https://www.thebold.com.ng/press',
                    ].join('\n'));
                  }}
                  className="mt-2 w-full px-3 py-2 rounded-lg bg-[#FF5A00] hover:bg-orange-600 text-white text-xs font-bold transition cursor-pointer"
                >
                  + Load Press Release Template
                </button>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                >
                  {CATEGORIES.filter((c) => c !== 'Press Releases').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* COVER IMAGE UPLOAD + URL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <ImageIcon size={14} className="text-[#FF5A00]" />
                  {isPressMode ? 'Press Banner / Cover Photo' : 'Cover Photo (Upload or URL)'}
                </label>
                <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-[#FF5A00] hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5">
                  <UploadCloud size={13} />
                  {uploadingImage ? 'Uploading...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="url"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="Or paste direct image URL (https://...)"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
              />
              {coverImage && (
                <div className="relative">
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="h-28 w-full object-cover rounded-lg border border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* VIDEO UPLOAD + YOUTUBE URL */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Film size={14} className="text-[#FF5A00]" />
                  {isPressMode ? 'Official Video Statement (optional)' : 'Video (Upload MP4 or YouTube URL)'}
                </label>
                <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
                  <UploadCloud size={13} />
                  {uploadingVideo ? 'Uploading...' : 'Upload Video'}
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleVideoUpload}
                    disabled={uploadingVideo}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Paste YouTube link or uploaded video URL..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
              />
              {videoUrl && (
                <div className="flex items-center justify-between text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 rounded-lg px-2.5 py-1.5">
                  <span className="truncate pr-2">Video attached: {videoUrl}</span>
                  <button
                    type="button"
                    onClick={() => setVideoUrl('')}
                    className="text-red-300 hover:text-red-200 font-bold shrink-0"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className={`grid grid-cols-1 ${isPressMode ? '' : 'md:grid-cols-2'} gap-4`}>
            {!isPressMode && (
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Featured Product Link (optional)</label>
                <input
                  type="url"
                  value={productUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                  placeholder="https://www.thebold.com.ng/product/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">
                {isPressMode ? 'Official Summary / Sub-headline (optional)' : 'Short Summary / Excerpt (optional)'}
              </label>
              <input
                type="text"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder={
                  isPressMode
                    ? '1-2 sentence official summary shown on the /press newsroom feed...'
                    : '1-2 sentence hook shown on the blog feed...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">
              {isPressMode ? 'Official Press Release Body *' : 'Full Article Body *'}
            </label>
            <textarea
              rows={isPressMode ? 12 : 8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                isPressMode
                  ? 'FOR IMMEDIATE RELEASE — LAGOS, NIGERIA — Write your official announcement here...'
                  : 'Write your article here. Use blank lines to separate paragraphs...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
              required
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving || uploadingImage || uploadingVideo}
              className="px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-orange-600 text-white font-bold text-sm disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? 'Publishing...'
                : editingId
                  ? (isPressMode ? 'Update Press Release' : 'Update Article')
                  : (isPressMode ? 'Publish Official Press Release' : 'Publish to Blog')}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
        <h3 className="text-base font-black text-white flex items-center gap-2 mb-4">
          <BookOpen size={17} className="text-[#FF5A00]" /> {isPressMode ? "Published Press Releases" : "Published Articles"} ({visiblePosts.length})
        </h3>

        {visiblePosts.length === 0 ? (
          <p className="text-sm text-slate-400">No articles yet. Publish your first post above!</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {visiblePosts.map((post) => (
              <div key={post.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {post.coverImage ? (
                    <img src={post.coverImage} alt={post.title} className="w-12 h-12 rounded-lg object-cover border border-slate-700" />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-slate-800 flex items-center justify-center text-[10px] font-black text-orange-400">
                      BOLD
                    </div>
                  )}
                  <div>
                    <p className="font-bold text-white text-sm">{post.title}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] font-bold">
                      <span className="text-sky-400">Views: {post.views || 0}</span>
                      <span className="text-rose-400">Likes: {post.likes || 0}</span>
                      <span className="text-emerald-400">Shares: {post.shares || 0}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {post.category} • {post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-NG') : ''}
                      {post.videoUrl ? ' • Has Video' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/blog/${post.slug || post.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1"
                  >
                    View <ExternalLink size={12} />
                  </a>
                  <button
                    onClick={() => handleEdit(post)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-300 hover:bg-blue-600/30 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(post)}
                    className="px-3 py-1.5 rounded-lg bg-red-600/20 text-red-300 hover:bg-red-600/30 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
