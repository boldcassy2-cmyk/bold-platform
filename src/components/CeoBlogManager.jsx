import React, { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { BookOpen, ExternalLink, Pencil, PlusCircle, Trash2 } from 'lucide-react';

const CATEGORIES = ['Buying Guides', 'Safe Shopping', 'Seller Tips', 'BOLD.NG News'];

function makeSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 70);
}

export default function CeoBlogManager() {
  const [posts, setPosts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Buying Guides');
  const [coverImage, setCoverImage] = useState('');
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

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Buying Guides');
    setCoverImage('');
    setExcerpt('');
    setProductUrl('');
    setContent('');
  };

  const handleEdit = (post) => {
    setEditingId(post.id);
    setTitle(post.title || '');
    setCategory(post.category || 'Buying Guides');
    setCoverImage(post.coverImage || '');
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
        alert('Blog post published live to www.thebold.com.ng/blog!');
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
            {editingId ? 'Edit Blog Article' : 'Write & Publish New Blog Article'}
          </h2>
          <a
            href="/blog"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-bold text-orange-400 hover:text-orange-300 inline-flex items-center gap-1"
          >
            View Public Blog <ExternalLink size={13} />
          </a>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 mb-1">Article Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 5 Things to Check Before Buying a UK-Used Laptop in Nigeria"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Cover Image URL (optional)</label>
              <input
                type="url"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
              />
            </div>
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
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Short Summary / Excerpt (optional)</label>
            <input
              type="text"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="1-2 sentence hook shown on the blog feed..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Full Article Body *</label>
            <textarea
              rows={8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your article here. Use blank lines to separate paragraphs..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
              required
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-orange-600 text-white font-bold text-sm disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingId ? 'Update Article' : 'Publish to Blog'}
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
          <BookOpen size={17} className="text-[#FF5A00]" /> Published Articles ({posts.length})
        </h3>

        {posts.length === 0 ? (
          <p className="text-sm text-slate-400">No articles yet. Publish your first post above!</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {posts.map((post) => (
              <div key={post.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-white text-sm">{post.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {post.category} • {post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-NG') : ''}
                  </p>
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
