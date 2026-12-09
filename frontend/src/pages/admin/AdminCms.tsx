import React, { useEffect, useState } from 'react';
import {
  Save,
  Send,
  Eye,
  History,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Upload,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ChevronDown,
  ChevronsUpDown
} from 'lucide-react';
import { api, resolveMediaUrl } from '../../services/api';
import { useCms } from '../../context/CmsContext';

const SECTION_LABELS: Record<string, string> = {
  homepage: 'Homepage',
  about: 'About Page',
  services: 'Services & Programs',
  faqs: 'FAQ Section',
  articles: 'Articles & Library',
  contact: 'Contact Info',
  navigation: 'Header & Navigation',
  footer: 'Footer & Disclaimer',
  seo: 'Global SEO Settings',
};

const PREVIEW_ROUTES: Record<string, string> = {
  homepage: '/home?cmsPreview=1',
  about: '/about?cmsPreview=1',
  services: '/services?cmsPreview=1',
  faqs: '/faq?cmsPreview=1',
  articles: '/library?cmsPreview=1',
  contact: '/contact?cmsPreview=1',
  navigation: '/home?cmsPreview=1',
  footer: '/home?cmsPreview=1',
  seo: '/home?cmsPreview=1',
};

type CollapsibleProps = {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  count?: number;
  openIds: Set<string>;
  onToggle: (id: string) => void;
  actions?: React.ReactNode;
  nested?: boolean;
  muted?: boolean;
  children: React.ReactNode;
};

/** Accordion row: header is always visible, fields show only after a click. */
const Collapsible: React.FC<CollapsibleProps> = ({ id, title, subtitle, count, openIds, onToggle, actions, nested, muted, children }) => {
  const open = openIds.has(id);
  const panelId = `cms-panel-${id}`;
  return (
    <div
      className={`${nested ? 'rounded-xl bg-slate-50 dark:bg-slate-800/40' : 'rounded-2xl bg-white dark:bg-slate-900 shadow-sm'} border transition-colors ${
        open ? 'border-blue-400/70 dark:border-blue-500/60' : 'border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700'
      } ${muted ? 'opacity-70' : ''}`}
    >
      <div className={`flex items-center gap-2 ${nested ? 'px-3 py-2.5' : 'px-4 py-3.5'}`}>
        <button
          type="button"
          onClick={() => onToggle(id)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex-1 min-w-0 flex items-center gap-3 text-left"
        >
          <span
            className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
              open ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
            }`}
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${open ? '' : '-rotate-90'}`} />
          </span>
          <span className="min-w-0">
            <span className={`block font-bold truncate ${nested ? 'text-xs' : 'text-sm'}`}>
              {title}
              {typeof count === 'number' && (
                <span className="ml-2 px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold align-middle">
                  {count}
                </span>
              )}
            </span>
            {subtitle && <span className="block text-[11px] text-slate-500 truncate">{subtitle}</span>}
          </span>
        </button>
        {actions && <div className="shrink-0 flex items-center gap-1.5">{actions}</div>}
      </div>
      {open && (
        <div id={panelId} className={`border-t border-slate-200 dark:border-slate-800 space-y-3 ${nested ? 'p-3' : 'p-4 sm:p-5'}`}>
          {children}
        </div>
      )}
    </div>
  );
};

export const AdminCms: React.FC = () => {
  const { refreshCms } = useCms();

  const [sectionsList, setSectionsList] = useState<any[]>([]);
  const [activeKey, setActiveKey] = useState<string>('homepage');
  const [draft, setDraft] = useState<any>(null);
  const [isEnabled, setIsEnabled] = useState(true);
  const [hasUnpublished, setHasUnpublished] = useState(false);
  const [revisions, setRevisions] = useState<any[]>([]);
  const [publishSummary, setPublishSummary] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const togglePanel = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const collapseAll = () => setOpenIds(new Set());

  // Media Picker Modal & Direct Upload
  const [mediaAssets, setMediaAssets] = useState<any[]>([]);
  const [mediaPickerCallback, setMediaPickerCallback] = useState<((url: string) => void) | null>(null);
  const [uploadingImageKey, setUploadingImageKey] = useState<string | null>(null);

  const uploadCmsImageFile = async (
    file: File,
    uploadKey: string,
    onUploaded: (url: string, fileName: string) => void,
    category: string = 'hero'
  ) => {
    setError('');
    setUploadingImageKey(uploadKey);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('category', category);
    fd.append('alt_text_en', file.name.replace(/\.[^.]+$/, ''));

    const res = await api.post('/admin/media/upload', fd, { timeoutMs: 30000 });
    setUploadingImageKey(null);

    if (res.success && res.data?.asset?.url) {
      onUploaded(res.data.asset.url, res.data.asset.file_name || file.name);
      setMediaAssets((prev) => [res.data.asset, ...prev]);
      setFeedback(`Uploaded "${file.name}". Click "Save Draft" or "Publish Live" to apply it.`);
    } else {
      setError(res.error || 'Failed to upload image. Allowed: JPG, PNG, WebP (max 10 MB).');
    }
  };

  const loadOverview = async () => {
    const res = await api.get('/admin/cms/sections');
    if (res.success && Array.isArray(res.data?.sections)) {
      setSectionsList(res.data.sections);
    }
  };

  const loadSection = async (key: string) => {
    setLoading(true);
    setError('');
    const res = await api.get(`/admin/cms/sections/${key}`);
    if (res.success && res.data?.section) {
      setDraft(structuredClone(res.data.section.draft));
      setIsEnabled(Boolean(res.data.section.isEnabled));
      setHasUnpublished(Boolean(res.data.section.hasUnpublishedChanges));
      setRevisions(res.data.revisions || []);
    } else {
      setError(res.error || 'Failed to load CMS section.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    setOpenIds(new Set());
    loadSection(activeKey);
  }, [activeKey]);

  const openMediaPicker = async (onPick: (url: string) => void) => {
    setError('');
    const res = await api.get('/admin/media');
    if (res.success && Array.isArray(res.data?.assets)) {
      setMediaAssets(res.data.assets);
    } else if (!res.success) {
      setError(res.error || 'Failed to load Media Library.');
    }
    setMediaPickerCallback(() => onPick);
  };

  const handleSaveDraft = async () => {
    setError('');
    setFeedback('');
    setSaving(true);
    const res = await api.put(`/admin/cms/sections/${activeKey}/draft`, {
      content: draft,
      isEnabled,
    });
    setSaving(false);
    if (res.success) {
      setHasUnpublished(true);
      setFeedback('Draft saved (not yet visible publicly).');
      loadOverview();
    } else {
      setError(res.error || 'Failed to save draft.');
    }
  };

  const handlePreview = async () => {
    await handleSaveDraft();
    window.open(PREVIEW_ROUTES[activeKey] || '/home?cmsPreview=1', '_blank', 'noopener');
  };

  const handlePublish = async () => {
    setError('');
    setFeedback('');
    setSaving(true);
    const res = await api.post(`/admin/cms/sections/${activeKey}/publish`, {
      content: draft,
      isEnabled,
      summary: publishSummary.trim() || `Published ${activeKey} updates`,
    });
    setSaving(false);
    if (res.success) {
      setHasUnpublished(false);
      setPublishSummary('');
      setFeedback(res.data?.message || 'Published live!');
      await refreshCms();
      loadOverview();
      loadSection(activeKey);
    } else {
      setError(res.error || 'Failed to publish.');
    }
  };

  const handleRollback = async (revId: number) => {
    if (!window.confirm('Roll back live website content to this revision?')) return;
    const res = await api.post(`/admin/cms/sections/${activeKey}/rollback/${revId}`);
    if (res.success) {
      setFeedback(res.data?.message || 'Rolled back successfully.');
      await refreshCms();
      loadSection(activeKey);
    } else {
      setError(res.error || 'Rollback failed.');
    }
  };

  const moveArrayItem = (arr: any[], idx: number, dir: -1 | 1, onUpdate: (next: any[]) => void) => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    const copy = [...arr];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onUpdate(copy.map((el, i) => (el && typeof el === 'object' && 'order' in el ? { ...el, order: i + 1 } : el)));
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Dynamic Website CMS</h1>
          <p className="text-slate-500">
            Edit drafts, preview privately, publish live to MySQL, and roll back revisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving || loading}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5 text-blue-600" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            onClick={handlePreview}
            disabled={saving || loading}
            className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 font-semibold flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Draft</span>
          </button>
          <input
            type="text"
            value={publishSummary}
            onChange={(e) => setPublishSummary(e.target.value)}
            placeholder="Publish note (optional)"
            className="w-full sm:w-auto px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-700 min-w-0"
          />
          <button
            type="button"
            onClick={handlePublish}
            disabled={saving || loading}
            className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Publish Live</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible">
        {Object.keys(SECTION_LABELS).map((key) => {
          const meta = sectionsList.find((s) => s.sectionKey === key);
          return (
            <button
              key={key}
              onClick={() => setActiveKey(key)}
              className={`shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl font-semibold border transition flex items-center gap-1.5 ${
                activeKey === key
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span>{SECTION_LABELS[key]}</span>
              {meta?.hasUnpublishedChanges && (
                <span className="w-2 h-2 rounded-full bg-amber-400" title="Unpublished draft changes" />
              )}
            </button>
          );
        })}
      </div>

      {loading || !draft ? (
        <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl border text-center text-slate-400">
          Loading section editor...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div className="xl:col-span-3 space-y-4">
            {/* Section Enable Toggle */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap gap-3 items-center justify-between">
              <div>
                <span className="font-bold text-sm">{SECTION_LABELS[activeKey] || activeKey}</span>
                {hasUnpublished && (
                  <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                    Unpublished Draft Changes
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {openIds.size > 0 && (
                  <button
                    type="button"
                    onClick={collapseAll}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:border-blue-400"
                  >
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                    <span>Collapse all</span>
                  </button>
                )}
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={isEnabled} onChange={(e) => setIsEnabled(e.target.checked)} />
                  <span>Section Enabled Publicly</span>
                </label>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 -mt-3 px-1">Click a section below to open and edit its content.</p>

            {/* HOMEPAGE EDITOR */}
            {activeKey === 'homepage' && (
              <div className="space-y-3">
                <Collapsible id="hero" title="Hero Section" subtitle={draft.heroHeadingLine1En || 'Tag, heading, description and buttons'} openIds={openIds} onToggle={togglePanel}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold block mb-1">Hero Tag (EN)</label>
                      <input value={draft.heroTagEn || ''} onChange={(e) => setDraft({ ...draft, heroTagEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Hero Tag (BN)</label>
                      <input value={draft.heroTagBn || ''} onChange={(e) => setDraft({ ...draft, heroTagBn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Heading Line 1 (EN)</label>
                      <input value={draft.heroHeadingLine1En || ''} onChange={(e) => setDraft({ ...draft, heroHeadingLine1En: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Heading Highlight (EN)</label>
                      <input value={draft.heroHeadingHighlightEn || ''} onChange={(e) => setDraft({ ...draft, heroHeadingHighlightEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="font-semibold block mb-1">Hero Description (EN)</label>
                      <textarea rows={2} value={draft.heroDescriptionEn || ''} onChange={(e) => setDraft({ ...draft, heroDescriptionEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="font-semibold block mb-1">Hero Description (BN)</label>
                      <textarea rows={2} value={draft.heroDescriptionBn || ''} onChange={(e) => setDraft({ ...draft, heroDescriptionBn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Primary Button Label (EN)</label>
                      <input value={draft.primaryCtaTextEn || ''} onChange={(e) => setDraft({ ...draft, primaryCtaTextEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Primary Button Link</label>
                      <input value={draft.primaryCtaLink || ''} onChange={(e) => setDraft({ ...draft, primaryCtaLink: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Secondary Button Label (EN)</label>
                      <input value={draft.secondaryCtaTextEn || ''} onChange={(e) => setDraft({ ...draft, secondaryCtaTextEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Secondary Button Link</label>
                      <input value={draft.secondaryCtaLink || ''} onChange={(e) => setDraft({ ...draft, secondaryCtaLink: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                    </div>
                  </div>
                </Collapsible>

                {/* Carousel Slides */}
                <Collapsible
                  id="carousel"
                  title="Hero Carousel Slides"
                  subtitle="Images, titles and stats for the homepage slider"
                  count={(draft.carouselSlides || []).length}
                  openIds={openIds}
                  onToggle={togglePanel}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-500">
                      Upload your own images (JPG/PNG/WebP), pick from the Media Library, reorder slides, then click Publish Live.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          carouselSlides: [
                            ...(draft.carouselSlides || []),
                            {
                              id: `slide-${Date.now()}`,
                              enabled: true,
                              titleEn: 'New Slide Title',
                              titleBn: 'নতুন স্লাইড',
                              subtitleEn: 'Slide description',
                              subtitleBn: 'বর্ণনা',
                              badgeEn: 'Pathway Care',
                              badgeBn: 'পাথওয়ে',
                              statEn: '100%',
                              statBn: '১০০%',
                              statLabelEn: 'Confidential',
                              statLabelBn: 'গোপনীয়',
                              imageUrl: '',
                              altTextEn: '',
                            },
                          ],
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Slide</span>
                    </button>
                  </div>
                  {(draft.carouselSlides || []).map((slide: any, idx: number) => {
                    const uploadKey = `slide-${idx}`;
                    const isUploading = uploadingImageKey === uploadKey;
                    const updateSlide = (patch: Record<string, any>) => {
                      const next = [...draft.carouselSlides];
                      next[idx] = { ...slide, ...patch };
                      setDraft({ ...draft, carouselSlides: next });
                    };
                    return (
                      <Collapsible
                        key={slide.id || idx}
                        id={`slide-${slide.id || idx}`}
                        nested
                        muted={slide.enabled === false}
                        title={`Slide #${idx + 1}${slide.titleEn ? ` · ${slide.titleEn}` : ''}`}
                        subtitle={slide.enabled === false ? 'Hidden' : slide.subtitleEn}
                        openIds={openIds}
                        onToggle={togglePanel}
                        actions={
                          <>
                            <label className="hidden sm:flex items-center gap-1.5 font-medium text-[11px] cursor-pointer mr-1">
                              <input
                                type="checkbox"
                                checked={slide.enabled !== false}
                                onChange={(e) => updateSlide({ enabled: e.target.checked })}
                              />
                              <span>Enabled</span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                moveArrayItem(draft.carouselSlides, idx, -1, (n) =>
                                  setDraft({ ...draft, carouselSlides: n })
                                )
                              }
                              disabled={idx === 0}
                              title="Move slide up"
                              className="p-1.5 rounded border bg-white dark:bg-slate-900 disabled:opacity-40"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                moveArrayItem(draft.carouselSlides, idx, 1, (n) =>
                                  setDraft({ ...draft, carouselSlides: n })
                                )
                              }
                              disabled={idx === (draft.carouselSlides || []).length - 1}
                              title="Move slide down"
                              className="p-1.5 rounded border bg-white dark:bg-slate-900 disabled:opacity-40"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  carouselSlides: draft.carouselSlides.filter((_: any, i: number) => i !== idx),
                                })
                              }
                              title="Remove slide"
                              className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        }
                      >
                        <label className="sm:hidden flex items-center gap-1.5 font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={slide.enabled !== false}
                            onChange={(e) => updateSlide({ enabled: e.target.checked })}
                          />
                          <span>Slide enabled</span>
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                          <div className="md:col-span-4 space-y-2">
                            <div className="w-full aspect-16/10 rounded-xl overflow-hidden border bg-slate-200 dark:bg-slate-900 flex items-center justify-center">
                              {slide.imageUrl ? (
                                <img
                                  src={resolveMediaUrl(slide.imageUrl)}
                                  alt={slide.altTextEn || slide.titleEn || `Slide ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-[11px] text-slate-400">No image selected</span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <label className="flex-1 px-2.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                <span>{isUploading ? 'Uploading...' : 'Upload Image'}</span>
                                <input
                                  type="file"
                                  accept=".jpg,.jpeg,.png,.webp"
                                  disabled={isUploading}
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    if (f) {
                                      uploadCmsImageFile(f, uploadKey, (url, fileName) =>
                                        updateSlide({
                                          imageUrl: url,
                                          altTextEn: slide.altTextEn || fileName.replace(/\.[^.]+$/, ''),
                                        })
                                      );
                                    }
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  openMediaPicker((url) => updateSlide({ imageUrl: url }))
                                }
                                className="px-2.5 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 font-semibold flex items-center gap-1"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                <span>Pick Media</span>
                              </button>
                            </div>
                          </div>

                          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              placeholder="Title (EN)"
                              value={slide.titleEn || ''}
                              onChange={(e) => updateSlide({ titleEn: e.target.value })}
                              className="p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Title (BN)"
                              value={slide.titleBn || ''}
                              onChange={(e) => updateSlide({ titleBn: e.target.value })}
                              className="p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Subtitle (EN)"
                              value={slide.subtitleEn || ''}
                              onChange={(e) => updateSlide({ subtitleEn: e.target.value })}
                              className="p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Subtitle (BN)"
                              value={slide.subtitleBn || ''}
                              onChange={(e) => updateSlide({ subtitleBn: e.target.value })}
                              className="p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Badge (EN)"
                              value={slide.badgeEn || ''}
                              onChange={(e) => updateSlide({ badgeEn: e.target.value })}
                              className="p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Badge (BN)"
                              value={slide.badgeBn || ''}
                              onChange={(e) => updateSlide({ badgeBn: e.target.value })}
                              className="p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Stat Value (e.g. 100%)"
                              value={slide.statEn || ''}
                              onChange={(e) => updateSlide({ statEn: e.target.value })}
                              className="p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Stat Label (e.g. Confidential)"
                              value={slide.statLabelEn || ''}
                              onChange={(e) => updateSlide({ statLabelEn: e.target.value })}
                              className="p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Image URL (/uploads/media/... or https://...)"
                              value={slide.imageUrl || ''}
                              onChange={(e) => updateSlide({ imageUrl: e.target.value })}
                              className="sm:col-span-2 p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                            <input
                              placeholder="Image Alt Text (EN)"
                              value={slide.altTextEn || ''}
                              onChange={(e) => updateSlide({ altTextEn: e.target.value })}
                              className="sm:col-span-2 p-2 rounded-lg border bg-white dark:bg-slate-900"
                            />
                          </div>
                        </div>
                      </Collapsible>
                    );
                  })}
                </Collapsible>

                {/* Section Order & Enable/Disable */}
                <Collapsible
                  id="order"
                  title="Homepage Section Ordering & Visibility"
                  subtitle="Show, hide and reorder homepage blocks"
                  count={(draft.sectionOrder || []).length}
                  openIds={openIds}
                  onToggle={togglePanel}
                >
                  {(draft.sectionOrder || []).map((blk: any, idx: number) => (
                    <div key={blk.key} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border">
                      <label className="flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={blk.enabled !== false}
                          onChange={(e) => {
                            const next = [...draft.sectionOrder];
                            next[idx] = { ...blk, enabled: e.target.checked };
                            setDraft({ ...draft, sectionOrder: next });
                          }}
                        />
                        <span>{blk.label || blk.key}</span>
                      </label>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => moveArrayItem(draft.sectionOrder, idx, -1, (n) => setDraft({ ...draft, sectionOrder: n }))} className="p-1 border rounded">
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => moveArrayItem(draft.sectionOrder, idx, 1, (n) => setDraft({ ...draft, sectionOrder: n }))} className="p-1 border rounded">
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </Collapsible>

                {/* Bottom CTA */}
                <Collapsible id="bottom-cta" title="Bottom Call-To-Action" subtitle={draft.bottomCtaHeadingEn || 'Heading, description and button'} openIds={openIds} onToggle={togglePanel}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input placeholder="Heading (EN)" value={draft.bottomCtaHeadingEn || ''} onChange={(e) => setDraft({ ...draft, bottomCtaHeadingEn: e.target.value })} className="p-2.5 rounded-xl border" />
                    <input placeholder="Button Text (EN)" value={draft.bottomCtaButtonTextEn || ''} onChange={(e) => setDraft({ ...draft, bottomCtaButtonTextEn: e.target.value })} className="p-2.5 rounded-xl border" />
                    <input placeholder="Description (EN)" value={draft.bottomCtaDescriptionEn || ''} onChange={(e) => setDraft({ ...draft, bottomCtaDescriptionEn: e.target.value })} className="sm:col-span-2 p-2.5 rounded-xl border" />
                  </div>
                </Collapsible>
              </div>
            )}

            {/* ABOUT EDITOR */}
            {activeKey === 'about' && (
              <div className="space-y-3">
                <Collapsible id="about-header" title="Page Header" subtitle={draft.pageTitleEn || 'Badge, title and description'} openIds={openIds} onToggle={togglePanel}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input placeholder="Badge (EN)" value={draft.badgeEn || ''} onChange={(e) => setDraft({ ...draft, badgeEn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <input placeholder="Badge (BN)" value={draft.badgeBn || ''} onChange={(e) => setDraft({ ...draft, badgeBn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <input placeholder="Page Title (EN)" value={draft.pageTitleEn || ''} onChange={(e) => setDraft({ ...draft, pageTitleEn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <input placeholder="Page Title (BN)" value={draft.pageTitleBn || ''} onChange={(e) => setDraft({ ...draft, pageTitleBn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <textarea rows={2} placeholder="Description (EN)" value={draft.pageDescriptionEn || ''} onChange={(e) => setDraft({ ...draft, pageDescriptionEn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <textarea rows={2} placeholder="Description (BN)" value={draft.pageDescriptionBn || ''} onChange={(e) => setDraft({ ...draft, pageDescriptionBn: e.target.value })} className="p-2.5 rounded-xl border" />
                </div>
                </Collapsible>
                <Collapsible id="about-image" title="Hero Image" subtitle={draft.heroImageUrl ? 'Image set' : 'No image yet'} openIds={openIds} onToggle={togglePanel}>
                  {draft.heroImageUrl && (
                    <img src={resolveMediaUrl(draft.heroImageUrl)} alt="About hero" className="w-full max-w-sm aspect-16/10 object-cover rounded-xl border" />
                  )}
                  <div className="flex flex-wrap gap-2 items-center">
                    <input placeholder="Hero Image URL" value={draft.heroImageUrl || ''} onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })} className="flex-1 min-w-[200px] p-2.5 rounded-xl border" />
                    <label className="px-3 py-2.5 rounded-xl bg-blue-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingImageKey === 'about-hero' ? 'Uploading...' : 'Upload Image'}</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) {
                            uploadCmsImageFile(f, 'about-hero', (url) => setDraft({ ...draft, heroImageUrl: url }), 'general');
                          }
                        }}
                      />
                    </label>
                    <button type="button" onClick={() => openMediaPicker((url) => setDraft({ ...draft, heroImageUrl: url }))} className="px-3 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 font-semibold inline-flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Pick Media</span>
                    </button>
                  </div>
                </Collapsible>
                <Collapsible id="about-mission" title="Mission" subtitle={draft.missionTitleEn} openIds={openIds} onToggle={togglePanel}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input placeholder="Mission Title (EN)" value={draft.missionTitleEn || ''} onChange={(e) => setDraft({ ...draft, missionTitleEn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <input placeholder="Mission Title (BN)" value={draft.missionTitleBn || ''} onChange={(e) => setDraft({ ...draft, missionTitleBn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <textarea rows={2} placeholder="Mission Body (EN)" value={draft.missionBodyEn || ''} onChange={(e) => setDraft({ ...draft, missionBodyEn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <textarea rows={2} placeholder="Mission Body (BN)" value={draft.missionBodyBn || ''} onChange={(e) => setDraft({ ...draft, missionBodyBn: e.target.value })} className="p-2.5 rounded-xl border" />
                </div>
                </Collapsible>
                <Collapsible id="about-vision" title="Vision" subtitle={draft.visionTitleEn} openIds={openIds} onToggle={togglePanel}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input placeholder="Vision Title (EN)" value={draft.visionTitleEn || ''} onChange={(e) => setDraft({ ...draft, visionTitleEn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <input placeholder="Vision Title (BN)" value={draft.visionTitleBn || ''} onChange={(e) => setDraft({ ...draft, visionTitleBn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <textarea rows={2} placeholder="Vision Body (EN)" value={draft.visionBodyEn || ''} onChange={(e) => setDraft({ ...draft, visionBodyEn: e.target.value })} className="p-2.5 rounded-xl border" />
                  <textarea rows={2} placeholder="Vision Body (BN)" value={draft.visionBodyBn || ''} onChange={(e) => setDraft({ ...draft, visionBodyBn: e.target.value })} className="p-2.5 rounded-xl border" />
                </div>
                </Collapsible>
              </div>
            )}

            {/* SERVICES EDITOR */}
            {activeKey === 'services' && (
              <div className="space-y-3">
                <Collapsible id="services-header" title="Section Heading & Description" subtitle={draft.pageTitleEn} openIds={openIds} onToggle={togglePanel}>
                  <input placeholder="Section Heading (EN)" value={draft.pageTitleEn || ''} onChange={(e) => setDraft({ ...draft, pageTitleEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                  <textarea rows={2} placeholder="Section Description (EN)" value={draft.pageDescriptionEn || ''} onChange={(e) => setDraft({ ...draft, pageDescriptionEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                </Collapsible>
                <div className="flex justify-between items-center px-1 pt-1">
                  <h2 className="font-bold text-sm">Services & Recovery Programs ({(draft.services || []).length})</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        services: [
                          ...(draft.services || []),
                          {
                            id: `srv-${Date.now()}`,
                            order: (draft.services?.length || 0) + 1,
                            enabled: true,
                            titleEn: 'New Service',
                            titleBn: 'নতুন সেবা',
                            descriptionEn: 'Service description',
                            descriptionBn: 'সেবার বিবরণ',
                            imageUrl: '',
                            ctaLabelEn: 'Learn More',
                            ctaLabelBn: 'বিস্তারিত',
                            ctaLink: '/doctors',
                          },
                        ],
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold"
                  >
                    + Add Service Card
                  </button>
                </div>

                {(draft.services || []).map((srv: any, idx: number) => (
                  <Collapsible
                    key={srv.id || idx}
                    id={`srv-${srv.id || idx}`}
                    title={`#${idx + 1} · ${srv.titleEn || 'Untitled service'}`}
                    subtitle={srv.ctaLink}
                    openIds={openIds}
                    onToggle={togglePanel}
                    actions={
                      <>
                        <button type="button" title="Move up" className="p-1.5 rounded border" onClick={() => moveArrayItem(draft.services, idx, -1, (n) => setDraft({ ...draft, services: n }))}><ArrowUp className="w-3.5 h-3.5" /></button>
                        <button type="button" title="Move down" className="p-1.5 rounded border" onClick={() => moveArrayItem(draft.services, idx, 1, (n) => setDraft({ ...draft, services: n }))}><ArrowDown className="w-3.5 h-3.5" /></button>
                        <button type="button" title="Delete" onClick={() => setDraft({ ...draft, services: draft.services.filter((_: any, i: number) => i !== idx) })} className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"><Trash2 className="w-3.5 h-3.5" /></button>
                      </>
                    }
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input placeholder="Title (EN)" value={srv.titleEn || ''} onChange={(e) => { const n = [...draft.services]; n[idx] = { ...srv, titleEn: e.target.value }; setDraft({ ...draft, services: n }); }} className="p-2 rounded-lg border" />
                      <input placeholder="Link URL" value={srv.ctaLink || ''} onChange={(e) => { const n = [...draft.services]; n[idx] = { ...srv, ctaLink: e.target.value }; setDraft({ ...draft, services: n }); }} className="p-2 rounded-lg border" />
                      <textarea rows={2} placeholder="Description (EN)" value={srv.descriptionEn || ''} onChange={(e) => { const n = [...draft.services]; n[idx] = { ...srv, descriptionEn: e.target.value }; setDraft({ ...draft, services: n }); }} className="sm:col-span-2 p-2 rounded-lg border" />
                      <div className="sm:col-span-2 flex gap-2">
                        <input placeholder="Image URL" value={srv.imageUrl || ''} onChange={(e) => { const n = [...draft.services]; n[idx] = { ...srv, imageUrl: e.target.value }; setDraft({ ...draft, services: n }); }} className="flex-1 p-2 rounded-lg border" />
                        <button type="button" onClick={() => openMediaPicker((url) => { const n = [...draft.services]; n[idx] = { ...srv, imageUrl: url }; setDraft({ ...draft, services: n }); })} className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 font-semibold">Pick Media</button>
                      </div>
                    </div>
                  </Collapsible>
                ))}
              </div>
            )}

            {/* FAQS EDITOR */}
            {activeKey === 'faqs' && Array.isArray(draft) && (
              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <h2 className="font-bold text-sm">FAQ Items ({draft.length})</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft([
                        ...draft,
                        { id: `faq-${Date.now()}`, order: draft.length + 1, enabled: true, questionEn: '', questionBn: '', answerEn: '', answerBn: '' },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold"
                  >
                    + Add Question
                  </button>
                </div>

                {draft.map((faq: any, idx: number) => (
                  <Collapsible
                    key={faq.id || idx}
                    id={`faq-${faq.id || idx}`}
                    title={`Q${idx + 1} · ${faq.questionEn || 'New question'}`}
                    subtitle={faq.enabled === false ? 'Hidden' : faq.questionBn}
                    muted={faq.enabled === false}
                    openIds={openIds}
                    onToggle={togglePanel}
                    actions={
                      <>
                        <label className="flex items-center gap-1 text-[11px] font-medium cursor-pointer mr-1" title="Show on website">
                          <input type="checkbox" checked={faq.enabled !== false} onChange={(e) => { const n = [...draft]; n[idx] = { ...faq, enabled: e.target.checked }; setDraft(n); }} />
                          <span className="hidden sm:inline">Enabled</span>
                        </label>
                        <button type="button" title="Move up" className="p-1.5 rounded border" onClick={() => moveArrayItem(draft, idx, -1, setDraft)}><ArrowUp className="w-3.5 h-3.5" /></button>
                        <button type="button" title="Move down" className="p-1.5 rounded border" onClick={() => moveArrayItem(draft, idx, 1, setDraft)}><ArrowDown className="w-3.5 h-3.5" /></button>
                        <button type="button" title="Delete" onClick={() => setDraft(draft.filter((_: any, i: number) => i !== idx))} className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"><Trash2 className="w-3.5 h-3.5" /></button>
                      </>
                    }
                  >
                    <input placeholder="Question (EN)" value={faq.questionEn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...faq, questionEn: e.target.value }; setDraft(n); }} className="w-full p-2 rounded-lg border" />
                    <textarea rows={2} placeholder="Answer (EN)" value={faq.answerEn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...faq, answerEn: e.target.value }; setDraft(n); }} className="w-full p-2 rounded-lg border" />
                    <input placeholder="Question (BN)" value={faq.questionBn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...faq, questionBn: e.target.value }; setDraft(n); }} className="w-full p-2 rounded-lg border" />
                    <textarea rows={2} placeholder="Answer (BN)" value={faq.answerBn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...faq, answerBn: e.target.value }; setDraft(n); }} className="w-full p-2 rounded-lg border" />
                  </Collapsible>
                ))}
              </div>
            )}

            {/* ARTICLES EDITOR */}
            {activeKey === 'articles' && Array.isArray(draft) && (
              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <h2 className="font-bold text-sm">Educational Library Articles ({draft.length})</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft([
                        ...draft,
                        {
                          id: `article-${Date.now()}`,
                          slug: `article-${Date.now()}`,
                          status: 'draft',
                          category: 'Coping Tools',
                          categoryBn: 'মানসিক কৌশল',
                          titleEn: 'New Article',
                          titleBn: 'নতুন আর্টিকেল',
                          summaryEn: '',
                          summaryBn: '',
                          contentEn: '',
                          contentBn: '',
                          readTimeEn: '3 min read',
                          readTimeBn: '৩ মিনিট পড়া',
                          tags: [],
                          featuredImageUrl: '',
                        },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold"
                  >
                    + Add Article
                  </button>
                </div>

                {draft.map((art: any, idx: number) => (
                  <Collapsible
                    key={art.id || idx}
                    id={`art-${art.id || idx}`}
                    title={art.titleEn || `Article #${idx + 1}`}
                    subtitle={`${art.category || 'Uncategorized'} · ${art.status === 'published' ? 'Published' : 'Draft'}`}
                    openIds={openIds}
                    onToggle={togglePanel}
                    actions={
                      <>
                        <select
                          value={art.status || 'draft'}
                          onChange={(e) => {
                            const n = [...draft];
                            n[idx] = { ...art, status: e.target.value };
                            setDraft(n);
                          }}
                          className="p-1 rounded border font-semibold"
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                        </select>
                        <button type="button" title="Delete" onClick={() => setDraft(draft.filter((_: any, i: number) => i !== idx))} className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"><Trash2 className="w-3.5 h-3.5" /></button>
                      </>
                    }
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input placeholder="Title (EN)" value={art.titleEn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...art, titleEn: e.target.value }; setDraft(n); }} className="p-2 rounded-lg border" />
                      <input placeholder="Title (BN)" value={art.titleBn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...art, titleBn: e.target.value }; setDraft(n); }} className="p-2 rounded-lg border" />
                      <input placeholder="Category" value={art.category || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...art, category: e.target.value }; setDraft(n); }} className="p-2 rounded-lg border" />
                      <input placeholder="Featured Image URL" value={art.featuredImageUrl || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...art, featuredImageUrl: e.target.value }; setDraft(n); }} className="p-2 rounded-lg border" />
                      <div className="sm:col-span-2 flex flex-wrap gap-2">
                        <label className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingImageKey === `art-${idx}` ? 'Uploading...' : 'Upload Image'}</span>
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (f) {
                                uploadCmsImageFile(f, `art-${idx}`, (url) => {
                                  const n = [...draft];
                                  n[idx] = { ...art, featuredImageUrl: url };
                                  setDraft(n);
                                }, 'articles');
                              }
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => openMediaPicker((url) => { const n = [...draft]; n[idx] = { ...art, featuredImageUrl: url }; setDraft(n); })}
                          className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 font-semibold inline-flex items-center gap-1"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Pick Media</span>
                        </button>
                      </div>
                      <textarea rows={2} placeholder="Summary (EN)" value={art.summaryEn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...art, summaryEn: e.target.value }; setDraft(n); }} className="p-2 rounded-lg border" />
                      <textarea rows={2} placeholder="Summary (BN)" value={art.summaryBn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...art, summaryBn: e.target.value }; setDraft(n); }} className="p-2 rounded-lg border" />
                      <textarea rows={3} placeholder="Content (EN)" value={art.contentEn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...art, contentEn: e.target.value }; setDraft(n); }} className="sm:col-span-2 p-2 rounded-lg border" />
                      <textarea rows={3} placeholder="Content (BN)" value={art.contentBn || ''} onChange={(e) => { const n = [...draft]; n[idx] = { ...art, contentBn: e.target.value }; setDraft(n); }} className="sm:col-span-2 p-2 rounded-lg border" />
                    </div>
                  </Collapsible>
                ))}
              </div>
            )}

            {/* CONTACT EDITOR */}
            {activeKey === 'contact' && (
              <div className="space-y-3">
                <Collapsible id="contact-page" title="Page Title" subtitle={draft.pageTitleEn} openIds={openIds} onToggle={togglePanel}>
                <input placeholder="Page Title (EN)" value={draft.pageTitleEn || ''} onChange={(e) => setDraft({ ...draft, pageTitleEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                </Collapsible>
                <Collapsible id="contact-email" title="Email Addresses" subtitle={draft.supportEmail} openIds={openIds} onToggle={togglePanel}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Support Email" value={draft.supportEmail || ''} onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })} className="p-2.5 rounded-xl border" />
                <input placeholder="Privacy Email" value={draft.privacyEmail || ''} onChange={(e) => setDraft({ ...draft, privacyEmail: e.target.value })} className="p-2.5 rounded-xl border" />
                </div>
                </Collapsible>
                <Collapsible id="contact-phone" title="Phone Numbers" subtitle={draft.phoneNumber} openIds={openIds} onToggle={togglePanel}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Phone Number" value={draft.phoneNumber || ''} onChange={(e) => setDraft({ ...draft, phoneNumber: e.target.value })} className="p-2.5 rounded-xl border" />
                <input placeholder="Crisis Helpline" value={draft.crisisPhoneNumber || ''} onChange={(e) => setDraft({ ...draft, crisisPhoneNumber: e.target.value })} className="p-2.5 rounded-xl border" />
                </div>
                </Collapsible>
                <Collapsible id="contact-office" title="Office Hours & Address" subtitle={draft.officeHoursEn} openIds={openIds} onToggle={togglePanel}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Office Hours (EN)" value={draft.officeHoursEn || ''} onChange={(e) => setDraft({ ...draft, officeHoursEn: e.target.value })} className="p-2.5 rounded-xl border" />
                <input placeholder="Office Address (EN)" value={draft.officeAddressEn || ''} onChange={(e) => setDraft({ ...draft, officeAddressEn: e.target.value })} className="sm:col-span-2 p-2.5 rounded-xl border" />
                </div>
                </Collapsible>
              </div>
            )}

            {/* NAVIGATION EDITOR */}
            {activeKey === 'navigation' && (
              <div className="space-y-3">
                <Collapsible id="nav-announce" title="Top Announcement Bar" subtitle={draft.showAnnouncementBar === false ? 'Hidden' : draft.announcementEn} openIds={openIds} onToggle={togglePanel}>
                <label className="flex items-center gap-2 font-bold">
                  <input type="checkbox" checked={draft.showAnnouncementBar !== false} onChange={(e) => setDraft({ ...draft, showAnnouncementBar: e.target.checked })} />
                  <span>Show Top Announcement Bar</span>
                </label>
                <input placeholder="Announcement Text (EN)" value={draft.announcementEn || ''} onChange={(e) => setDraft({ ...draft, announcementEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                </Collapsible>
                <Collapsible
                  id="nav-links"
                  title="Header Links"
                  subtitle="Menu items shown in the site header"
                  count={(draft.items || []).length}
                  openIds={openIds}
                  onToggle={togglePanel}
                >
                <div className="flex justify-end items-center">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        items: [...(draft.items || []), { id: `nav-${Date.now()}`, url: '/', labelEn: 'New Link', labelBn: 'নতুন', order: (draft.items?.length || 0) + 1, enabled: true }],
                      })
                    }
                    className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold"
                  >
                    + Add Nav Item
                  </button>
                </div>
                {(draft.items || []).map((item: any, idx: number) => (
                  <div key={item.id || idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border">
                    <input value={item.labelEn || ''} onChange={(e) => { const n = [...draft.items]; n[idx] = { ...item, labelEn: e.target.value }; setDraft({ ...draft, items: n }); }} placeholder="Label (EN)" className="p-2 rounded-lg border" />
                    <input value={item.labelBn || ''} onChange={(e) => { const n = [...draft.items]; n[idx] = { ...item, labelBn: e.target.value }; setDraft({ ...draft, items: n }); }} placeholder="Label (BN)" className="p-2 rounded-lg border" />
                    <input value={item.url || ''} onChange={(e) => { const n = [...draft.items]; n[idx] = { ...item, url: e.target.value }; setDraft({ ...draft, items: n }); }} placeholder="/path" className="p-2 rounded-lg border" />
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={item.enabled !== false} onChange={(e) => { const n = [...draft.items]; n[idx] = { ...item, enabled: e.target.checked }; setDraft({ ...draft, items: n }); }} /><span>Enabled</span></label>
                    <div className="flex gap-1 justify-end">
                      <button type="button" onClick={() => moveArrayItem(draft.items, idx, -1, (n) => setDraft({ ...draft, items: n }))}><ArrowUp className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => moveArrayItem(draft.items, idx, 1, (n) => setDraft({ ...draft, items: n }))}><ArrowDown className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setDraft({ ...draft, items: draft.items.filter((_: any, i: number) => i !== idx) })} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
                </Collapsible>
              </div>
            )}

            {/* FOOTER EDITOR */}
            {activeKey === 'footer' && (
              <div className="space-y-3">
                <Collapsible id="footer-banner" title="Footer Banner" subtitle={draft.bannerHeadingEn} openIds={openIds} onToggle={togglePanel}>
                <input placeholder="Banner Heading (EN)" value={draft.bannerHeadingEn || ''} onChange={(e) => setDraft({ ...draft, bannerHeadingEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                <input placeholder="Banner Subtext (EN)" value={draft.bannerSubtextEn || ''} onChange={(e) => setDraft({ ...draft, bannerSubtextEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                </Collapsible>
                <Collapsible id="footer-brand" title="Brand, Disclaimer & Copyright" subtitle={draft.brandTaglineEn} openIds={openIds} onToggle={togglePanel}>
                <input placeholder="Brand Tagline (EN)" value={draft.brandTaglineEn || ''} onChange={(e) => setDraft({ ...draft, brandTaglineEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                <textarea rows={2} placeholder="Medical Disclaimer (EN)" value={draft.disclaimerEn || ''} onChange={(e) => setDraft({ ...draft, disclaimerEn: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                <input placeholder="Copyright Text" value={draft.copyrightText || ''} onChange={(e) => setDraft({ ...draft, copyrightText: e.target.value })} className="w-full p-2.5 rounded-xl border" />
                </Collapsible>
              </div>
            )}

            {/* SEO EDITOR */}
            {activeKey === 'seo' && (
              <div className="space-y-3">
                <h2 className="font-bold text-sm px-1">SEO Metadata Per Route ({(draft.pages || []).length})</h2>
                {(draft.pages || []).map((page: any, idx: number) => (
                  <Collapsible
                    key={page.route || idx}
                    id={`seo-${page.route || idx}`}
                    title={`${page.pageName || 'Page'} (${page.route || '/'})`}
                    subtitle={page.title}
                    openIds={openIds}
                    onToggle={togglePanel}
                  >
                    <input placeholder="Page Title" value={page.title || ''} onChange={(e) => { const n = [...draft.pages]; n[idx] = { ...page, title: e.target.value }; setDraft({ ...draft, pages: n }); }} className="w-full p-2 rounded-lg border" />
                    <textarea rows={2} placeholder="Meta Description" value={page.description || ''} onChange={(e) => { const n = [...draft.pages]; n[idx] = { ...page, description: e.target.value }; setDraft({ ...draft, pages: n }); }} className="w-full p-2 rounded-lg border" />
                  </Collapsible>
                ))}
              </div>
            )}
          </div>

          {/* Revision History Sidebar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit xl:sticky xl:top-4">
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <History className="w-4 h-4 text-blue-600" />
              <span>Revision History</span>
            </h2>
            {revisions.length === 0 ? (
              <p className="text-slate-400">No published revisions yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
                {revisions.map((rev) => (
                  <div key={rev.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span>v{rev.version_number}</span>
                      <button
                        type="button"
                        onClick={() => handleRollback(rev.id)}
                        className="text-blue-600 hover:underline flex items-center gap-1 text-[11px]"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restore</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">{rev.summary}</p>
                    <p className="text-[10px] text-slate-400">
                      {rev.published_by} &bull; {new Date(rev.published_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Media Library Picker Modal */}
      {mediaPickerCallback && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-6 space-y-4 border max-h-[85vh] overflow-y-auto">
            <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
              <h3 className="font-bold text-base">Select Image from Media Library</h3>
              <div className="flex items-center gap-3">
                <label className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImageKey === 'modal' ? 'Uploading...' : 'Upload New Image'}</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    disabled={uploadingImageKey === 'modal'}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) {
                        uploadCmsImageFile(f, 'modal', (url) => {
                          mediaPickerCallback(url);
                          setMediaPickerCallback(null);
                        });
                      }
                    }}
                  />
                </label>
                <button onClick={() => setMediaPickerCallback(null)} className="font-semibold text-slate-500">Close</button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {mediaAssets.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    mediaPickerCallback(a.url);
                    setMediaPickerCallback(null);
                  }}
                  className="border rounded-xl overflow-hidden text-left hover:border-blue-600 transition"
                >
                  <img src={resolveMediaUrl(a.url)} alt={a.alt_text_en || a.file_name} className="w-full h-28 object-cover bg-slate-100" />
                  <div className="p-2 text-[11px] font-semibold truncate">{a.file_name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
