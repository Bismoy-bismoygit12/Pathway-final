'use client';

import React, { useEffect, useState } from 'react';
import { Upload, Trash2, Copy, Search, RefreshCw } from '@/lib/icons';
import { api, resolveMediaUrl } from '../../services/api';
import { compressImageForWeb } from '../../services/imageCompression';

export const AdminMedia: React.FC = () => {
  const [assets, setAssets] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState('general');
  const [altEn, setAltEn] = useState('');
  const [altBn, setAltBn] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadAssets = async () => {
    setLoading(true);
    const res = await api.get(`/admin/media?search=${encodeURIComponent(search)}`);
    if (res.success && Array.isArray(res.data?.assets)) {
      setAssets(res.data.assets);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAssets();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError('');
    setFeedback('');
    const fd = new FormData();
    fd.append('file', await compressImageForWeb(file));
    fd.append('category', category);
    fd.append('alt_text_en', altEn);
    fd.append('alt_text_bn', altBn);

    const res = await api.post('/admin/media/upload', fd, { timeoutMs: 30000 });
    if (res.success) {
      setFile(null);
      setAltEn('');
      setAltBn('');
      setFeedback('Image uploaded to Media Library.');
      loadAssets();
    } else {
      setError(res.error || 'Upload failed.');
    }
  };

  const handleReplace = async (id: number, replacementFile: File) => {
    const fd = new FormData();
    fd.append('file', await compressImageForWeb(replacementFile));
    const res = await api.put(`/admin/media/${id}/replace`, fd, { timeoutMs: 30000 });
    if (res.success) {
      setFeedback('Media asset replaced.');
      loadAssets();
    } else {
      setError(res.error || 'Replace failed.');
    }
  };

  const handleDelete = async (id: number) => {
    setError('');
    const res = await api.delete(`/admin/media/${id}`);
    if (res.success) {
      setFeedback('Asset deleted.');
      loadAssets();
    } else {
      setError(res.error || 'Cannot delete asset.');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div>
        <h1 className="text-2xl font-extrabold">Media Library</h1>
        <p className="text-slate-500">Upload, preview, replace, and manage public CMS images (Cloudinary / Server Storage).</p>
      </div>

      {feedback && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">{feedback}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">{error}</div>}

      <form onSubmit={handleUpload} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="font-semibold block mb-1">Image File (JPG/PNG/WebP)</label>
          <input type="file" required accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full p-2 rounded-xl border" />
        </div>
        <div>
          <label className="font-semibold block mb-1">Alt Text (EN)</label>
          <input type="text" value={altEn} onChange={(e) => setAltEn(e.target.value)} placeholder="Image description" className="w-full p-2.5 rounded-xl border" />
        </div>
        <div>
          <label className="font-semibold block mb-1">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full p-2.5 rounded-xl border">
            <option value="general">General</option>
            <option value="hero">Hero / Carousel</option>
            <option value="services">Services</option>
            <option value="articles">Articles</option>
          </select>
        </div>
        <button type="submit" className="py-2.5 px-4 rounded-xl bg-blue-700 text-white font-semibold flex items-center justify-center gap-1.5">
          <Upload className="w-4 h-4" />
          <span>Upload</span>
        </button>
      </form>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadAssets()}
            placeholder="Search media by filename or alt text..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900"
          />
        </div>
        <button onClick={loadAssets} className="px-4 py-2.5 rounded-xl border font-semibold">Search</button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading media assets...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {assets.map((a) => (
            <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between">
              <img src={resolveMediaUrl(a.url)} alt={a.alt_text_en || a.file_name} className="w-full h-44 object-cover bg-slate-100" />
              <div className="p-4 space-y-2">
                <div className="font-bold truncate">{a.file_name}</div>
                <div className="text-[11px] text-slate-500">{a.alt_text_en || 'No alt text'} &bull; {a.storage_provider}</div>
                {a.fileMissing && (
                  <div className="text-[11px] font-semibold text-rose-600">
                    File missing (lost on server redeploy). Set up Cloudinary in Gateways, then use Replace to upload it again.
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(a.url);
                      setFeedback('Copied media URL to clipboard.');
                    }}
                    className="px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy URL</span>
                  </button>
                  <label className="px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer">
                    <RefreshCw className="w-3 h-3" />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleReplace(a.id, f);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-semibold inline-flex items-center gap-1 ml-auto"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
