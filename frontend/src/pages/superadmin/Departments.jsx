import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  getAdminDepartments,
  getAdminDepartmentById,
  createAdminDepartment,
  updateAdminDepartment,
  deleteAdminDepartment,
  getCenterTypes,
  uploadOrgImage,
  uploadOrgPdf,
} from '../../api';
import { useToast } from '../../context/ToastContext';
import {
  Layers, Plus, ExternalLink, Settings2, Trash2, Save, ArrowLeft,
  BookOpen, Building2, Bell, Image as ImageIcon, Phone, Sparkles,
  Upload, FileText, Eye, EyeOff, CheckCircle2, Monitor, Heart,
  Briefcase, TrendingUp, GraduationCap, Award, Users, Target, Compass, Zap, Shield, Rocket
} from 'lucide-react';

const ICON_OPTIONS = [
  { value: 'monitor', label: 'Monitor / IT', Icon: Monitor },
  { value: 'heart', label: 'Heart / Medical', Icon: Heart },
  { value: 'sparkles', label: 'Sparkles / Wellness', Icon: Sparkles },
  { value: 'briefcase', label: 'Briefcase / Skill', Icon: Briefcase },
  { value: 'trending', label: 'Trending / Finance', Icon: TrendingUp },
  { value: 'graduation', label: 'Graduation / Academic', Icon: GraduationCap },
  { value: 'award', label: 'Award / Coaching', Icon: Award },
  { value: 'book', label: 'Book / Study', Icon: BookOpen },
  { value: 'building', label: 'Building / Unit', Icon: Building2 },
  { value: 'users', label: 'Users / Community', Icon: Users },
  { value: 'target', label: 'Target / Placement', Icon: Target },
  { value: 'compass', label: 'Compass / Guidance', Icon: Compass },
  { value: 'zap', label: 'Zap / Fast Track', Icon: Zap },
  { value: 'shield', label: 'Shield / Certified', Icon: Shield },
  { value: 'rocket', label: 'Rocket / Innovation', Icon: Rocket },
  { value: 'layers', label: 'Layers / Department', Icon: Layers },
];

const iconLookup = Object.fromEntries(ICON_OPTIONS.map((o) => [o.value, o.Icon]));

const makeSlug = (val = '') =>
  String(val)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export default function Departments() {
  const { showSuccess, showError } = useToast();
  const [departments, setDepartments] = useState([]);
  const [centerTypes, setCenterTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState(null);
  const [deptDetail, setDeptDetail] = useState(null);
  const [linkedCourses, setLinkedCourses] = useState([]);
  const [linkedPartners, setLinkedPartners] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('hero');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    shortLabel: '',
    slug: '',
    code: '',
    centerTypeMatch: '',
    icon: 'layers',
    themeColor: '#2563eb',
    description: '',
  });
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Sub-forms inside detail workspace
  const [newStat, setNewStat] = useState({ label: '', value: '', icon: 'award' });
  const [newHighlight, setNewHighlight] = useState({ icon: 'check', title: '', description: '' });
  const [newService, setNewService] = useState({ title: '', duration: '', description: '', topicsText: '' });
  const [newNotice, setNewNotice] = useState({ title: '', description: '', category: 'General', badge: 'New', pdfUrl: '' });
  const [newPhoto, setNewPhoto] = useState({ url: '', caption: '' });

  const loadList = async () => {
    setLoading(true);
    try {
      const [deptRes, ctRes] = await Promise.all([
        getAdminDepartments(),
        getCenterTypes().catch(() => ({ data: { centerTypes: [] } })),
      ]);
      setDepartments(deptRes.data?.departments || []);
      setCenterTypes(ctRes.data?.centerTypes || []);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const openDepartmentManager = async (id) => {
    setSelectedId(id);
    setActiveTab('hero');
    setDetailLoading(true);
    try {
      const res = await getAdminDepartmentById(id);
      setDeptDetail(res.data?.department || null);
      setLinkedCourses(res.data?.courses || []);
      setLinkedPartners(res.data?.partners || []);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load department details');
      setSelectedId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    setCreating(true);
    try {
      const res = await createAdminDepartment({
        name: createForm.name.trim(),
        shortLabel: createForm.shortLabel.trim() || createForm.name.trim(),
        slug: createForm.slug.trim() || makeSlug(createForm.name),
        code: createForm.code.trim(),
        centerTypeMatch: createForm.centerTypeMatch.trim() || createForm.name.trim(),
        icon: createForm.icon,
        themeColor: createForm.themeColor,
        hero: {
          description: createForm.description.trim(),
        },
      });
      showSuccess('Department unit created');
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        shortLabel: '',
        slug: '',
        code: '',
        centerTypeMatch: '',
        icon: 'layers',
        themeColor: '#2563eb',
        description: '',
      });
      await loadList();
      if (res.data?.department?._id) {
        openDepartmentManager(res.data.department._id);
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to create department');
    } finally {
      setCreating(false);
    }
  };

  const handleQuickToggle = async (dept, field) => {
    try {
      const res = await updateAdminDepartment(dept._id, { [field]: !dept[field] });
      setDepartments((prev) =>
        prev.map((d) => (d._id === dept._id ? { ...d, ...res.data.department } : d))
      );
      showSuccess('Updated');
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to update');
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete unit "${dept.name}"? This only deletes the department homepage config (courses & partners remain safe).`)) {
      return;
    }
    try {
      await deleteAdminDepartment(dept._id);
      showSuccess('Department deleted');
      if (selectedId === dept._id) {
        setSelectedId(null);
        setDeptDetail(null);
      }
      loadList();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to delete');
    }
  };

  const saveDepartment = async (updatedOverride = null) => {
    const payload = updatedOverride || deptDetail;
    if (!payload) return;
    setSaving(true);
    try {
      const res = await updateAdminDepartment(payload._id, {
        name: payload.name,
        slug: payload.slug,
        shortLabel: payload.shortLabel,
        code: payload.code,
        centerTypeMatch: payload.centerTypeMatch,
        icon: payload.icon,
        themeColor: payload.themeColor,
        order: Number(payload.order || 0),
        isActive: payload.isActive !== false,
        showInHero: payload.showInHero !== false,
        hero: payload.hero,
        stats: payload.stats,
        about: payload.about,
        services: payload.services,
        notices: payload.notices,
        gallery: payload.gallery,
        contact: payload.contact,
      });
      setDeptDetail(res.data.department);
      showSuccess('Department saved');
      loadList();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save department');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (file, onDone) => {
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      onDone(res.data.imageUrl);
      showSuccess('Image uploaded');
    } catch (err) {
      showError(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handlePdfUpload = async (file, onDone) => {
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('pdf', file);
    try {
      const res = await uploadOrgPdf(fd);
      onDone(res.data.pdfUrl);
      showSuccess('PDF uploaded');
    } catch (err) {
      showError(err.response?.data?.message || 'PDF upload failed');
    } finally {
      setUploading(false);
    }
  };

  if (selectedId) {
    if (detailLoading || !deptDetail) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
        </div>
      );
    }

    const tabs = [
      { key: 'hero', label: 'Unit & Hero Setup', icon: Sparkles },
      { key: 'about', label: 'Stats & About', icon: Layers },
      { key: 'courses', label: `Courses & Centers (${linkedCourses.length})`, icon: BookOpen },
      { key: 'services', label: `Programs (${(deptDetail.services || []).length})`, icon: Briefcase },
      { key: 'notices', label: `Notices & Gallery (${(deptDetail.notices || []).length})`, icon: Bell },
      { key: 'contact', label: 'Contact & Head', icon: Phone },
    ];

    const hero = deptDetail.hero || {};
    const about = deptDetail.about || {};
    const contact = deptDetail.contact || {};

    return (
      <div className="space-y-5">
        {/* Top Management Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setDeptDetail(null);
              }}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              title="Back to all units"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">{deptDetail.name}</h1>
                {deptDetail.code && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold">
                    {deptDetail.code}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Public URL: <code className="text-indigo-600 font-semibold">/department/{deptDetail.slug}</code>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/department/${deptDetail.slug}`}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary text-xs flex items-center gap-1.5 px-3.5 py-2"
            >
              <ExternalLink className="w-3.5 h-3.5" /> View Live Page
            </a>
            <button
              type="button"
              onClick={() => saveDepartment()}
              disabled={saving}
              className="btn-primary text-xs flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Department'}
            </button>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => {
            const TabIcon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  activeTab === t.key
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <TabIcon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Unit & Hero Setup */}
        {activeTab === 'hero' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Unit Identity & Hero Button</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Department Name *</label>
                  <input
                    type="text"
                    value={deptDetail.name || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, name: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hero Button Label (Short)</label>
                  <input
                    type="text"
                    value={deptDetail.shortLabel || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, shortLabel: e.target.value })}
                    placeholder="e.g. Computer & IT"
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={deptDetail.slug || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, slug: makeSlug(e.target.value) })}
                    className="input-field text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit Code</label>
                  <input
                    type="text"
                    value={deptDetail.code || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, code: e.target.value })}
                    placeholder="UNIT-01"
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={deptDetail.order ?? 0}
                    onChange={(e) => setDeptDetail({ ...deptDetail, order: Number(e.target.value) })}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Linked Center Type / Course Category Match
                </label>
                <input
                  type="text"
                  list="center-type-options"
                  value={deptDetail.centerTypeMatch || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, centerTypeMatch: e.target.value })}
                  placeholder="Matches Course.centerType & Partner.centerType"
                  className="input-field text-sm"
                />
                <datalist id="center-type-options">
                  {centerTypes.map((ct) => (
                    <option key={ct._id} value={ct.name} />
                  ))}
                </datalist>
                <p className="text-[11px] text-slate-400 mt-1">
                  Courses and partner centers with this Center Type automatically appear on this department homepage.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Icon</label>
                  <select
                    value={deptDetail.icon || 'book'}
                    onChange={(e) => setDeptDetail({ ...deptDetail, icon: e.target.value })}
                    className="input-field text-sm"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Theme Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={deptDetail.themeColor || '#2563eb'}
                      onChange={(e) => setDeptDetail({ ...deptDetail, themeColor: e.target.value })}
                      className="w-11 h-10 rounded-lg border border-slate-200 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={deptDetail.themeColor || '#2563eb'}
                      onChange={(e) => setDeptDetail({ ...deptDetail, themeColor: e.target.value })}
                      className="input-field text-sm flex-1 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deptDetail.isActive !== false}
                    onChange={(e) => setDeptDetail({ ...deptDetail, isActive: e.target.checked })}
                  />
                  Department Active (Public Homepage Live)
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deptDetail.showInHero !== false}
                    onChange={(e) => setDeptDetail({ ...deptDetail, showInHero: e.target.checked })}
                  />
                  Show Button Below Hero Stat Cards
                </label>
              </div>
            </div>

            <div className="card space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Department Hero Banner Content</h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Top Badge</label>
                <input
                  type="text"
                  value={hero.badge || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, hero: { ...hero, badge: e.target.value } })}
                  placeholder="e.g. IT & Software Unit"
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Hero Heading</label>
                <input
                  type="text"
                  value={hero.heading || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, hero: { ...hero, heading: e.target.value } })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Hero Subheading</label>
                <input
                  type="text"
                  value={hero.subheading || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, hero: { ...hero, subheading: e.target.value } })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Hero Description</label>
                <textarea
                  rows="3"
                  value={hero.description || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, hero: { ...hero, description: e.target.value } })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Banner Image URL (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={hero.bannerImage || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, hero: { ...hero, bannerImage: e.target.value } })}
                    placeholder="Paste URL or upload..."
                    className="input-field text-sm flex-1"
                  />
                  <label className="btn-secondary text-xs flex items-center gap-1.5 px-3 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" /> {uploading ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files[0], (url) => setDeptDetail({ ...deptDetail, hero: { ...hero, bannerImage: url } }))}
                    />
                  </label>
                </div>
                <div className="flex items-center gap-3 mt-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                  <label className="text-xs font-bold text-slate-600 whitespace-nowrap">
                    Background Opacity: <span className="text-indigo-600">{hero.bannerOpacity ?? 40}%</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={hero.bannerOpacity ?? 40}
                    onChange={(e) => setDeptDetail({ ...deptDetail, hero: { ...hero, bannerOpacity: Number(e.target.value) } })}
                    className="flex-1 accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Primary CTA Text</label>
                  <input
                    type="text"
                    value={hero.ctaPrimaryText || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, hero: { ...hero, ctaPrimaryText: e.target.value } })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Primary CTA Link</label>
                  <input
                    type="text"
                    value={hero.ctaPrimaryLink || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, hero: { ...hero, ctaPrimaryLink: e.target.value } })}
                    className="input-field text-sm"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Stats & About */}
        {activeTab === 'about' && (
          <div className="space-y-6">
            <div className="card space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Department Stat Cards</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(deptDetail.stats || []).map((st, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-base font-black text-slate-900">{st.value}</p>
                      <p className="text-xs text-slate-500 font-semibold">{st.label}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const arr = [...(deptDetail.stats || [])];
                        arr.splice(idx, 1);
                        setDeptDetail({ ...deptDetail, stats: arr });
                      }}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  placeholder="Label (e.g. Lab Hours)"
                  value={newStat.label}
                  onChange={(e) => setNewStat({ ...newStat, label: e.target.value })}
                  className="input-field text-xs"
                />
                <input
                  type="text"
                  placeholder="Value (e.g. 25+)"
                  value={newStat.value}
                  onChange={(e) => setNewStat({ ...newStat, value: e.target.value })}
                  className="input-field text-xs"
                />
                <select
                  value={newStat.icon}
                  onChange={(e) => setNewStat({ ...newStat, icon: e.target.value })}
                  className="input-field text-xs"
                >
                  {ICON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!newStat.label.trim() || !newStat.value.trim()) return;
                    setDeptDetail({
                      ...deptDetail,
                      stats: [...(deptDetail.stats || []), { ...newStat }],
                    });
                    setNewStat({ label: '', value: '', icon: 'award' });
                  }}
                  className="btn-primary text-xs flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Stat
                </button>
              </div>
            </div>

            <div className="card space-y-4">
              <h3 className="font-bold text-slate-900 text-base">About, Mission, Vision & Unit Highlights</h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">About Title</label>
                <input
                  type="text"
                  value={about.title || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, about: { ...about, title: e.target.value } })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows="3"
                  value={about.description || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, about: { ...about, description: e.target.value } })}
                  className="input-field text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit Mission</label>
                  <textarea
                    rows="2"
                    value={about.mission || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, about: { ...about, mission: e.target.value } })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit Vision</label>
                  <textarea
                    rows="2"
                    value={about.vision || ''}
                    onChange={(e) => setDeptDetail({ ...deptDetail, about: { ...about, vision: e.target.value } })}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">Unit Highlights</h4>
                {(about.highlights || []).map((h, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-800">{h.title}</p>
                      <p className="text-xs text-slate-500">{h.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const arr = [...(about.highlights || [])];
                        arr.splice(i, 1);
                        setDeptDetail({ ...deptDetail, about: { ...about, highlights: arr } });
                      }}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <select
                    value={newHighlight.icon}
                    onChange={(e) => setNewHighlight({ ...newHighlight, icon: e.target.value })}
                    className="input-field text-xs"
                  >
                    {ICON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <input
                    type="text"
                    placeholder="Highlight title"
                    value={newHighlight.title}
                    onChange={(e) => setNewHighlight({ ...newHighlight, title: e.target.value })}
                    className="input-field text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Short description"
                    value={newHighlight.description}
                    onChange={(e) => setNewHighlight({ ...newHighlight, description: e.target.value })}
                    className="input-field text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newHighlight.title.trim()) return;
                      setDeptDetail({
                        ...deptDetail,
                        about: { ...about, highlights: [...(about.highlights || []), { ...newHighlight }] },
                      });
                      setNewHighlight({ icon: 'check', title: '', description: '' });
                    }}
                    className="btn-primary text-xs flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Highlight
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Linked Courses & Partner Centers */}
        {activeTab === 'courses' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Linked Courses ({linkedCourses.length})</h3>
                  <p className="text-xs text-slate-500">Matched by Center Type: <strong>{deptDetail.centerTypeMatch || deptDetail.name}</strong></p>
                </div>
                <Link to="/admin/courses" className="btn-primary text-xs px-3 py-2 flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> Manage Courses
                </Link>
              </div>
              {linkedCourses.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-6 text-center">No courses assigned to this Center Type yet.</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {linkedCourses.map((c) => (
                    <div key={c._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{c.name}</p>
                        <p className="text-xs text-slate-500">
                          {c.code || 'No Code'} • {c.duration || 'Flexible'} • {c.isFree ? 'Free' : `₹${c.salePrice || c.fee || 0}`}
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Linked Partner Centers ({linkedPartners.length})</h3>
                  <p className="text-xs text-slate-500">Institutes operating under this department vertical</p>
                </div>
                <Link to="/admin/franchises" className="btn-secondary text-xs px-3 py-2">
                  Manage Centers
                </Link>
              </div>
              {linkedPartners.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-6 text-center">No partner centers matched yet.</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {linkedPartners.map((p) => (
                    <div key={p._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{p.instituteName}</p>
                        <p className="text-xs text-slate-500">{p.franchiseId} • {p.city}, {p.state}</p>
                      </div>
                      <a
                        href={`/institute/${p.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                      >
                        Visit <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Services & Programs */}
        {activeTab === 'services' && (
          <div className="card space-y-5">
            <h3 className="font-bold text-slate-900 text-base">Department Services & Training Tracks</h3>
            <div className="space-y-3">
              {(deptDetail.services || []).map((srv, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-slate-900 text-sm">{srv.title}</h4>
                      {srv.duration && <span className="text-xs font-semibold text-indigo-600">({srv.duration})</span>}
                    </div>
                    {srv.description && <p className="text-xs text-slate-600">{srv.description}</p>}
                    {Array.isArray(srv.topics) && srv.topics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {srv.topics.map((tp, ti) => (
                          <span key={ti} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-medium text-slate-700">
                            {tp}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const arr = [...(deptDetail.services || [])];
                      arr.splice(idx, 1);
                      setDeptDetail({ ...deptDetail, services: arr });
                    }}
                    className="text-red-500 hover:text-red-700 p-1 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">Add New Program / Service</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Program / Service Title *"
                  value={newService.title}
                  onChange={(e) => setNewService({ ...newService, title: e.target.value })}
                  className="input-field text-xs"
                />
                <input
                  type="text"
                  placeholder="Duration (e.g. 6 Months)"
                  value={newService.duration}
                  onChange={(e) => setNewService({ ...newService, duration: e.target.value })}
                  className="input-field text-xs"
                />
              </div>
              <textarea
                rows="2"
                placeholder="Short description..."
                value={newService.description}
                onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                className="input-field text-xs"
              />
              <input
                type="text"
                placeholder="Topics (comma-separated, e.g. Tally Prime, GST Filing, Balance Sheet)"
                value={newService.topicsText}
                onChange={(e) => setNewService({ ...newService, topicsText: e.target.value })}
                className="input-field text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newService.title.trim()) return;
                  const topics = newService.topicsText
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  setDeptDetail({
                    ...deptDetail,
                    services: [
                      ...(deptDetail.services || []),
                      {
                        title: newService.title.trim(),
                        duration: newService.duration.trim(),
                        description: newService.description.trim(),
                        topics,
                      },
                    ],
                  });
                  setNewService({ title: '', duration: '', description: '', topicsText: '' });
                }}
                className="btn-primary text-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Program
              </button>
            </div>
          </div>
        )}

        {/* Tab 5: Notices & Gallery */}
        {activeTab === 'notices' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Department Notices & Circulars</h3>
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {(deptDetail.notices || []).map((n, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{n.title}</p>
                      {n.description && <p className="text-xs text-slate-600 mt-0.5">{n.description}</p>}
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                        <span>{n.category || 'General'}</span>
                        {n.pdfUrl && <span className="text-indigo-600 font-semibold flex items-center gap-1"><FileText className="w-3 h-3" /> PDF</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const arr = [...(deptDetail.notices || [])];
                        arr.splice(idx, 1);
                        setDeptDetail({ ...deptDetail, notices: arr });
                      }}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2.5">
                <input
                  type="text"
                  placeholder="Notice Title *"
                  value={newNotice.title}
                  onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
                  className="input-field text-xs"
                />
                <textarea
                  rows="2"
                  placeholder="Notice details..."
                  value={newNotice.description}
                  onChange={(e) => setNewNotice({ ...newNotice, description: e.target.value })}
                  className="input-field text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Category (e.g. Exam, Batch)"
                    value={newNotice.category}
                    onChange={(e) => setNewNotice({ ...newNotice, category: e.target.value })}
                    className="input-field text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Badge (e.g. New)"
                    value={newNotice.badge}
                    onChange={(e) => setNewNotice({ ...newNotice, badge: e.target.value })}
                    className="input-field text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="PDF URL (Optional)"
                    value={newNotice.pdfUrl}
                    onChange={(e) => setNewNotice({ ...newNotice, pdfUrl: e.target.value })}
                    className="input-field text-xs flex-1"
                  />
                  <label className="btn-secondary text-xs px-3 flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" /> PDF
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => handlePdfUpload(e.target.files[0], (url) => setNewNotice({ ...newNotice, pdfUrl: url }))}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newNotice.title.trim()) return;
                    setDeptDetail({
                      ...deptDetail,
                      notices: [{ ...newNotice, date: new Date().toISOString() }, ...(deptDetail.notices || [])],
                    });
                    setNewNotice({ title: '', description: '', category: 'General', badge: 'New', pdfUrl: '' });
                  }}
                  className="btn-primary text-xs w-full flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Notice
                </button>
              </div>
            </div>

            <div className="card space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Department Gallery Photos</h3>
              <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto">
                {(deptDetail.gallery || []).map((g, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                    <img src={g.url.startsWith('/uploads/') ? `/api${g.url}` : g.url} alt={g.caption} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        const arr = [...(deptDetail.gallery || [])];
                        arr.splice(idx, 1);
                        setDeptDetail({ ...deptDetail, gallery: arr });
                      }}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600 text-white shadow-md hover:bg-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {g.caption && (
                      <div className="absolute inset-x-0 bottom-0 bg-black/65 px-2 py-1 text-[11px] text-white truncate">
                        {g.caption}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Photo URL *"
                    value={newPhoto.url}
                    onChange={(e) => setNewPhoto({ ...newPhoto, url: e.target.value })}
                    className="input-field text-xs flex-1"
                  />
                  <label className="btn-secondary text-xs px-3 flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files[0], (url) => setNewPhoto({ ...newPhoto, url }))}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="Caption (Optional)"
                  value={newPhoto.caption}
                  onChange={(e) => setNewPhoto({ ...newPhoto, caption: e.target.value })}
                  className="input-field text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newPhoto.url.trim()) return;
                    setDeptDetail({
                      ...deptDetail,
                      gallery: [...(deptDetail.gallery || []), { ...newPhoto }],
                    });
                    setNewPhoto({ url: '', caption: '' });
                  }}
                  className="btn-primary text-xs w-full flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Photo
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 6: Contact & Coordinator */}
        {activeTab === 'contact' && (
          <div className="card space-y-4 max-w-2xl">
            <h3 className="font-bold text-slate-900 text-base">Department Coordinator & Contact Info</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Coordinator / Head Name</label>
                <input
                  type="text"
                  value={contact.headName || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, contact: { ...contact, headName: e.target.value } })}
                  placeholder="e.g. Rajesh Verma"
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Role / Designation</label>
                <input
                  type="text"
                  value={contact.headRole || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, contact: { ...contact, headRole: e.target.value } })}
                  placeholder="e.g. Head of Department"
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Department Phone</label>
                <input
                  type="text"
                  value={contact.phone || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, contact: { ...contact, phone: e.target.value } })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Department Email</label>
                <input
                  type="email"
                  value={contact.email || ''}
                  onChange={(e) => setDeptDetail({ ...deptDetail, contact: { ...contact, email: e.target.value } })}
                  className="input-field text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit Address / Campus</label>
              <input
                type="text"
                value={contact.address || ''}
                onChange={(e) => setDeptDetail({ ...deptDetail, contact: { ...contact, address: e.target.value } })}
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Office Hours</label>
              <input
                type="text"
                value={contact.officeHours || ''}
                onChange={(e) => setDeptDetail({ ...deptDetail, contact: { ...contact, officeHours: e.target.value } })}
                className="input-field text-sm"
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Organization Units & Departments</h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-0.5">
            Manage unit-wise department homepages linked directly below the Hero section stat cards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" rel="noreferrer" className="btn-secondary text-xs sm:text-sm flex items-center gap-1.5">
            <ExternalLink className="w-4 h-4" /> View Hero Buttons
          </a>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="btn-primary text-xs sm:text-sm flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl"
          >
            <Plus className="w-4 h-4" /> Add New Unit
          </button>
        </div>
      </div>

      <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-indigo-900">
        <div>
          <strong>Hero Section Unit Limit:</strong> Default me Hero section ke stat cards ke niche sirf <strong>4</strong> active units dikhte hain. Aap yaha <strong>+ Add New Unit</strong> se aur bhi units add kar sakte hain aur <Link to="/admin/homepage?section=hero" className="underline font-bold">Hero &amp; CTA Editor</Link> me max limit (4+) adjust kar sakte hain.
        </div>
        <span className="px-3 py-1 rounded-full bg-white border border-indigo-200 font-bold text-indigo-700 shrink-0 w-fit">
          {departments.filter(d => d.isActive !== false && d.showInHero !== false).length} Hero-Enabled / {departments.length} Total
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {departments.map((dept) => {
            const Icon = iconLookup[dept.icon] || Building2;
            const color = dept.themeColor || '#2563eb';
            return (
              <div
                key={dept._id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
                  <div className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                          style={{ backgroundColor: color }}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-base leading-snug">{dept.name}</h3>
                          <p className="text-xs text-slate-500">
                            Button: <strong>{dept.shortLabel || dept.name}</strong> • Order #{dept.order ?? 0}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickToggle(dept, 'isActive')}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                          dept.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {dept.isActive ? 'Active' : 'Hidden'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-center">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <p className="text-base font-black text-slate-900">{dept.courseCount ?? 0}</p>
                        <p className="text-[11px] text-slate-500 font-semibold">Courses</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <p className="text-base font-black text-slate-900">{dept.partnerCount ?? 0}</p>
                        <p className="text-[11px] text-slate-500 font-semibold">Centers</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                      <code className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">/department/{dept.slug}</code>
                      <button
                        type="button"
                        onClick={() => handleQuickToggle(dept, 'showInHero')}
                        className={`inline-flex items-center gap-1 font-semibold ${
                          dept.showInHero !== false ? 'text-indigo-600' : 'text-slate-400'
                        }`}
                        title="Toggle visibility in Hero section"
                      >
                        {dept.showInHero !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        {dept.showInHero !== false ? 'In Hero' : 'Not in Hero'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openDepartmentManager(dept._id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Settings2 className="w-3.5 h-3.5" /> Manage Department
                  </button>
                  <a
                    href={`/department/${dept.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700"
                    title="Open Public Department Homepage"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDelete(dept)}
                    className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-red-50 text-red-600"
                    title="Delete Unit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create New Unit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">Create New Unit / Department</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Department Name *</label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCreateForm({
                      ...createForm,
                      name: val,
                      slug: makeSlug(val),
                      shortLabel: createForm.shortLabel || val,
                      centerTypeMatch: createForm.centerTypeMatch || val,
                    });
                  }}
                  placeholder="e.g. Placement & Corporate Cell"
                  className="input-field text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hero Button Label</label>
                  <input
                    type="text"
                    value={createForm.shortLabel}
                    onChange={(e) => setCreateForm({ ...createForm, shortLabel: e.target.value })}
                    placeholder="e.g. Placement Cell"
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={createForm.slug}
                    onChange={(e) => setCreateForm({ ...createForm, slug: makeSlug(e.target.value) })}
                    placeholder="placement-cell"
                    className="input-field text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Icon</label>
                  <select
                    value={createForm.icon}
                    onChange={(e) => setCreateForm({ ...createForm, icon: e.target.value })}
                    className="input-field text-sm"
                  >
                    {ICON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Accent Color</label>
                  <input
                    type="color"
                    value={createForm.themeColor}
                    onChange={(e) => setCreateForm({ ...createForm, themeColor: e.target.value })}
                    className="w-full h-10 rounded-lg border border-slate-200 cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Short Description</label>
                <textarea
                  rows="2"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  placeholder="Brief overview for the department homepage..."
                  className="input-field text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary text-xs px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-primary text-xs px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"
                >
                  {creating ? 'Creating...' : 'Create Unit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
