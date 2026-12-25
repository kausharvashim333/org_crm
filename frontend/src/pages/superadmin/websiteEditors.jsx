import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Save, Plus, Trash2, Globe, Upload, ArrowUp, ArrowDown, Edit, FileText, Star, Pencil, Bell, ArrowRight, Layers } from 'lucide-react';
import { uploadOrgImage, uploadOrgLogo, uploadOrgFavicon, uploadOrgPdf, getAdminDepartments, createAdminDepartment } from '../../api';
import { useToast } from '../../context/ToastContext';
import { refreshOrgSettings } from '../../hooks/useOrgSettings';

function Field({ label, children }) {
  return <div><label className="block text-sm font-medium mb-1">{label}</label>{children}</div>;
}

export function HeroEditor({ homepage, onSave, onGoToNotices }) {
  const [data, setData] = useState(() => {
    const hero = homepage.hero || {};
    const existingPoints = hero.points || [];
    const points = [...existingPoints];
    while (points.length < 4) {
      points.push('');
    }
    return { 
      ...hero, 
      sliderImages: hero.sliderImages || [],
      points: points.slice(0, 4),
      trendingCourses: (hero.trendingCourses && hero.trendingCourses.length > 0)
        ? hero.trendingCourses
        : ['ADCA Pro', 'Tally Prime GST', 'Full Stack Web Dev', 'Python AI', 'Financial Accounting'],
      showTrendingCourses: hero.showTrendingCourses !== false,
      showNoticeBoard: hero.showNoticeBoard !== false,
      noticeBoardTitle: hero.noticeBoardTitle !== undefined ? hero.noticeBoardTitle : 'Live notifications & circulars',
      noticeBoardBadge: hero.noticeBoardBadge !== undefined ? hero.noticeBoardBadge : 'Live Updates',
      showDepartmentUnits: hero.showDepartmentUnits !== false,
      departmentUnitsTitle: hero.departmentUnitsTitle !== undefined ? hero.departmentUnitsTitle : 'Explore Units & Departments',
      departmentUnitsLimit: typeof hero.departmentUnitsLimit === 'number' ? hero.departmentUnitsLimit : 4,
    };
  });
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [heroUnitsList, setHeroUnitsList] = useState([]);
  const [showQuickAddUnit, setShowQuickAddUnit] = useState(false);
  const [quickUnitForm, setQuickUnitForm] = useState({ name: '', shortLabel: '', themeColor: '#2563eb' });
  const [addingUnit, setAddingUnit] = useState(false);
  const { showSuccess, showError } = useToast();

  const loadUnits = () => {
    getAdminDepartments()
      .then((res) => setHeroUnitsList(res.data?.departments || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadUnits();
  }, []);

  const handleQuickAddUnit = async (e) => {
    e.preventDefault();
    if (!quickUnitForm.name.trim()) return;
    setAddingUnit(true);
    try {
      await createAdminDepartment({
        name: quickUnitForm.name.trim(),
        shortLabel: quickUnitForm.shortLabel.trim() || quickUnitForm.name.trim(),
        themeColor: quickUnitForm.themeColor || '#2563eb',
        showInHero: true,
      });
      showSuccess('New unit added! Manage full details in Units & Departments.');
      setQuickUnitForm({ name: '', shortLabel: '', themeColor: '#2563eb' });
      setShowQuickAddUnit(false);
      loadUnits();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to add unit');
    } finally {
      setAddingUnit(false);
    }
  };

  const handleAddImage = () => {
    if (!newImageUrl.trim()) return;
    const arr = [...(data.sliderImages || [])];
    arr.push(newImageUrl.trim());
    setData({ ...data, sliderImages: arr });
    setNewImageUrl('');
  };

  const handleRemoveImage = (index) => {
    const arr = [...(data.sliderImages || [])];
    arr.splice(index, 1);
    setData({ ...data, sliderImages: arr });
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploading(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      const arr = [...(data.sliderImages || [])];
      arr.push(res.data.imageUrl);
      setData({ ...data, sliderImages: arr });
      showSuccess('Image uploaded and added to slider');
    } catch (error) {
      showError(getUploadErrorMessage(error));
    }
    setUploading(false);
    e.target.value = '';
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold text-lg">Hero Banner & Background Carousel</h3>
      
      <div className="border border-slate-200 p-4 rounded-xl space-y-4 bg-slate-50/50">
        <h4 className="font-semibold text-sm text-slate-700">Background Image Slider</h4>
        <p className="text-xs text-slate-500">
          Upload local files or paste image URLs. If configured, the background will automatically transition between these images.
          <br />
          <span className="text-indigo-600 font-semibold mt-1 inline-block">Recommended resolution: 1920x1080 pixels (16:9 aspect ratio, max 2MB) for best visual quality.</span>
        </p>
        
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-white/80 p-2.5 rounded-lg border border-slate-200 shadow-sm cursor-pointer w-fit">
          <input
            type="checkbox"
            checked={data.showCarousel !== false}
            onChange={(e) => setData({ ...data, showCarousel: e.target.checked })}
          />
          Show Background Slideshow (Carousel)
        </label>

        <div className="space-y-2 max-h-60 overflow-y-auto">
          {data.showCarousel === false ? (
            <p className="text-xs text-amber-600 font-semibold italic bg-amber-50 border border-amber-200 p-2 rounded-lg">Slideshow is currently disabled. Check the box above to enable it.</p>
          ) : (data.sliderImages || []).length === 0 ? (
            <p className="text-xs text-slate-400 italic">No slider images added yet. System will fall back to single Banner Image or Theme Gradient.</p>
          ) : (
            (data.sliderImages || []).map((url, i) => (
              <div key={i} className="flex items-center gap-2 bg-white p-2.5 rounded-lg border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-400 px-1.5">{i + 1}</span>
                {url && <img src={url} alt={`slider ${i + 1}`} className="w-10 h-10 rounded object-cover border border-slate-200 shrink-0" onError={(e) => { e.target.style.display = 'none'; }} />}
                <input
                  type="text"
                  value={url}
                  onChange={(e) => {
                    const arr = [...(data.sliderImages || [])];
                    arr[i] = e.target.value;
                    setData({ ...data, sliderImages: arr });
                  }}
                  className="input-field py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(i)}
                  className="text-red-655 hover:text-red-800 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <div className="flex-1 w-full">
            <input
              type="text"
              placeholder="Or paste Banner Image URL here..."
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              className="input-field text-xs"
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleAddImage}
              className="btn-primary text-xs flex items-center gap-1.5 px-4 h-9 whitespace-nowrap bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> Add URL
            </button>
            <label className="btn-secondary text-xs flex items-center gap-1.5 px-4 h-9 cursor-pointer whitespace-nowrap justify-center flex-1 sm:flex-initial bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload File'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadImage}
                disabled={uploading}
              />
            </label>
          </div>
        </div>
      </div>

      <Field label="Single Banner Image URL (Fallback)"><input type="text" value={data.bannerImage || ''} onChange={(e) => setData({ ...data, bannerImage: e.target.value })} className="input-field" placeholder="Used if background image slider is empty" /></Field>
      <Field label="Heading"><input type="text" value={data.heading || ''} onChange={(e) => setData({ ...data, heading: e.target.value })} className="input-field" /></Field>
      <Field label="Heading Text Color"><div className="flex items-center gap-2"><input type="color" value={data.headingColor || '#0f172a'} onChange={(e) => setData({ ...data, headingColor: e.target.value })} className="w-12 h-10 rounded border border-slate-200 cursor-pointer" /><input type="text" value={data.headingColor || '#0f172a'} onChange={(e) => setData({ ...data, headingColor: e.target.value })} className="input-field flex-1" /></div></Field>
      <Field label="Heading Font Size (px)"><input type="number" min="20" max="80" value={data.headingFontSize === '' ? '' : (typeof data.headingFontSize === 'number' ? data.headingFontSize : 48)} onChange={(e) => { const v = e.target.value; setData({ ...data, headingFontSize: v === '' ? '' : (parseInt(v) || 48) }); }} className="input-field" /></Field>
      <Field label="Heading Line Spacing"><select value={data.headingLineHeight || '1.65'} onChange={(e) => setData({ ...data, headingLineHeight: parseFloat(e.target.value) })} className="input-field"><option value="1.1">Tight (1.1)</option><option value="1.3">Snug (1.3)</option><option value="1.5">Normal (1.5)</option><option value="1.65">Relaxed (1.65)</option><option value="1.8">Loose (1.8)</option><option value="2.0">Extra Loose (2.0)</option></select></Field>
      <Field label="Subheading"><input type="text" value={data.subheading || ''} onChange={(e) => setData({ ...data, subheading: e.target.value })} className="input-field" /></Field>
      <Field label="Subheading Font Size (px)"><input type="number" min="10" max="30" value={data.subheadingFontSize === '' ? '' : (typeof data.subheadingFontSize === 'number' ? data.subheadingFontSize : 14)} onChange={(e) => { const v = e.target.value; setData({ ...data, subheadingFontSize: v === '' ? '' : (parseInt(v) || 14) }); }} className="input-field" /></Field>
      <Field label="Description"><input type="text" value={data.description || ''} onChange={(e) => setData({ ...data, description: e.target.value })} className="input-field" /></Field>
      <Field label="Description Font Size (px)"><input type="number" min="10" max="30" value={data.descriptionFontSize === '' ? '' : (typeof data.descriptionFontSize === 'number' ? data.descriptionFontSize : 16)} onChange={(e) => { const v = e.target.value; setData({ ...data, descriptionFontSize: v === '' ? '' : (parseInt(v) || 16) }); }} className="input-field" /></Field>

      <div className="border border-slate-200 p-4 rounded-xl space-y-4 bg-slate-50/50">
        <h4 className="font-semibold text-sm text-slate-700">Hero Section Bullet Points (Exactly 4)</h4>
        <p className="text-xs text-slate-500">
          Define the 4 key benefits/features that will show side-by-side in the hero fold. If left blank, the system will dynamically parse them from the description.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((idx) => (
            <Field key={idx} label={`Bullet Point ${idx + 1}`}>
              <input
                type="text"
                value={data.points?.[idx] || ''}
                onChange={(e) => {
                  const arr = [...(data.points || ['', '', '', ''])];
                  arr[idx] = e.target.value;
                  setData({ ...data, points: arr });
                }}
                className="input-field"
                placeholder={`e.g. Bullet point number ${idx + 1}`}
              />
            </Field>
          ))}
        </div>
      </div>

      {/* Trending Courses Section */}
      <div className="border border-slate-200 p-4 rounded-xl space-y-4 bg-slate-50/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-semibold text-sm text-slate-700">Trending Courses (Hero Marquee Chips)</h4>
            <p className="text-xs text-slate-500">
              Customize the animated trending course chips shown directly below the hero description.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs w-fit">
            <input
              type="checkbox"
              checked={data.showTrendingCourses !== false}
              onChange={(e) => setData({ ...data, showTrendingCourses: e.target.checked })}
            />
            Show Trending Chips
          </label>
        </div>

        <Field label="Trending Courses (Comma-separated list)">
          <input
            type="text"
            value={data._trendingRaw !== undefined ? data._trendingRaw : (Array.isArray(data.trendingCourses) ? data.trendingCourses.join(', ') : '')}
            onChange={(e) => {
              const str = e.target.value;
              const list = str.split(',').map(s => s.trim()).filter(Boolean);
              setData({ ...data, trendingCourses: list, _trendingRaw: str });
            }}
            className="input-field text-sm font-medium"
            placeholder="e.g. ADCA Pro, Tally Prime GST, Full Stack Web Dev, Python AI, Graphic Design"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Separate course names with commas (,). Clicking any chip on the homepage searches for that course automatically.
          </p>
        </Field>

        {Array.isArray(data.trendingCourses) && data.trendingCourses.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="text-xs text-slate-400 font-semibold self-center mr-1">Preview:</span>
            {data.trendingCourses.map((c, i) => (
              <span key={i} className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs">
                {c}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Hero Notice Board (Live Notifications & Circulars) */}
      <div className="border border-indigo-100 bg-indigo-50/40 p-4 rounded-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-600 text-white"><Bell className="w-4 h-4" /></span>
              <h4 className="font-bold text-sm text-slate-800">Hero Section Notice Board (Live Circulars & Updates)</h4>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Configure the live notices & circulars card displayed on the right side of the homepage Hero section.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs w-fit shrink-0">
            <input
              type="checkbox"
              checked={data.showNoticeBoard !== false}
              onChange={(e) => setData({ ...data, showNoticeBoard: e.target.checked })}
            />
            Show Notice Board in Hero
          </label>
        </div>

        {data.showNoticeBoard !== false && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Field label="Notice Board Card Title">
              <input
                type="text"
                value={data.noticeBoardTitle !== undefined ? data.noticeBoardTitle : 'Live notifications & circulars'}
                onChange={(e) => setData({ ...data, noticeBoardTitle: e.target.value })}
                className="input-field text-xs font-medium"
                placeholder="e.g. Live notifications & circulars"
              />
            </Field>
            <Field label="Live Badge Text">
              <input
                type="text"
                value={data.noticeBoardBadge !== undefined ? data.noticeBoardBadge : 'Live Updates'}
                onChange={(e) => setData({ ...data, noticeBoardBadge: e.target.value })}
                className="input-field text-xs font-medium"
                placeholder="e.g. Live Updates"
              />
            </Field>
          </div>
        )}

        <div className="bg-white p-3.5 rounded-xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800">Active Hero Notices:</span>
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">
                {(homepage.notices?.items || []).length} notices
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {(homepage.notices?.items || []).length > 0
                ? `Latest: "${(homepage.notices?.items || [])[0]?.title}"`
                : 'No notices added yet. Click the button to add or edit notices.'}
            </p>
          </div>
          {onGoToNotices && (
            <button
              type="button"
              onClick={onGoToNotices}
              className="btn-primary text-xs flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg whitespace-nowrap shadow-xs"
            >
              <Bell className="w-3.5 h-3.5" /> Manage Notices & Circulars <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Hero Unit / Department Quick Buttons Config */}
      <div className="border border-blue-100 bg-blue-50/40 p-4 rounded-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-sm text-slate-800">Hero Unit / Department Buttons (Below Stat Cards)</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Display quick unit-wise buttons below the hero stat cards linking to each department homepage.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs w-fit shrink-0">
            <input
              type="checkbox"
              checked={data.showDepartmentUnits !== false}
              onChange={(e) => setData({ ...data, showDepartmentUnits: e.target.checked })}
            />
            Show Unit Buttons
          </label>
        </div>
        {data.showDepartmentUnits !== false && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <Field label="Unit Buttons Section Heading">
                  <input
                    type="text"
                    value={data.departmentUnitsTitle !== undefined ? data.departmentUnitsTitle : 'Explore Units & Departments'}
                    onChange={(e) => setData({ ...data, departmentUnitsTitle: e.target.value })}
                    className="input-field text-xs font-medium bg-white"
                    placeholder="e.g. Explore Units & Departments"
                  />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Hero Units Limit (Default: 4)">
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={data.departmentUnitsLimit === '' ? '' : (typeof data.departmentUnitsLimit === 'number' ? data.departmentUnitsLimit : 4)}
                    onChange={(e) => {
                      const v = e.target.value;
                      setData({ ...data, departmentUnitsLimit: v === '' ? '' : Math.max(1, Math.min(12, parseInt(v, 10) || 4)) });
                    }}
                    className="input-field text-xs font-bold bg-white"
                  />
                </Field>
              </div>
              <div className="sm:col-span-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuickAddUnit(!showQuickAddUnit)}
                  className="flex-1 btn-primary text-xs flex items-center justify-center gap-1 px-3 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg whitespace-nowrap font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Unit
                </button>
                <Link
                  to="/admin/departments"
                  className="btn-secondary text-xs flex items-center justify-center gap-1 px-3 py-2.5 bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 rounded-lg whitespace-nowrap font-semibold"
                  title="Full Department Manager"
                >
                  <Layers className="w-3.5 h-3.5" /> Manage
                </Link>
              </div>
            </div>

            {showQuickAddUnit && (
              <form onSubmit={handleQuickAddUnit} className="bg-white p-3 rounded-xl border border-blue-200 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end shadow-2xs">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Unit / Department Name *</label>
                  <input
                    type="text"
                    required
                    value={quickUnitForm.name}
                    onChange={(e) => setQuickUnitForm({ ...quickUnitForm, name: e.target.value })}
                    placeholder="e.g. Digital Marketing Wing"
                    className="input-field text-xs"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Button Label (Optional)</label>
                  <input
                    type="text"
                    value={quickUnitForm.shortLabel}
                    onChange={(e) => setQuickUnitForm({ ...quickUnitForm, shortLabel: e.target.value })}
                    placeholder="Short button text"
                    className="input-field text-xs"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Color</label>
                  <input
                    type="color"
                    value={quickUnitForm.themeColor}
                    onChange={(e) => setQuickUnitForm({ ...quickUnitForm, themeColor: e.target.value })}
                    className="w-full h-9 rounded border border-slate-200 cursor-pointer"
                  />
                </div>
                <div className="sm:col-span-2 flex gap-1">
                  <button
                    type="submit"
                    disabled={addingUnit}
                    className="flex-1 btn-primary text-xs py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold"
                  >
                    {addingUnit ? '...' : 'Create'}
                  </button>
                </div>
              </form>
            )}

            {heroUnitsList.length > 0 && (
              <div className="bg-white/90 p-3 rounded-xl border border-blue-100 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                  <span>
                    Active Hero Units ({Math.min(heroUnitsList.filter(u => u.isActive !== false && u.showInHero !== false).length, typeof data.departmentUnitsLimit === 'number' ? data.departmentUnitsLimit : 4)} shown of {heroUnitsList.length} total units)
                  </span>
                  <Link to="/admin/departments" className="text-blue-600 hover:underline font-bold inline-flex items-center gap-1">
                    Open Department Manager <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {heroUnitsList.map((u, idx) => {
                    const limit = typeof data.departmentUnitsLimit === 'number' ? data.departmentUnitsLimit : 4;
                    const activeHeroUnits = heroUnitsList.filter(x => x.isActive !== false && x.showInHero !== false);
                    const isShownInHero = u.isActive !== false && u.showInHero !== false && activeHeroUnits.findIndex(x => x._id === u._id) < limit;
                    return (
                      <span
                        key={u._id || idx}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          isShownInHero
                            ? 'bg-blue-50 border-blue-200 text-blue-800'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: u.themeColor || '#2563eb' }} />
                        {u.shortLabel || u.name}
                        {!isShownInHero && <span className="text-[9px] uppercase">(Hidden/Over limit)</span>}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <button onClick={() => {
        const { _trendingRaw, ...cleanData } = data;
        onSave({
          ...cleanData,
          headingFontSize: typeof cleanData.headingFontSize === 'number' ? cleanData.headingFontSize : 48,
          subheadingFontSize: typeof cleanData.subheadingFontSize === 'number' ? cleanData.subheadingFontSize : 14,
          descriptionFontSize: typeof cleanData.descriptionFontSize === 'number' ? cleanData.descriptionFontSize : 16,
          departmentUnitsLimit: typeof cleanData.departmentUnitsLimit === 'number' ? cleanData.departmentUnitsLimit : 4,
        });
      }} className="btn-primary flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2"><Save className="w-4 h-4" /> Save</button>
    </div>
  );
}

export function AboutEditor({ homepage, onSave, onAddFeature, onDeleteFeature, onUpdateFeature }) {
  const [data, setData] = useState(homepage.about || { features: [] });
  const [newFeature, setNewFeature] = useState({ icon: 'book', title: '', description: '' });
  const [editingIdx, setEditingIdx] = useState(null);
  const [editFeature, setEditFeature] = useState({ icon: 'book', title: '', description: '' });

  const iconOptions = ['book', 'briefcase', 'users', 'award', 'monitor', 'building', 'wifi', 'target', 'heart'];

  const startEdit = (i, f) => {
    setEditingIdx(i);
    setEditFeature({ icon: f.icon || 'book', title: f.title || '', description: f.description || '' });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (onUpdateFeature) onUpdateFeature(editingIdx, editFeature);
    setEditingIdx(null);
    setEditFeature({ icon: 'book', title: '', description: '' });
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">About / Mission & Vision</h3>
      <Field label="Title"><input type="text" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} className="input-field" /></Field>
      <Field label="Description"><textarea rows="3" value={data.description || ''} onChange={(e) => setData({ ...data, description: e.target.value })} className="input-field" /></Field>
      <Field label="Mission"><textarea rows="2" value={data.mission || ''} onChange={(e) => setData({ ...data, mission: e.target.value })} className="input-field" /></Field>
      <Field label="Vision"><textarea rows="2" value={data.vision || ''} onChange={(e) => setData({ ...data, vision: e.target.value })} className="input-field" /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.show !== false} onChange={(e) => setData({ ...data, show: e.target.checked })} /> Show this section</label>

      <div className="border-t pt-4">
        <h4 className="font-medium text-sm mb-3">Why Choose Us Features</h4>
        <div className="space-y-2 mb-4">
          {(data.features || []).map((f, i) => (
            <div key={i} className="bg-gray-50 p-3 rounded-lg">
              {editingIdx === i ? (
                <form onSubmit={handleSaveEdit} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <select value={editFeature.icon} onChange={(e) => setEditFeature({ ...editFeature, icon: e.target.value })} className="input-field text-xs">
                    {iconOptions.map(ic => <option key={ic} value={ic}>{ic.charAt(0).toUpperCase() + ic.slice(1)}</option>)}
                  </select>
                  <input type="text" required placeholder="Title" value={editFeature.title} onChange={(e) => setEditFeature({ ...editFeature, title: e.target.value })} className="input-field text-xs" />
                  <input type="text" required placeholder="Description" value={editFeature.description} onChange={(e) => setEditFeature({ ...editFeature, description: e.target.value })} className="input-field text-xs" />
                  <div className="flex gap-1">
                    <button type="submit" className="btn-primary text-xs px-3 py-1.5 flex-1 flex items-center gap-1"><Save className="w-3 h-3" /> Save</button>
                    <button type="button" onClick={() => setEditingIdx(null)} className="btn-secondary text-xs px-3 py-1.5">Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 capitalize w-16">{f.icon}</span>
                    <div><p className="text-sm font-medium">{f.title}</p><p className="text-xs text-gray-500">{f.description}</p></div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => startEdit(i, f)} className="text-blue-600 hover:text-blue-800" title="Edit"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => onDeleteFeature(i)} className="text-red-600" title="Delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onAddFeature(newFeature); setNewFeature({ icon: 'book', title: '', description: '' }); }} className="grid grid-cols-3 gap-2">
          <select value={newFeature.icon} onChange={(e) => setNewFeature({ ...newFeature, icon: e.target.value })} className="input-field">
            {iconOptions.map(ic => <option key={ic} value={ic}>{ic.charAt(0).toUpperCase() + ic.slice(1)}</option>)}
          </select>
          <input type="text" required placeholder="Title" value={newFeature.title} onChange={(e) => setNewFeature({ ...newFeature, title: e.target.value })} className="input-field" />
          <input type="text" required placeholder="Description" value={newFeature.description} onChange={(e) => setNewFeature({ ...newFeature, description: e.target.value })} className="input-field" />
          <button type="submit" className="btn-primary col-span-3 flex items-center justify-center gap-2"><Plus className="w-4 h-4" /> Add Feature</button>
        </form>
      </div>
      <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save Section</button>
    </div>
  );
}

export function StatsEditor({ homepage, onSave, onAdd, onDelete }) {
  const [data, setData] = useState(homepage.stats || { items: [] });
  const [newStat, setNewStat] = useState({ label: '', value: '', icon: 'building' });
  const [editingIdx, setEditingIdx] = useState(null);
  const [editStat, setEditStat] = useState({ label: '', value: '', icon: 'building' });

  const iconOptions = ['building', 'users', 'book', 'briefcase', 'award', 'heart', 'target', 'trending', 'monitor', 'sparkles', 'zap', 'rocket', 'wallet', 'headphones'];

  const startEdit = (i) => {
    setEditingIdx(i);
    setEditStat({ ...data.items[i] });
  };

  const saveEdit = () => {
    const items = [...data.items];
    items[editingIdx] = editStat;
    setData({ ...data, items });
    setEditingIdx(null);
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">Stats / Impact Section</h3>
      <Field label="Section Title">
        <input type="text" placeholder="Our Impact in Numbers" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} className="input-field" />
      </Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.show !== false} onChange={(e) => setData({ ...data, show: e.target.checked })} /> Show this section</label>
      <div className="border-t pt-4">
        <h4 className="font-medium text-sm mb-3">Stat Items</h4>
        <div className="space-y-2 mb-4">
          {(data.items || []).map((s, i) => (
            <div key={i} className="bg-gray-50 p-3 rounded-lg border border-slate-200">
              {editingIdx === i ? (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input type="text" placeholder="Value" value={editStat.value} onChange={(e) => setEditStat({ ...editStat, value: e.target.value })} className="input-field text-xs" />
                  <input type="text" placeholder="Label" value={editStat.label} onChange={(e) => setEditStat({ ...editStat, label: e.target.value })} className="input-field text-xs" />
                  <select value={editStat.icon} onChange={(e) => setEditStat({ ...editStat, icon: e.target.value })} className="input-field text-xs">
                    {iconOptions.map(ic => <option key={ic} value={ic}>{ic.charAt(0).toUpperCase() + ic.slice(1)}</option>)}
                  </select>
                  <div className="flex gap-1">
                    <button type="button" onClick={saveEdit} className="btn-primary text-xs px-3 py-1.5 flex-1">Save</button>
                    <button type="button" onClick={() => setEditingIdx(null)} className="btn-secondary text-xs px-3 py-1.5">Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-600 capitalize bg-slate-200 px-2 py-0.5 rounded">{s.icon || 'building'}</span>
                    <div><p className="text-sm font-bold">{s.value}</p><p className="text-xs text-gray-500">{s.label}</p></div>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => startEdit(i)} className="text-indigo-600 p-1 hover:bg-indigo-50 rounded"><Pencil className="w-4 h-4" /></button>
                    <button type="button" onClick={() => onDelete(i)} className="text-red-600 p-1 hover:bg-rose-50 rounded"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onAdd(newStat); setNewStat({ label: '', value: '', icon: 'building' }); }} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input type="text" required placeholder="Value (e.g. 50+)" value={newStat.value} onChange={(e) => setNewStat({ ...newStat, value: e.target.value })} className="input-field text-xs" />
          <input type="text" required placeholder="Label (e.g. Centers)" value={newStat.label} onChange={(e) => setNewStat({ ...newStat, label: e.target.value })} className="input-field text-xs" />
          <select value={newStat.icon} onChange={(e) => setNewStat({ ...newStat, icon: e.target.value })} className="input-field text-xs">
            {iconOptions.map(ic => <option key={ic} value={ic}>{ic.charAt(0).toUpperCase() + ic.slice(1)}</option>)}
          </select>
          <button type="submit" className="btn-primary col-span-1 sm:col-span-3 flex items-center justify-center gap-2 text-sm"><Plus className="w-4 h-4" /> Add Stat</button>
        </form>
      </div>
      <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save Section</button>
    </div>
  );
}

export function VerticalsEditor({ homepage, onSave, onAdd, onDelete, onUpdate }) {
  const [data, setData] = useState(homepage.verticals || { items: [] });
  const [newItem, setNewItem] = useState({ icon: 'book', title: '', shortDesc: '', description: '', coursesCount: '', link: '' });
  const [editingIndex, setEditingIndex] = useState(null);
  const [editItem, setEditItem] = useState({ icon: 'book', title: '', shortDesc: '', description: '', coursesCount: '', link: '' });

  const startEdit = (i) => {
    const v = data.items[i];
    setEditItem({ icon: v.icon || 'book', title: v.title || '', shortDesc: v.shortDesc || '', description: v.description || '', coursesCount: v.coursesCount || '', link: v.link || '' });
    setEditingIndex(i);
  };

  const cancelEdit = () => { setEditingIndex(null); setEditItem({ icon: 'book', title: '', shortDesc: '', description: '', coursesCount: '', link: '' }); };

  const submitEdit = (e) => {
    e.preventDefault();
    onUpdate(editingIndex, editItem);
    cancelEdit();
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">Verticals / Fields</h3>
      <Field label="Section Title"><input type="text" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} className="input-field" /></Field>
      <Field label="Section Subtitle"><input type="text" value={data.subtitle || ''} onChange={(e) => setData({ ...data, subtitle: e.target.value })} className="input-field" /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.show !== false} onChange={(e) => setData({ ...data, show: e.target.checked })} /> Show this section</label>
      <div className="border-t pt-4">
        <h4 className="font-medium text-sm mb-3">Vertical Items</h4>
        <div className="space-y-2 mb-4">
          {(data.items || []).map((v, i) => (
            <div key={i} className="bg-gray-50 p-3 rounded-lg">
              {editingIndex === i ? (
                <form onSubmit={submitEdit} className="space-y-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-indigo-600">Editing: {v.title}</span>
                    <button type="button" onClick={cancelEdit} className="text-xs text-gray-500 hover:text-gray-700">Cancel</button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={editItem.icon} onChange={(e) => setEditItem({ ...editItem, icon: e.target.value })} className="input-field">
                      <option value="book">Book</option><option value="briefcase">Briefcase</option><option value="users">Users</option>
                      <option value="award">Award</option><option value="monitor">Monitor</option><option value="building">Building</option>
                      <option value="wifi">WiFi</option><option value="target">Target</option><option value="heart">Heart</option><option value="trending">Trending</option>
                    </select>
                    <input type="text" required placeholder="Title" value={editItem.title} onChange={(e) => setEditItem({ ...editItem, title: e.target.value })} className="input-field" />
                  </div>
                  <input type="text" placeholder="Short Description" value={editItem.shortDesc} onChange={(e) => setEditItem({ ...editItem, shortDesc: e.target.value })} className="input-field" />
                  <textarea rows="2" placeholder="Full Description" value={editItem.description} onChange={(e) => setEditItem({ ...editItem, description: e.target.value })} className="input-field" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" placeholder="Courses Count" value={editItem.coursesCount} onChange={(e) => setEditItem({ ...editItem, coursesCount: e.target.value })} className="input-field" />
                    <input type="text" placeholder="Link" value={editItem.link} onChange={(e) => setEditItem({ ...editItem, link: e.target.value })} className="input-field" />
                  </div>
                  <button type="submit" className="btn-primary flex items-center justify-center gap-2 w-full"><Save className="w-4 h-4" /> Save Changes</button>
                </form>
              ) : (
                <div className="flex items-center justify-between">
                  <div><p className="text-sm font-medium">{v.title}</p><p className="text-xs text-gray-500">{v.shortDesc} - {v.coursesCount}</p></div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => startEdit(i)} className="text-blue-600 hover:text-blue-800"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => onDelete(i)} className="text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onAdd(newItem); setNewItem({ icon: 'book', title: '', shortDesc: '', description: '', coursesCount: '', link: '' }); }} className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <select value={newItem.icon} onChange={(e) => setNewItem({ ...newItem, icon: e.target.value })} className="input-field">
              <option value="book">Book</option><option value="briefcase">Briefcase</option><option value="users">Users</option>
              <option value="award">Award</option><option value="monitor">Monitor</option><option value="building">Building</option>
              <option value="wifi">WiFi</option><option value="target">Target</option><option value="heart">Heart</option><option value="trending">Trending</option>
            </select>
            <input type="text" required placeholder="Title (e.g. Paramedical)" value={newItem.title} onChange={(e) => setNewItem({ ...newItem, title: e.target.value })} className="input-field" />
          </div>
          <input type="text" placeholder="Short Description" value={newItem.shortDesc} onChange={(e) => setNewItem({ ...newItem, shortDesc: e.target.value })} className="input-field" />
          <textarea rows="2" placeholder="Full Description" value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-2">
            <input type="text" placeholder="Courses Count (e.g. 15+ Courses)" value={newItem.coursesCount} onChange={(e) => setNewItem({ ...newItem, coursesCount: e.target.value })} className="input-field" />
            <input type="text" placeholder="Link (e.g. /#courses)" value={newItem.link} onChange={(e) => setNewItem({ ...newItem, link: e.target.value })} className="input-field" />
          </div>
          <button type="submit" className="btn-primary flex items-center justify-center gap-2 w-full"><Plus className="w-4 h-4" /> Add Vertical</button>
        </form>
      </div>
      <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save Section</button>
    </div>
  );
}

export function FranchiseEditor({ homepage, onSave }) {
  const [data, setData] = useState(homepage.franchise || { benefits: [], steps: [], plans: [] });
  const [editingPlanIndex, setEditingPlanIndex] = useState(null);
  const [planForm, setPlanForm] = useState({
    name: '',
    badge: '',
    tagline: '',
    fee: 15000,
    originalFee: 25000,
    royaltyPercentage: 'Zero Monthly Royalty',
    certificateShare: '₹150 / Certificate',
    featuresText: '',
    popular: false,
    color: 'indigo',
    buttonText: 'Apply for Plan',
    buttonLink: '/franchise/apply',
    isActive: true,
  });
  const [showPlanForm, setShowPlanForm] = useState(false);

  const updateBenefit = (i, key, val) => { const b = [...(data.benefits || [])]; b[i] = { ...b[i], [key]: val }; setData({ ...data, benefits: b }); };
  const addBenefit = () => setData({ ...data, benefits: [...(data.benefits || []), { icon: 'building', title: '', description: '' }] });
  const deleteBenefit = (i) => { const b = [...(data.benefits || [])]; b.splice(i, 1); setData({ ...data, benefits: b }); };

  const updateStep = (i, key, val) => { const s = [...(data.steps || [])]; s[i] = { ...s[i], [key]: val }; setData({ ...data, steps: s }); };
  const addStep = () => setData({ ...data, steps: [...(data.steps || []), { step: (data.steps || []).length + 1, title: '', description: '' }] });
  const deleteStep = (i) => { const s = [...(data.steps || [])]; s.splice(i, 1); setData({ ...data, steps: s }); };

  // Plan Management
  const startAddPlan = () => {
    setEditingPlanIndex(null);
    setPlanForm({
      name: '',
      badge: 'New Plan',
      tagline: '',
      fee: 20000,
      originalFee: 30000,
      royaltyPercentage: 'Zero Royalty',
      certificateShare: '₹150 / Certificate',
      featuresText: 'Authorization Certificate & Center ID\nComplete Course Curriculum & Syllabus\nAll-in-One CRM Management Software\nOnline Certificate Verification System\nMarketing & Promotional Support',
      popular: false,
      color: 'indigo',
      buttonText: 'Apply for Plan',
      buttonLink: '/franchise/apply',
      isActive: true,
    });
    setShowPlanForm(true);
  };

  const startEditPlan = (i, plan) => {
    setEditingPlanIndex(i);
    setPlanForm({
      name: plan.name || '',
      badge: plan.badge || '',
      tagline: plan.tagline || '',
      fee: plan.fee !== undefined ? plan.fee : 15000,
      originalFee: plan.originalFee !== undefined ? plan.originalFee : 25000,
      royaltyPercentage: plan.royaltyPercentage || 'Zero Royalty',
      certificateShare: plan.certificateShare || '₹150 / Certificate',
      featuresText: (plan.features || []).join('\n'),
      popular: !!plan.popular,
      color: plan.color || 'indigo',
      buttonText: plan.buttonText || 'Apply for Plan',
      buttonLink: plan.buttonLink || '/franchise/apply',
      isActive: plan.isActive !== false,
    });
    setShowPlanForm(true);
  };

  const handleSavePlan = (e) => {
    e.preventDefault();
    const features = planForm.featuresText
      .split('\n')
      .map(f => f.trim())
      .filter(f => f.length > 0);

    const newPlanObj = {
      name: planForm.name.trim(),
      badge: planForm.badge.trim(),
      tagline: planForm.tagline.trim(),
      fee: Number(planForm.fee) || 0,
      originalFee: Number(planForm.originalFee) || 0,
      royaltyPercentage: planForm.royaltyPercentage.trim(),
      certificateShare: planForm.certificateShare.trim(),
      features,
      popular: planForm.popular,
      color: planForm.color,
      buttonText: planForm.buttonText.trim() || 'Apply for Plan',
      buttonLink: planForm.buttonLink.trim() || '/franchise/apply',
      isActive: planForm.isActive,
    };

    const currentPlans = [...(data.plans || [])];
    if (editingPlanIndex !== null) {
      currentPlans[editingPlanIndex] = newPlanObj;
    } else {
      currentPlans.push(newPlanObj);
    }

    setData({ ...data, plans: currentPlans });
    setShowPlanForm(false);
  };

  const deletePlan = (i) => {
    const currentPlans = [...(data.plans || [])];
    currentPlans.splice(i, 1);
    setData({ ...data, plans: currentPlans });
  };

  const togglePlanActive = (i) => {
    const currentPlans = [...(data.plans || [])];
    currentPlans[i].isActive = !currentPlans[i].isActive;
    setData({ ...data, plans: currentPlans });
  };

  return (
    <div className="card space-y-6">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h3 className="font-bold text-lg text-slate-800">Institute Joining Page Configuration</h3>
          <p className="text-xs text-slate-500">Configure the free organization joining page, benefits and approval process</p>
        </div>
        <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-1.5 py-2 px-5 text-xs font-bold">
          <Save className="w-4 h-4" /> Save All Changes
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Section Header Title">
          <input type="text" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} className="input-field" />
        </Field>
        <Field label="Section Subtitle">
          <input type="text" value={data.subtitle || ''} onChange={(e) => setData({ ...data, subtitle: e.target.value })} className="input-field" />
        </Field>
      </div>

      <Field label="Introductory Description">
        <textarea rows="2" value={data.description || ''} onChange={(e) => setData({ ...data, description: e.target.value })} className="input-field" />
      </Field>

      <div className="flex items-center gap-4 text-sm font-semibold text-slate-700 bg-slate-50 p-3 rounded-xl border">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={data.show !== false} onChange={(e) => setData({ ...data, show: e.target.checked })} className="rounded text-indigo-600 w-4 h-4" />
          Show Franchise Section on Website
        </label>
      </div>

      {false && (
      <div className="border-t pt-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              Partnership & Franchise Plans ({(data.plans || []).length} Plans)
            </h4>
            <p className="text-xs text-slate-500">Add different franchise tiers (e.g. Silver, Gold, Platinum) with custom fees and features</p>
          </div>
          <button
            type="button"
            onClick={startAddPlan}
            className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" /> Add New Plan
          </button>
        </div>

        {/* Plan Form Modal / Card */}
        {showPlanForm && (
          <form onSubmit={handleSavePlan} className="bg-indigo-50/70 p-5 rounded-2xl border-2 border-indigo-200 space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-indigo-200 pb-2">
              <h5 className="font-black text-sm text-indigo-950">
                {editingPlanIndex !== null ? '✏️ Edit Partnership Plan' : '✨ Create New Partnership Plan'}
              </h5>
              <button
                type="button"
                onClick={() => setShowPlanForm(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                ✕ Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Plan Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gold - District Master Franchise"
                  value={planForm.name}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Badge Tag</label>
                <input
                  type="text"
                  placeholder="e.g. Most Popular / Starter"
                  value={planForm.badge}
                  onChange={(e) => setPlanForm({ ...planForm, badge: e.target.value })}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Color Theme</label>
                <select
                  value={planForm.color}
                  onChange={(e) => setPlanForm({ ...planForm, color: e.target.value })}
                  className="input-field text-sm font-bold"
                >
                  <option value="indigo">Indigo (Corporate Blue)</option>
                  <option value="blue">Sky Blue (Clean)</option>
                  <option value="emerald">Emerald (Green Growth)</option>
                  <option value="purple">Purple (Royal/Master)</option>
                  <option value="amber">Amber (Gold Edition)</option>
                  <option value="rose">Rose (Premium)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Short Tagline / Target Audience</label>
              <input
                type="text"
                placeholder="e.g. Ideal for single computer centers & rural institutions"
                value={planForm.tagline}
                onChange={(e) => setPlanForm({ ...planForm, tagline: e.target.value })}
                className="input-field text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-3 rounded-xl border border-indigo-100">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Offer Fee (₹) *</label>
                <input
                  type="number"
                  required
                  placeholder="15000"
                  value={planForm.fee}
                  onChange={(e) => setPlanForm({ ...planForm, fee: e.target.value })}
                  className="input-field text-sm font-black text-indigo-700"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Original / Strikethrough (₹)</label>
                <input
                  type="number"
                  placeholder="25000"
                  value={planForm.originalFee}
                  onChange={(e) => setPlanForm({ ...planForm, originalFee: e.target.value })}
                  className="input-field text-sm text-slate-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Royalty Terms</label>
                <input
                  type="text"
                  placeholder="e.g. Zero Royalty / 10%"
                  value={planForm.royaltyPercentage}
                  onChange={(e) => setPlanForm({ ...planForm, royaltyPercentage: e.target.value })}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Certificate Share</label>
                <input
                  type="text"
                  placeholder="e.g. ₹150 / Student"
                  value={planForm.certificateShare}
                  onChange={(e) => setPlanForm({ ...planForm, certificateShare: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Plan Features & Deliverables List (Enter one feature per line)
              </label>
              <textarea
                rows="4"
                placeholder="ISO Affiliation Certificate&#10;Complete Course Curriculum & Syllabus&#10;All-in-One CRM Software Access&#10;Online Certificate Verification&#10;Zero Monthly Royalty"
                value={planForm.featuresText}
                onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })}
                className="input-field font-mono text-xs leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">CTA Button Text</label>
                <input
                  type="text"
                  placeholder="e.g. Apply for this Plan / Get Started"
                  value={planForm.buttonText}
                  onChange={(e) => setPlanForm({ ...planForm, buttonText: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">CTA Button Link</label>
                <input
                  type="text"
                  placeholder="/franchise/apply"
                  value={planForm.buttonLink}
                  onChange={(e) => setPlanForm({ ...planForm, buttonLink: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-5 text-xs font-bold text-slate-800">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planForm.popular}
                    onChange={(e) => setPlanForm({ ...planForm, popular: e.target.checked })}
                    className="rounded text-indigo-600 w-4 h-4"
                  />
                  Mark as "Most Popular / Highlighted"
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planForm.isActive}
                    onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
                    className="rounded text-emerald-600 w-4 h-4"
                  />
                  Active (Visible on Website)
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPlanForm(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md"
                >
                  {editingPlanIndex !== null ? 'Update Plan' : 'Add Plan to List'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Plans Grid Preview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(data.plans || []).map((plan, i) => (
            <div
              key={i}
              className={`p-4 rounded-2xl border transition-all relative flex flex-col justify-between ${
                plan.popular ? 'border-indigo-400 bg-indigo-50/40 shadow-md ring-2 ring-indigo-200' : 'border-slate-200 bg-white shadow-xs'
              } ${!plan.isActive ? 'opacity-60 bg-slate-100' : ''}`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    plan.popular ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {plan.badge || `Plan #${i + 1}`}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePlanActive(i)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        plan.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {plan.isActive ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditPlan(i, plan)}
                      className="p-1 rounded-md text-indigo-600 hover:bg-indigo-100"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePlan(i)}
                      className="p-1 rounded-md text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h5 className="font-extrabold text-slate-900 text-sm mb-1">{plan.name}</h5>
                {plan.tagline && <p className="text-[11px] text-slate-500 mb-3">{plan.tagline}</p>}

                <div className="flex items-baseline gap-2 mb-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="text-xl font-black text-slate-900">₹{plan.fee?.toLocaleString('en-IN')}</span>
                  {plan.originalFee > plan.fee && (
                    <span className="text-xs text-slate-400 line-through">₹{plan.originalFee?.toLocaleString('en-IN')}</span>
                  )}
                </div>

                <div className="text-[11px] text-slate-600 space-y-1 mb-3">
                  <p><strong>Royalty:</strong> {plan.royaltyPercentage}</p>
                  <p><strong>Certificate Cost:</strong> {plan.certificateShare}</p>
                </div>

                <div className="space-y-1 border-t pt-2 text-[11px] text-slate-600">
                  {(plan.features || []).slice(0, 4).map((f, fi) => (
                    <p key={fi} className="flex items-center gap-1.5 truncate">
                      <span className="text-emerald-600 font-bold">✓</span> {f}
                    </p>
                  ))}
                  {(plan.features || []).length > 4 && (
                    <p className="text-[10px] text-indigo-600 font-bold">
                      +{plan.features.length - 4} more features
                    </p>
                  )}
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">Button:</span>
                  <span className="font-bold text-slate-700">{plan.buttonText || 'Apply for Plan'}</span>
                </div>
              </div>
            </div>
          ))}

          {(data.plans || []).length === 0 && (
            <div className="col-span-3 text-center p-8 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400">
              <p className="text-sm font-semibold">No partnership plans configured yet.</p>
              <button
                type="button"
                onClick={startAddPlan}
                className="mt-2 text-xs font-bold text-indigo-600 hover:underline"
              >
                + Click here to add your first plan
              </button>
            </div>
          )}
        </div>
      </div>
      )}

      {/* 2. PARTNER BENEFITS */}
      <div className="border-t pt-5">
        <h4 className="font-bold text-sm text-slate-900 mb-3">Partner Benefits</h4>
        <div className="space-y-2 mb-3">
          {(data.benefits || []).map((b, i) => (
            <div key={i} className="flex items-start gap-2 bg-gray-50 p-3 rounded-xl border border-slate-200">
              <select value={b.icon} onChange={(e) => updateBenefit(i, 'icon', e.target.value)} className="input-field w-32 text-xs">
                <option value="building">Building</option>
                <option value="book">Book</option>
                <option value="users">Users</option>
                <option value="monitor">Monitor</option>
                <option value="award">Award</option>
                <option value="target">Target</option>
                <option value="heart">Heart</option>
                <option value="trending">Trending</option>
                <option value="briefcase">Briefcase</option>
                <option value="sparkles">Sparkles</option>
                <option value="zap">Zap</option>
                <option value="rocket">Rocket</option>
                <option value="wallet">Wallet</option>
                <option value="headphones">Headphones</option>
              </select>
              <div className="flex-1 space-y-1">
                <input type="text" placeholder="Title" value={b.title} onChange={(e) => updateBenefit(i, 'title', e.target.value)} className="input-field text-xs font-bold" />
                <input type="text" placeholder="Description" value={b.description} onChange={(e) => updateBenefit(i, 'description', e.target.value)} className="input-field text-xs" />
              </div>
              <button type="button" onClick={() => deleteBenefit(i)} className="text-red-600 mt-1 p-1 hover:bg-rose-50 rounded"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addBenefit} className="btn-secondary text-xs font-bold flex items-center gap-1 mb-4">
          <Plus className="w-3.5 h-3.5" /> Add Benefit
        </button>
      </div>

      {/* 3. PARTNER PROCESS STEPS */}
      <div className="border-t pt-5">
        <h4 className="font-bold text-sm text-slate-900 mb-3">Partner Process Steps</h4>
        <div className="space-y-2 mb-3">
          {(data.steps || []).map((s, i) => (
            <div key={i} className="flex items-start gap-2 bg-gray-50 p-3 rounded-xl border border-slate-200">
              <input type="number" placeholder="#" value={s.step} onChange={(e) => updateStep(i, 'step', +e.target.value)} className="input-field w-16 text-xs text-center font-bold" />
              <div className="flex-1 space-y-1">
                <input type="text" placeholder="Step Title" value={s.title} onChange={(e) => updateStep(i, 'title', e.target.value)} className="input-field text-xs font-bold" />
                <input type="text" placeholder="Description" value={s.description} onChange={(e) => updateStep(i, 'description', e.target.value)} className="input-field text-xs" />
              </div>
              <button type="button" onClick={() => deleteStep(i)} className="text-red-600 mt-1 p-1 hover:bg-rose-50 rounded"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addStep} className="btn-secondary text-xs font-bold flex items-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Add Step
        </button>
      </div>

      <div className="border-t pt-4 flex justify-end">
        <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2 py-3 px-8 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 shadow-md">
          <Save className="w-4 h-4" /> Save Franchise Settings & Plans
        </button>
      </div>
    </div>
  );
}

export function CertificationsEditor({ homepage, onSave, onAdd, onDelete, onUpdate }) {
  const [data, setData] = useState(homepage.certifications || { items: [] });
  const [newItem, setNewItem] = useState({ name: '', logo: '', description: '' });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editItem, setEditItem] = useState({ name: '', logo: '', description: '' });
  const [uploadingEditLogo, setUploadingEditLogo] = useState(false);
  const { showSuccess, showError } = useToast();

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploadingLogo(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      setNewItem(prev => ({ ...prev, logo: res.data.imageUrl }));
      showSuccess('Certification logo uploaded');
    } catch (err) {
      showError(getUploadErrorMessage(err));
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleEditLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploadingEditLogo(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      setEditItem(prev => ({ ...prev, logo: res.data.imageUrl }));
      showSuccess('Logo uploaded');
    } catch (err) {
      showError(getUploadErrorMessage(err));
    } finally {
      setUploadingEditLogo(false);
      e.target.value = '';
    }
  };

  const startEdit = (index, item) => {
    setEditingIndex(index);
    setEditItem({ name: item.name || '', logo: item.logo || '', description: item.description || '' });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (onUpdate) onUpdate(editingIndex, editItem);
    setEditingIndex(null);
    setEditItem({ name: '', logo: '', description: '' });
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">Certifications & Affiliations</h3>
      <Field label="Title"><input type="text" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} className="input-field" /></Field>
      <Field label="Subtitle"><input type="text" value={data.subtitle || ''} onChange={(e) => setData({ ...data, subtitle: e.target.value })} className="input-field" /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.show !== false} onChange={(e) => setData({ ...data, show: e.target.checked })} /> Show this section</label>
      <div className="border-t pt-4">
        <div className="space-y-2 mb-4">
          {(data.items || []).map((c, i) => (
            <div key={i} className="bg-gray-50 p-3 rounded-lg">
              {editingIndex === i ? (
                <form onSubmit={handleSaveEdit} className="space-y-2">
                  <input type="text" required placeholder="Certification Name" value={editItem.name} onChange={(e) => setEditItem({ ...editItem, name: e.target.value })} className="input-field" />
                  <div className="flex gap-2 items-center">
                    <input type="text" placeholder="Logo URL (optional)" value={editItem.logo} onChange={(e) => setEditItem({ ...editItem, logo: e.target.value })} className="input-field flex-1" />
                    <label className="btn-secondary flex items-center gap-2 cursor-pointer whitespace-nowrap">
                      <Upload className="w-4 h-4" /> {uploadingEditLogo ? 'Uploading...' : 'Upload Logo'}
                      <input type="file" accept="image/*" className="hidden" onChange={handleEditLogoUpload} disabled={uploadingEditLogo} />
                    </label>
                  </div>
                  {editItem.logo && <img src={editItem.logo} alt="preview" className="w-12 h-12 rounded object-cover border" />}
                  <input type="text" placeholder="Description" value={editItem.description} onChange={(e) => setEditItem({ ...editItem, description: e.target.value })} className="input-field" />
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary flex items-center gap-2 text-xs"><Save className="w-4 h-4" /> Save Changes</button>
                    <button type="button" onClick={() => setEditingIndex(null)} className="btn-secondary text-xs">Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {c.logo && <img src={c.logo} alt={c.name} className="w-10 h-10 rounded object-cover border" />}
                    <div><p className="text-sm font-medium">{c.name}</p><p className="text-xs text-gray-500">{c.description}</p></div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => startEdit(i, c)} className="text-blue-600 hover:text-blue-800" title="Edit"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => onDelete(i)} className="text-red-600" title="Delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onAdd(newItem); setNewItem({ name: '', logo: '', description: '' }); }} className="space-y-2">
          <input type="text" required placeholder="Certification Name" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} className="input-field" />
          <div className="flex gap-2 items-center">
            <input type="text" placeholder="Logo URL (optional)" value={newItem.logo} onChange={(e) => setNewItem({ ...newItem, logo: e.target.value })} className="input-field flex-1" />
            <label className="btn-secondary flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <Upload className="w-4 h-4" /> {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={uploadingLogo} />
            </label>
          </div>
          {newItem.logo && <img src={newItem.logo} alt="preview" className="w-12 h-12 rounded object-cover border" />}
          <input type="text" placeholder="Description" value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} className="input-field" />
          <button type="submit" className="btn-primary flex items-center justify-center gap-2 w-full"><Plus className="w-4 h-4" /> Add Certification</button>
        </form>
      </div>
      <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save Section</button>
    </div>
  );
}

export function GalleryEditor({ homepage, onAdd, onDelete, onToggleFeatured }) {
  const [newPhoto, setNewPhoto] = useState({ url: '', caption: '' });
  const [uploading, setUploading] = useState(false);
  const { showSuccess, showError } = useToast();

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploading(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      onAdd({ url: res.data.imageUrl, caption: '' });
      showSuccess('Photo uploaded successfully');
    } catch (err) {
      showError(getUploadErrorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">Gallery</h3>
      <p className="text-xs text-slate-500">Click the star icon to feature a photo on the homepage slider. Featured photos will auto-slide on the homepage.</p>
      <div className="grid grid-cols-3 gap-3">
        {(homepage.gallery?.photos || []).map((p, i) => (
          <div key={i} className="relative group">
            <img src={p.url} alt={p.caption} className="w-full h-32 object-cover rounded-lg" onError={(e) => { if (!e.target.dataset.retried && p.url?.startsWith('/uploads/')) { e.target.dataset.retried = 'true'; e.target.src = `/api${p.url}`; } }} />
            <div className="absolute top-1 left-1 flex gap-1">
              <button
                onClick={() => onToggleFeatured(i)}
                className={`rounded-full p-1 transition-all ${p.featured ? 'bg-amber-500 text-white' : 'bg-white/80 text-slate-400 opacity-0 group-hover:opacity-100'}`}
                title={p.featured ? 'Featured on homepage' : 'Click to feature on homepage'}
              >
                <Star className="w-3 h-3" fill={p.featured ? 'currentColor' : 'none'} />
              </button>
            </div>
            <button onClick={() => onDelete(i)} className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-3 h-3" /></button>
            {p.caption && <p className="text-xs text-gray-500 mt-1 truncate">{p.caption}</p>}
            {p.featured && <span className="absolute bottom-1 left-1 text-[9px] font-bold bg-amber-500 text-white px-1.5 py-0.5 rounded">Featured</span>}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); onAdd(newPhoto); setNewPhoto({ url: '', caption: '' }); }} className="space-y-2">
        <div className="flex items-center gap-3">
          {newPhoto.url ? <img src={newPhoto.url} alt="preview" className="w-12 h-12 rounded object-cover border" onError={(e) => { e.target.style.display = 'none'; }} /> : null}
          <input type="text" required placeholder="Photo URL" value={newPhoto.url} onChange={(e) => setNewPhoto({ ...newPhoto, url: e.target.value })} className="input-field flex-1" />
        </div>
        <input type="text" placeholder="Caption" value={newPhoto.caption} onChange={(e) => setNewPhoto({ ...newPhoto, caption: e.target.value })} className="input-field" />
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex items-center justify-center gap-2 flex-1"><Plus className="w-4 h-4" /> Add Photo by URL</button>
          <label className="btn-secondary flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload File'}
            <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} disabled={uploading} />
          </label>
        </div>
      </form>
    </div>
  );
}

export function TestimonialsEditor({ homepage, onSave, onAdd, onDelete, onUpdate }) {
  const [newT, setNewT] = useState({ name: '', role: '', field: '', rating: 5, review: '' });
  const [editingIndex, setEditingIndex] = useState(null);
  const [editT, setEditT] = useState({ name: '', role: '', field: '', rating: 5, review: '' });

  const startEdit = (index, t) => {
    setEditingIndex(index);
    setEditT({ name: t.name || '', role: t.role || '', field: t.field || '', rating: t.rating || 5, review: t.review || '' });
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditT({ name: '', role: '', field: '', rating: 5, review: '' });
  };

  const saveEdit = (e) => {
    e.preventDefault();
    onUpdate(editingIndex, editT);
    cancelEdit();
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">Testimonials</h3>
      <Field label="Title"><input type="text" value={homepage.testimonials?.title || ''} onChange={(e) => onSave({ ...homepage.testimonials, title: e.target.value })} className="input-field" /></Field>
      <Field label="Subtitle"><input type="text" value={homepage.testimonials?.subtitle || ''} onChange={(e) => onSave({ ...homepage.testimonials, subtitle: e.target.value })} className="input-field" /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={homepage.testimonials?.show !== false} onChange={(e) => onSave({ ...homepage.testimonials, show: e.target.checked })} /> Show this section</label>

      {/* Existing testimonials list with edit/delete */}
      <div className="space-y-3">
        {(homepage.testimonials?.items || []).map((t, i) => (
          <div key={i} className="bg-gray-50 p-3 rounded-lg border border-slate-200">
            {editingIndex === i ? (
              <form onSubmit={saveEdit} className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" required placeholder="Name" value={editT.name} onChange={(e) => setEditT({ ...editT, name: e.target.value })} className="input-field" />
                  <input type="text" placeholder="Role / Designation" value={editT.role} onChange={(e) => setEditT({ ...editT, role: e.target.value })} className="input-field" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="Field (e.g. Computer Training)" value={editT.field} onChange={(e) => setEditT({ ...editT, field: e.target.value })} className="input-field" />
                  <select value={editT.rating} onChange={(e) => setEditT({ ...editT, rating: +e.target.value })} className="input-field"><option value={5}>★★★★★</option><option value={4}>★★★★</option><option value={3}>★★★</option><option value={2}>★★</option><option value={1}>★</option></select>
                </div>
                <textarea rows="2" required placeholder="Review" value={editT.review} onChange={(e) => setEditT({ ...editT, review: e.target.value })} className="input-field" />
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary flex items-center gap-1 text-sm px-3 py-1.5"><Save className="w-3.5 h-3.5" /> Save</button>
                  <button type="button" onClick={cancelEdit} className="btn-secondary text-sm px-3 py-1.5">Cancel</button>
                </div>
              </form>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <p className="text-sm font-medium">{t.name} - {t.role} {t.field ? `(${t.field})` : ''}</p>
                  <p className="text-xs text-amber-500">{'★'.repeat(t.rating)}</p>
                  <p className="text-xs text-gray-500 mt-1">{t.review}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => startEdit(i, t)} className="text-blue-600 hover:text-blue-800 p-1"><Edit className="w-4 h-4" /></button>
                  <button onClick={() => onDelete(i)} className="text-red-600 hover:text-red-800 p-1"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add new testimonial form */}
      <form onSubmit={(e) => { e.preventDefault(); onAdd(newT); setNewT({ name: '', role: '', field: '', rating: 5, review: '' }); }} className="space-y-2 border-t border-slate-200 pt-4">
        <h4 className="font-semibold text-sm text-slate-700">Add New Testimonial</h4>
        <div className="grid grid-cols-2 gap-2">
          <input type="text" required placeholder="Name" value={newT.name} onChange={(e) => setNewT({ ...newT, name: e.target.value })} className="input-field" />
          <input type="text" placeholder="Role / Designation" value={newT.role} onChange={(e) => setNewT({ ...newT, role: e.target.value })} className="input-field" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input type="text" placeholder="Field (e.g. Computer Training)" value={newT.field} onChange={(e) => setNewT({ ...newT, field: e.target.value })} className="input-field" />
          <select value={newT.rating} onChange={(e) => setNewT({ ...newT, rating: +e.target.value })} className="input-field"><option value={5}>★★★★★</option><option value={4}>★★★★</option><option value={3}>★★★</option><option value={2}>★★</option><option value={1}>★</option></select>
        </div>
        <textarea rows="2" required placeholder="Review" value={newT.review} onChange={(e) => setNewT({ ...newT, review: e.target.value })} className="input-field" />
        <button type="submit" className="btn-primary flex items-center justify-center gap-2"><Plus className="w-4 h-4" /> Add Testimonial</button>
      </form>
    </div>
  );
}

export function NoticesEditor({ homepage, onSave, onAdd, onDelete, onUpdate }) {
  const [data, setData] = useState(homepage.notices || { items: [] });
  const [newItem, setNewItem] = useState({ title: '', date: new Date().toISOString().split('T')[0], description: '', badge: 'New', category: 'General', pdfUrl: '' });
  const [editingIndex, setEditingIndex] = useState(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const { showSuccess, showError } = useToast();

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploadingPdf(true);
    const fd = new FormData();
    fd.append('pdf', file);
    try {
      const res = await uploadOrgPdf(fd);
      setNewItem(prev => ({ ...prev, pdfUrl: res.data.pdfUrl }));
      showSuccess('PDF uploaded successfully');
    } catch (error) {
      showError(getUploadErrorMessage(error));
    }
    setUploadingPdf(false);
    e.target.value = '';
  };

  const startEdit = (index, item) => {
    setEditingIndex(index);
    setNewItem({
      title: item.title || '',
      date: item.date ? new Date(item.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      description: item.description || '',
      badge: item.badge || 'New',
      category: item.category || 'General',
      pdfUrl: item.pdfUrl || ''
    });
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setNewItem({ title: '', date: new Date().toISOString().split('T')[0], description: '', badge: 'New', category: 'General', pdfUrl: '' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingIndex !== null) {
      onUpdate(editingIndex, { ...newItem, date: new Date(newItem.date) });
      setEditingIndex(null);
    } else {
      onAdd({ ...newItem, date: new Date(newItem.date) });
    }
    setNewItem({ title: '', date: new Date().toISOString().split('T')[0], description: '', badge: 'New', category: 'General', pdfUrl: '' });
  };

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-base sm:text-lg">Notices & Circulars (Hero & Public)</h3>
        <span className="text-xs bg-indigo-100 text-indigo-700 font-bold px-2.5 py-1 rounded-full">
          {(data.items || []).length} Total
        </span>
      </div>

      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-indigo-900">
        <Bell className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Website Hero Section & Public Board Display</p>
          <p className="text-indigo-700 mt-0.5">
            All notices listed here appear live in the <strong>Hero Section</strong> right-side card (Live notifications & circulars) as well as the main headquarters notice board (<strong>/notices</strong>).
          </p>
        </div>
      </div>

      <Field label="Section Title (For /notices Page)"><input type="text" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} className="input-field" /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.show !== false} onChange={(e) => setData({ ...data, show: e.target.checked })} /> Show standalone notices section on homepage</label>
      <div className="border-t pt-4">
        <div className="space-y-2 mb-4">
          {(data.items || []).map((n, i) => (
            <div key={i} className="flex items-start justify-between bg-gray-50 p-3 rounded-lg gap-2">
              <div className="flex-1 min-w-0">
                <span className="badge badge-info mr-2">{n.badge}</span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-gray-200 text-gray-700 mr-2">{n.category || 'General'}</span>
                {n.pdfUrl && (
                  <a 
                    href={n.pdfUrl} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="inline-flex items-center gap-0.5 text-xs text-indigo-600 hover:text-indigo-800 font-bold mr-2 bg-indigo-50 px-1.5 py-0.5 rounded"
                  >
                    <FileText className="w-3 h-3" /> PDF
                  </a>
                )}
                <p className="text-sm font-medium inline truncate">{n.title}</p>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{n.description}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button onClick={() => startEdit(i, n)} className="text-indigo-600 hover:text-indigo-850 p-1 rounded hover:bg-slate-100"><Edit className="w-4 h-4" /></button>
                <button onClick={() => onDelete(i)} className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-slate-100"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <input type="text" required placeholder="Notice Title" value={newItem.title} onChange={(e) => setNewItem({ ...newItem, title: e.target.value })} className="input-field" />
            <input type="date" value={newItem.date} onChange={(e) => setNewItem({ ...newItem, date: e.target.value })} className="input-field" />
            <div>
              <input 
                type="text" 
                placeholder="Category (e.g. General, Exams)" 
                list="notice-categories" 
                value={newItem.category} 
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })} 
                className="input-field" 
              />
              <datalist id="notice-categories">
                <option value="General" />
                <option value="Admissions" />
                <option value="Exams" />
                <option value="Events" />
                <option value="Results" />
                <option value="Holidays" />
              </datalist>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <Field label="PDF Attachment URL (Optional)">
              <input 
                type="text" 
                placeholder="Upload using button or paste URL..." 
                value={newItem.pdfUrl || ''} 
                onChange={(e) => setNewItem({ ...newItem, pdfUrl: e.target.value })} 
                className="input-field" 
              />
            </Field>
            <div className="pt-5">
              <label className="btn-secondary flex items-center justify-center gap-2 cursor-pointer h-10 w-full bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50">
                <FileText className="w-4 h-4" /> 
                {uploadingPdf ? 'Uploading PDF...' : newItem.pdfUrl ? 'Change PDF File' : 'Upload PDF File'}
                <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} disabled={uploadingPdf} />
              </label>
            </div>
          </div>

          <input type="text" placeholder="Badge (e.g. New, Urgent, Update)" value={newItem.badge} onChange={(e) => setNewItem({ ...newItem, badge: e.target.value })} className="input-field" />
          <textarea rows="2" required placeholder="Description" value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} className="input-field" />
          
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex items-center justify-center gap-2 flex-1">
              {editingIndex !== null ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingIndex !== null ? 'Update Notice' : 'Add Notice'}
            </button>
            {editingIndex !== null && (
              <button type="button" onClick={cancelEdit} className="btn-secondary px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
      <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save Section</button>
    </div>
  );
}

export function CtaEditor({ homepage, onSave }) {
  const [data, setData] = useState(homepage.cta || {});
  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">Call-to-Action Section</h3>
      <Field label="Title"><input type="text" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} className="input-field" /></Field>
      <Field label="Description"><textarea rows="2" value={data.description || ''} onChange={(e) => setData({ ...data, description: e.target.value })} className="input-field" /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.show !== false} onChange={(e) => setData({ ...data, show: e.target.checked })} /> Show this section</label>
      <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save</button>
    </div>
  );
}

export function ContactEditor({ homepage, onSave }) {
  const [data, setData] = useState(homepage.contact || { socialLinks: {} });
  const [newPhone, setNewPhone] = useState('');

  const addPhone = () => {
    if (!newPhone.trim()) return;
    const phones = [...(data.additionalPhones || []), newPhone.trim()];
    setData({ ...data, additionalPhones: phones });
    setNewPhone('');
  };

  const removePhone = (i) => {
    const phones = (data.additionalPhones || []).filter((_, idx) => idx !== i);
    setData({ ...data, additionalPhones: phones });
  };

  const editPhone = (i, val) => {
    const phones = [...(data.additionalPhones || [])];
    phones[i] = val;
    setData({ ...data, additionalPhones: phones });
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">Contact Information</h3>
      <Field label="Title"><input type="text" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} className="input-field" /></Field>
      <Field label="Subtitle"><input type="text" value={data.subtitle || ''} onChange={(e) => setData({ ...data, subtitle: e.target.value })} className="input-field" /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Email"><input type="email" value={data.email || ''} onChange={(e) => setData({ ...data, email: e.target.value })} className="input-field" /></Field>
        <Field label="Primary Phone"><input type="text" value={data.phone || ''} onChange={(e) => setData({ ...data, phone: e.target.value })} className="input-field" /></Field>
      </div>
      <Field label="Address"><input type="text" value={data.address || ''} onChange={(e) => setData({ ...data, address: e.target.value })} className="input-field" /></Field>

      <div className="border-t pt-3">
        <h4 className="font-medium text-sm mb-2">Additional Phone Numbers</h4>
        <div className="space-y-2 mb-3">
          {(data.additionalPhones || []).map((p, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input type="text" value={p} onChange={(e) => editPhone(i, e.target.value)} className="input-field flex-1" placeholder="e.g. +91 9876543210" />
              <button type="button" onClick={() => removePhone(i)} className="text-red-600 hover:text-red-800" title="Remove"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input type="text" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPhone(); } }} className="input-field flex-1" placeholder="Add another phone number" />
          <button type="button" onClick={addPhone} className="btn-secondary flex items-center gap-1 whitespace-nowrap"><Plus className="w-4 h-4" /> Add</button>
        </div>
      </div>

      <div className="border-t pt-3">
        <h4 className="font-medium text-sm mb-1">Google Map Embed</h4>
        <p className="text-xs text-gray-500 mb-2">Go to <a href="https://www.google.com/maps" target="_blank" rel="noreferrer" className="text-blue-600 underline">Google Maps</a> → search your location → click "Share" → "Embed a map" → copy the <code className="bg-gray-100 px-1 rounded text-xs">src="..."</code> URL and paste it below.</p>
        <textarea
          value={data.mapEmbed || ''}
          onChange={(e) => setData({ ...data, mapEmbed: e.target.value })}
          className="input-field min-h-[80px] text-xs font-mono"
          placeholder='https://www.google.com/maps/embed?pb=...'
        />
        {data.mapEmbed && (
          <div className="mt-3 rounded-xl overflow-hidden border border-gray-200">
            <div className="bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-600 flex items-center justify-between">
              <span>Live Preview</span>
              <button onClick={() => setData({ ...data, mapEmbed: '' })} className="text-red-600 text-xs hover:underline">Remove Map</button>
            </div>
            <iframe
              src={data.mapEmbed}
              className="w-full h-[200px] border-none"
              title="Map Preview"
              loading="lazy"
            />
          </div>
        )}
      </div>
      <div className="border-t pt-3">
        <h4 className="font-medium text-sm mb-2">Social Links</h4>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Facebook"><input type="text" value={data.socialLinks?.facebook || ''} onChange={(e) => setData({ ...data, socialLinks: { ...data.socialLinks, facebook: e.target.value } })} className="input-field" /></Field>
          <Field label="Instagram"><input type="text" value={data.socialLinks?.instagram || ''} onChange={(e) => setData({ ...data, socialLinks: { ...data.socialLinks, instagram: e.target.value } })} className="input-field" /></Field>
          <Field label="YouTube"><input type="text" value={data.socialLinks?.youtube || ''} onChange={(e) => setData({ ...data, socialLinks: { ...data.socialLinks, youtube: e.target.value } })} className="input-field" /></Field>
          <Field label="WhatsApp"><input type="text" value={data.socialLinks?.whatsapp || ''} onChange={(e) => setData({ ...data, socialLinks: { ...data.socialLinks, whatsapp: e.target.value } })} className="input-field" /></Field>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={data.show !== false} onChange={(e) => setData({ ...data, show: e.target.checked })} /> Show this section</label>
      <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save</button>
    </div>
  );
}

const MAX_FILE_SIZE = 50 * 1024 * 1024;

const getUploadErrorMessage = (err) => {
  const status = err.response?.status;
  if (status === 413) return 'File too large. Server rejected it. Max size is 50MB. If on production, ask admin to update nginx client_max_body_size.';
  if (status === 401) return 'Session expired. Please login again.';
  if (status === 403) return 'You do not have permission to upload files.';
  return err.response?.data?.message || 'Upload failed';
};

const validateFileSize = (file, showError) => {
  if (file.size > MAX_FILE_SIZE) {
    showError(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max allowed: 50MB`);
    return false;
  }
  return true;
};

export function SettingsEditor({ homepage, onSave, onHomepageUpdate }) {
  const [settings, setSettings] = useState(() => {
    const s = homepage.settings || {};
    return {
      ...s,
      orgName: (s.orgName && typeof s.orgName === 'string' && s.orgName.trim()) ? s.orgName : 'Lili Organization',
      logo: (s.logo && typeof s.logo === 'string' && s.logo.trim() && !s.logo.includes('logo-1783236511925')) ? s.logo : '/logo.png',
      favicon: (s.favicon && typeof s.favicon === 'string' && s.favicon.trim() && !s.favicon.includes('logo-1783236511925')) ? s.favicon : '',
    };
  });
  const { showSuccess, showError } = useToast();
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploadingLogo(true);
    const fd = new FormData();
    fd.append('logo', file);
    try {
      const res = await uploadOrgLogo(fd);
      setSettings(res.data.homepage.settings);
      if (onHomepageUpdate) onHomepageUpdate(res.data.homepage);
      refreshOrgSettings();
      showSuccess('Logo uploaded successfully');
    } catch (err) {
      showError(getUploadErrorMessage(err));
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleFaviconUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploadingFavicon(true);
    const fd = new FormData();
    fd.append('favicon', file);
    try {
      const res = await uploadOrgFavicon(fd);
      setSettings(res.data.homepage.settings);
      if (onHomepageUpdate) onHomepageUpdate(res.data.homepage);
      refreshOrgSettings();
      showSuccess('Favicon uploaded successfully');
    } catch (err) {
      showError(getUploadErrorMessage(err));
    } finally {
      setUploadingFavicon(false);
      e.target.value = '';
    }
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-semibold">Branding & Settings</h3>
      <Field label="Organization Name"><input type="text" value={settings.orgName || ''} onChange={(e) => setSettings({ ...settings, orgName: e.target.value })} className="input-field" /></Field>
      <Field label="Tagline (shown on receipts & documents)"><input type="text" value={settings.tagline || ''} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} className="input-field" placeholder="Govt. Recognized & ISO 9001:2015 Certified Educational Network" /></Field>
      <Field label="Short Name (shown below hero title)"><input type="text" value={settings.shortName || ''} onChange={(e) => setSettings({ ...settings, shortName: e.target.value })} className="input-field" placeholder="e.g. SITN" /></Field>
      <Field label="Browser Tab Title"><input type="text" value={settings.browserTitle || ''} onChange={(e) => setSettings({ ...settings, browserTitle: e.target.value })} className="input-field" /></Field>

      <div className="border-t pt-4">
        <label className="block text-sm font-medium mb-2">Logo</label>
        <div className="flex items-center gap-4 mb-3">
          {settings.logo && !settings.logo.includes('logo-1783236511925') ? <img src={settings.logo} alt="logo" className="w-16 h-16 rounded-lg object-cover border" onError={(e) => { const img = e.target; if (!img.dataset.retried && settings.logo.includes('/uploads/')) { img.dataset.retried = 'true'; const path = settings.logo.substring(settings.logo.indexOf('/uploads/')); img.src = `/api${path}`; } else { img.src = '/logo.png'; } }} /> : <img src="/logo.png" alt="logo" className="w-16 h-16 rounded-lg object-cover border" />}
          <div>
            <label className="btn-secondary flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" /> {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={uploadingLogo} />
            </label>
            {settings.logo && <button onClick={() => setSettings({ ...settings, logo: '' })} className="text-red-600 text-sm ml-3">Remove</button>}
          </div>
        </div>
      </div>

      <div className="border-t pt-4">
        <label className="block text-sm font-medium mb-2">Favicon</label>
        <div className="flex items-center gap-4 mb-3">
          {settings.favicon && !settings.favicon.includes('logo-1783236511925') ? <img src={settings.favicon} alt="favicon" className="w-8 h-8 rounded object-cover border" onError={(e) => { e.target.src = '/logo.png'; }} /> : <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center"><Globe className="w-4 h-4 text-gray-400" /></div>}
          <div>
            <label className="btn-secondary flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" /> {uploadingFavicon ? 'Uploading...' : 'Upload Favicon'}
              <input type="file" accept="image/*,.ico,.png,.jpg,.jpeg,.svg,.webp" className="hidden" onChange={handleFaviconUpload} disabled={uploadingFavicon} />
            </label>
            {settings.favicon && <button onClick={() => setSettings({ ...settings, favicon: '' })} className="text-red-600 text-sm ml-3">Remove</button>}
          </div>
        </div>
      </div>

      <div className="border-t pt-4">
        <Field label="Theme Color"><input type="color" value={settings.themeColor || '#2563eb'} onChange={(e) => setSettings({ ...settings, themeColor: e.target.value })} className="input-field" /></Field>
      </div>
      <Field label="Font Choice">
        <select value={settings.fontChoice || 'inter'} onChange={(e) => setSettings({ ...settings, fontChoice: e.target.value })} className="input-field">
          <option value="inter">Inter</option><option value="poppins">Poppins</option><option value="roboto">Roboto</option>
        </select>
      </Field>
      <button onClick={() => onSave(settings)} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save Settings</button>
    </div>
  );
}

export function ServicesEditor({ homepage, onSave, onAdd, onDelete }) {
  const services = homepage.services || { title: '', subtitle: '', show: true, items: [] };
  const [title, setTitle] = useState(services.title || '');
  const [subtitle, setSubtitle] = useState(services.subtitle || '');
  const [show, setShow] = useState(services.show !== false);
  const [items, setItems] = useState(services.items || []);

  const [newService, setNewService] = useState({ title: '', duration: '', desc: '', topicsRaw: '', careersRaw: '', toolsRaw: '' });
  const [editingIndex, setEditingIndex] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', duration: '', desc: '', topicsRaw: '', careersRaw: '', toolsRaw: '' });

  useEffect(() => {
    const updatedServices = homepage.services || { title: '', subtitle: '', show: true, items: [] };
    setTitle(updatedServices.title || '');
    setSubtitle(updatedServices.subtitle || '');
    setShow(updatedServices.show !== false);
    setItems(updatedServices.items || []);
  }, [homepage]);

  const startEditing = (idx, item) => {
    setEditingIndex(idx);
    setEditForm({
      title: item.title, duration: item.duration, desc: item.desc,
      topicsRaw: item.topics?.join(', ') || '', careersRaw: item.careers?.join(', ') || '', toolsRaw: item.tools?.join(', ') || ''
    });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    const updated = [...items];
    updated[editingIndex] = {
      title: editForm.title, duration: editForm.duration, desc: editForm.desc,
      topics: editForm.topicsRaw.split(',').map(s => s.trim()).filter(Boolean),
      careers: editForm.careersRaw.split(',').map(s => s.trim()).filter(Boolean),
      tools: editForm.toolsRaw.split(',').map(s => s.trim()).filter(Boolean)
    };
    setItems(updated);
    setEditingIndex(null);
    onSave({ title, subtitle, show, items: updated });
  };

  const moveService = (index, direction) => {
    const updated = [...items];
    if (direction === 'up' && index > 0) { [updated[index], updated[index - 1]] = [updated[index - 1], updated[index]]; }
    else if (direction === 'down' && index < updated.length - 1) { [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]]; }
    setItems(updated);
    onSave({ title, subtitle, show, items: updated });
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newService.title.trim()) return;
    onAdd({
      title: newService.title, duration: newService.duration, desc: newService.desc,
      topics: newService.topicsRaw.split(',').map(s => s.trim()).filter(Boolean),
      careers: newService.careersRaw.split(',').map(s => s.trim()).filter(Boolean),
      tools: newService.toolsRaw.split(',').map(s => s.trim()).filter(Boolean)
    });
    setNewService({ title: '', duration: '', desc: '', topicsRaw: '', careersRaw: '', toolsRaw: '' });
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h3 className="font-bold text-lg mb-4 text-slate-800 border-b pb-2">Services Header Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Services Page Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" placeholder="e.g. Our Training Services" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Services Page Subtitle</label>
            <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="input-field" placeholder="e.g. Explore our specialized verticals..." />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <input type="checkbox" id="showServices" checked={show} onChange={(e) => setShow(e.target.checked)} className="rounded text-primary-600 focus:ring-primary-500" />
          <label htmlFor="showServices" className="text-sm font-semibold text-slate-700">Display Services Page</label>
        </div>
        <button onClick={() => onSave({ title, subtitle, show, items })} className="btn-primary mt-4 flex items-center gap-2"><Save className="w-4 h-4" /> Save Header Info</button>
      </div>

      <div className="card">
        <h3 className="font-bold text-lg mb-4 text-slate-800 border-b pb-2">Active Services Catalog ({items.length})</h3>
        {items.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">No services added yet. Add your first service category below.</p>
        ) : (
          <div className="space-y-4">
            {items.map((item, idx) => {
              if (editingIndex === idx) {
                return (
                  <form key={idx} onSubmit={handleSaveEdit} className="p-5 border-2 border-indigo-200 rounded-2xl bg-indigo-50/10 space-y-4">
                    <h4 className="font-bold text-indigo-700 text-sm">Editing Program: {item.title}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Service Title</label><input type="text" required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} className="input-field bg-white" /></div>
                      <div className="flex flex-col gap-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Duration</label><input type="text" required value={editForm.duration} onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })} className="input-field bg-white" /></div>
                    </div>
                    <div className="flex flex-col gap-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Description</label><textarea rows="2" required value={editForm.desc} onChange={(e) => setEditForm({ ...editForm, desc: e.target.value })} className="input-field bg-white" /></div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="flex flex-col gap-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Syllabus Topics (comma-separated)</label><textarea rows="3" value={editForm.topicsRaw} onChange={(e) => setEditForm({ ...editForm, topicsRaw: e.target.value })} className="input-field bg-white" /></div>
                      <div className="flex flex-col gap-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Careers (comma-separated)</label><textarea rows="3" value={editForm.careersRaw} onChange={(e) => setEditForm({ ...editForm, careersRaw: e.target.value })} className="input-field bg-white" /></div>
                      <div className="flex flex-col gap-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tools & Equip (comma-separated)</label><textarea rows="3" value={editForm.toolsRaw} onChange={(e) => setEditForm({ ...editForm, toolsRaw: e.target.value })} className="input-field bg-white" /></div>
                    </div>
                    <div className="flex gap-2 justify-end pt-2">
                      <button type="button" onClick={() => setEditingIndex(null)} className="px-4 py-2 border rounded-xl text-xs bg-white text-slate-600 hover:bg-slate-50 transition-all font-semibold">Cancel</button>
                      <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs hover:bg-indigo-700 transition-all font-bold">Save Changes</button>
                    </div>
                  </form>
                );
              }
              return (
                <div key={idx} className="p-4 border rounded-xl bg-slate-50 flex items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <h4 className="font-bold text-slate-800">{item.title} <span className="text-xs font-normal text-slate-400">({item.duration})</span></h4>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">{item.desc}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2">
                      <div><span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Topics</span><p className="text-[11px] text-slate-600 truncate">{item.topics?.join(', ') || 'None'}</p></div>
                      <div><span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Careers</span><p className="text-[11px] text-slate-600 truncate">{item.careers?.join(', ') || 'None'}</p></div>
                      <div><span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Tools / Instruments</span><p className="text-[11px] text-slate-600 truncate">{item.tools?.join(', ') || 'None'}</p></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 self-start flex-shrink-0">
                    <button onClick={() => startEditing(idx, item)} className="p-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-800 hover:bg-slate-50 rounded-lg hover:shadow transition-all cursor-pointer" title="Edit Service"><Edit className="w-4 h-4" /></button>
                    <button disabled={idx === 0} onClick={() => moveService(idx, 'up')} className={`p-1.5 bg-white border rounded-lg hover:shadow transition-all ${idx === 0 ? 'text-slate-200 cursor-not-allowed bg-slate-50' : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50 cursor-pointer'}`} title="Move Up"><ArrowUp className="w-4 h-4" /></button>
                    <button disabled={idx === items.length - 1} onClick={() => moveService(idx, 'down')} className={`p-1.5 bg-white border rounded-lg hover:shadow transition-all ${idx === items.length - 1 ? 'text-slate-200 cursor-not-allowed bg-slate-50' : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50 cursor-pointer'}`} title="Move Down"><ArrowDown className="w-4 h-4" /></button>
                    <button onClick={() => onDelete(idx)} className="text-red-500 hover:text-red-700 p-1.5 bg-white border rounded-lg hover:shadow hover:bg-red-50/50 transition-all cursor-pointer" title="Delete Service"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="font-bold text-lg mb-4 text-slate-800 border-b pb-2">Add New Training Service</h3>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Service/Program Title *</label><input type="text" required value={newService.title} onChange={(e) => setNewService({ ...newService, title: e.target.value })} className="input-field" placeholder="e.g. Health & Yoga Training" /></div>
            <div className="flex flex-col gap-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Duration / Certification *</label><input type="text" required value={newService.duration} onChange={(e) => setNewService({ ...newService, duration: e.target.value })} className="input-field" placeholder="e.g. 6 Months Certificate" /></div>
          </div>
          <div className="flex flex-col gap-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Service Overview Description *</label><textarea rows="3" required value={newService.desc} onChange={(e) => setNewService({ ...newService, desc: e.target.value })} className="input-field" placeholder="Provide a brief overview of what students will learn..." /></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Syllabus Topics (comma-separated)</label><textarea rows="3" value={newService.topicsRaw} onChange={(e) => setNewService({ ...newService, topicsRaw: e.target.value })} className="input-field" placeholder="Topic A, Topic B, Topic C..." /></div>
            <div className="flex flex-col gap-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Job Careers (comma-separated)</label><textarea rows="3" value={newService.careersRaw} onChange={(e) => setNewService({ ...newService, careersRaw: e.target.value })} className="input-field" placeholder="Career A, Career B..." /></div>
            <div className="flex flex-col gap-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tools & Equipment (comma-separated)</label><textarea rows="3" value={newService.toolsRaw} onChange={(e) => setNewService({ ...newService, toolsRaw: e.target.value })} className="input-field" placeholder="Tool A, Tool B..." /></div>
          </div>
          <div className="pt-2"><button type="submit" className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Service to Catalog</button></div>
        </form>
      </div>
    </div>
  );
}

export function AnnouncementEditor({ homepage, onSave }) {
  const ann = homepage.announcement || { show: true, text: '', bgColor: '#3730a3', textColor: '#ffffff' };
  const [show, setShow] = useState(ann.show !== false);
  const [text, setText] = useState(ann.text || '');
  const [bgColor, setBgColor] = useState(ann.bgColor || '#3730a3');
  const [textColor, setTextColor] = useState(ann.textColor || '#ffffff');

  useEffect(() => {
    const updated = homepage.announcement || { show: true, text: '', bgColor: '#3730a3', textColor: '#ffffff' };
    setShow(updated.show !== false);
    setText(updated.text || '');
    setBgColor(updated.bgColor || '#3730a3');
    setTextColor(updated.textColor || '#ffffff');
  }, [homepage]);

  return (
    <div className="card space-y-4">
      <h3 className="font-bold text-lg mb-2 text-slate-800 border-b pb-2">Top Announcement Bar settings</h3>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="showAnn" checked={show} onChange={(e) => setShow(e.target.checked)} className="rounded text-primary-600 focus:ring-primary-500 animate-pulse" />
        <label htmlFor="showAnn" className="text-sm font-semibold text-slate-700">Display Top Announcement Bar</label>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Announcement Text</label>
        <textarea rows="3" value={text} onChange={(e) => setText(e.target.value)} className="input-field" placeholder="Write your announcement text..." />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Background Color</label>
          <div className="flex items-center gap-2">
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-10 h-10 border rounded cursor-pointer" />
            <input type="text" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="input-field flex-1" />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Text Color</label>
          <div className="flex items-center gap-2">
            <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-10 h-10 border rounded cursor-pointer" />
            <input type="text" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="input-field flex-1" />
          </div>
        </div>
      </div>
      <div className="pt-2">
        <button onClick={() => onSave({ show, text, bgColor, textColor })} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save Announcement</button>
      </div>
    </div>
  );
}

const DEFAULT_ENQUIRY_PROGRAMS = [
  'Computer & IT Training',
  'Full Stack Web Development',
  'Tally Prime with GST',
  'ADCA Pro (Diploma in Computer Applications)',
  'Python AI & Data Science',
  'Graphic Designing & Video Editing',
];

export function EnquiryConfigEditor({ homepage, onSave }) {
  const config = homepage.enquiryConfig || {
    modalTitle: 'Admission Enquiry Form',
    successMessage: 'Thank you for your enquiry!',
    mascotGender: 'female',
    mascotLabel: 'Enquiry here',
    mascotCustomUrl: '',
    programOptions: DEFAULT_ENQUIRY_PROGRAMS,
  };
  const [modalTitle, setModalTitle] = useState(config.modalTitle || '');
  const [successMessage, setSuccessMessage] = useState(config.successMessage || '');
  const [mascotGender, setMascotGender] = useState(config.mascotGender || 'female');
  const [mascotLabel, setMascotLabel] = useState(config.mascotLabel ?? 'Enquiry here');
  const [mascotCustomUrl, setMascotCustomUrl] = useState(config.mascotCustomUrl || '');
  const [uploadingGif, setUploadingGif] = useState(false);
  const [programOptions, setProgramOptions] = useState(
    Array.isArray(config.programOptions) && config.programOptions.length > 0
      ? config.programOptions
      : DEFAULT_ENQUIRY_PROGRAMS
  );
  const [newProgram, setNewProgram] = useState('');

  useEffect(() => {
    const updated = homepage.enquiryConfig || {};
    setModalTitle(updated.modalTitle || 'Admission Enquiry Form');
    setSuccessMessage(updated.successMessage || 'Thank you for your enquiry!');
    setMascotGender(updated.mascotGender || 'female');
    setMascotLabel(updated.mascotLabel ?? 'Enquiry here');
    setMascotCustomUrl(updated.mascotCustomUrl || '');
    setProgramOptions(
      Array.isArray(updated.programOptions) && updated.programOptions.length > 0
        ? updated.programOptions
        : DEFAULT_ENQUIRY_PROGRAMS
    );
  }, [homepage]);

  const handleAddProgram = () => {
    const trimmed = newProgram.trim();
    if (!trimmed) return;
    if (programOptions.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setNewProgram('');
      return;
    }
    setProgramOptions([...programOptions, trimmed]);
    setNewProgram('');
  };

  const handleRemoveProgram = (index) => {
    setProgramOptions(programOptions.filter((_, i) => i !== index));
  };

  const handleMoveProgram = (index, dir) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= programOptions.length) return;
    const copy = [...programOptions];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    setProgramOptions(copy);
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-bold text-lg mb-2 text-slate-800 border-b pb-2">Enquiry Modal Setup</h3>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Enquiry Modal Title</label>
        <input type="text" value={modalTitle} onChange={(e) => setModalTitle(e.target.value)} className="input-field" placeholder="e.g. Admission Enquiry Form" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Success Callback Message</label>
        <textarea rows="3" value={successMessage} onChange={(e) => setSuccessMessage(e.target.value)} className="input-field" placeholder="e.g. Thank you! Our counseling team will contact you..." />
      </div>

      {/* 3D Animated GIF / Mascot Character Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Enquiry Mascot GIF / Character</label>
          <select value={mascotGender} onChange={(e) => setMascotGender(e.target.value)} className="input-field">
            <option value="female">Female Counselor (Natural Human GIF)</option>
            <option value="male">Male Counselor (Natural Human GIF)</option>
            <option value="custom">Custom Uploaded Photo / GIF</option>
            <option value="none">Hidden / Only Button</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Callout Bubble Text</label>
          <input type="text" value={mascotLabel} onChange={(e) => setMascotLabel(e.target.value)} className="input-field" placeholder="e.g. Enquiry here" />
        </div>
      </div>

      {mascotGender === 'custom' && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Upload or Paste Custom Transparent GIF URL</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={mascotCustomUrl}
              onChange={(e) => setMascotCustomUrl(e.target.value)}
              className="input-field flex-1"
              placeholder="/uploads/... or https://.../character.gif"
            />
            <label className="btn-secondary text-xs font-bold px-4 py-2 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
              <Upload className="w-4 h-4" /> {uploadingGif ? 'Uploading...' : 'Upload GIF'}
              <input
                type="file"
                accept=".gif,.webp,.png"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploadingGif(true);
                  try {
                    const fd = new FormData();
                    fd.append('image', file);
                    const res = await uploadOrgImage(fd);
                    const url = res.data?.url || res.data?.imageUrl || res.data?.filePath || '';
                    if (url) setMascotCustomUrl(url);
                  } finally {
                    setUploadingGif(false);
                  }
                }}
              />
            </label>
          </div>
          {mascotCustomUrl && (
            <div className="flex items-center gap-3 pt-1">
              <img src={mascotCustomUrl.startsWith('/uploads/') ? `/api${mascotCustomUrl}` : mascotCustomUrl} alt="Custom Mascot Preview" className="w-16 h-16 object-contain rounded-lg border bg-white p-1" />
              <span className="text-[11px] text-slate-500">Preview ready — click Save Enquiry Setup below</span>
            </div>
          )}
        </div>
      )}

      {/* Custom Programs / Courses Dropdown List */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Enquiry Form Program / Course List</label>
            <p className="text-[11px] text-slate-400">Add or remove options displayed in the public Enquiry Popup dropdown</p>
          </div>
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">{programOptions.length} options</span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newProgram}
            onChange={(e) => setNewProgram(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddProgram();
              }
            }}
            className="input-field flex-1"
            placeholder="Add new program or course name (e.g. DCA, PGDCA, Spoken English)..."
          />
          <button
            type="button"
            onClick={handleAddProgram}
            className="btn-secondary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" /> Add Program
          </button>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {programOptions.map((prog, idx) => (
            <div key={`${prog}-${idx}`} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm">
              <span className="font-medium text-slate-800 truncate">{idx + 1}. {prog}</span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMoveProgram(idx, -1)}
                  disabled={idx === 0}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white disabled:opacity-30"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveProgram(idx, 1)}
                  disabled={idx === programOptions.length - 1}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white disabled:opacity-30"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveProgram(idx)}
                  className="p-1 rounded-lg text-rose-500 hover:bg-rose-50"
                  title="Remove program"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {programOptions.length === 0 && (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-xl p-3">
              No programs added. Add at least one program before saving.
            </p>
          )}
        </div>
      </div>

      <div className="pt-2">
        <button
          onClick={() => onSave({ modalTitle, successMessage, mascotGender, mascotLabel, mascotCustomUrl, programOptions })}
          className="btn-primary flex items-center gap-2"
        >
          <Save className="w-4 h-4" /> Save Enquiry Setup
        </button>
      </div>
    </div>
  );
}

export function CodeSeriesEditor({ homepage, onSave }) {
  const cfg = homepage.codeSeriesConfig || {
    franchisePrefix: 'FR-',
    franchiseStartNo: 1,
    franchisePadLength: 4,
    studentPrefix: 'STU-',
    studentIncludeYear: true,
    studentStartNo: 1,
    studentPadLength: 4,
    certificatePrefix: 'CERT-',
    certificateStartNo: 1,
    certificatePadLength: 6,
  };

  const [form, setForm] = useState({
    franchisePrefix: cfg.franchisePrefix ?? 'FR-',
    franchiseStartNo: cfg.franchiseStartNo ?? 1,
    franchisePadLength: cfg.franchisePadLength ?? 4,
    studentPrefix: cfg.studentPrefix ?? 'STU-',
    studentIncludeYear: cfg.studentIncludeYear !== false,
    studentStartNo: cfg.studentStartNo ?? 1,
    studentPadLength: cfg.studentPadLength ?? 4,
    certificatePrefix: cfg.certificatePrefix ?? 'CERT-',
    certificateStartNo: cfg.certificateStartNo ?? 1,
    certificatePadLength: cfg.certificatePadLength ?? 6,
  });

  useEffect(() => {
    const updated = homepage.codeSeriesConfig || {};
    setForm({
      franchisePrefix: updated.franchisePrefix ?? 'FR-',
      franchiseStartNo: updated.franchiseStartNo ?? 1,
      franchisePadLength: updated.franchisePadLength ?? 4,
      studentPrefix: updated.studentPrefix ?? 'STU-',
      studentIncludeYear: updated.studentIncludeYear !== false,
      studentStartNo: updated.studentStartNo ?? 1,
      studentPadLength: updated.studentPadLength ?? 4,
      certificatePrefix: updated.certificatePrefix ?? 'CERT-',
      certificateStartNo: updated.certificateStartNo ?? 1,
      certificatePadLength: updated.certificatePadLength ?? 6,
    });
  }, [homepage]);

  const yearStr = form.studentIncludeYear ? `${new Date().getFullYear()}-` : '';
  const franchisePreview = `${form.franchisePrefix || ''}${String(Number(form.franchiseStartNo) || 1).padStart(Number(form.franchisePadLength) || 4, '0')}`;
  const studentPreview = `${form.studentPrefix || ''}${yearStr}${String(Number(form.studentStartNo) || 1).padStart(Number(form.studentPadLength) || 4, '0')}`;
  const certPreview = `${form.certificatePrefix || ''}${String(Number(form.certificateStartNo) || 1).padStart(Number(form.certificatePadLength) || 6, '0')}`;

  return (
    <div className="card space-y-6">
      <div className="border-b pb-3">
        <h3 className="font-bold text-lg text-slate-900">Custom Code & Serial Number Series Configuration</h3>
        <p className="text-xs text-slate-500 mt-1">
          Customize prefixes, starting numbers, and number padding for Franchise IDs, Student Roll Numbers, and Certificate Serial Codes.
        </p>
      </div>

      {/* Franchise Code Config */}
      <div className="p-4 bg-slate-50 border rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-slate-800">1. Franchise / Partner Center Code Series</h4>
          <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full">
            Preview: {franchisePreview}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Prefix (e.g. FR-, SKILL-)</label>
            <input type="text" value={form.franchisePrefix} onChange={(e) => setForm({ ...form, franchisePrefix: e.target.value })} className="input-field bg-white" placeholder="e.g. FR-" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Start Number</label>
            <input type="number" min="1" value={form.franchiseStartNo} onChange={(e) => setForm({ ...form, franchiseStartNo: parseInt(e.target.value) || 1 })} className="input-field bg-white" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Padding Digits (e.g. 4 = 0001)</label>
            <input type="number" min="1" max="10" value={form.franchisePadLength} onChange={(e) => setForm({ ...form, franchisePadLength: parseInt(e.target.value) || 4 })} className="input-field bg-white" />
          </div>
        </div>
      </div>

      {/* Student Roll / ID Config */}
      <div className="p-4 bg-slate-50 border rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-slate-800">2. Student Roll No / Registration Series</h4>
          <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Preview: {studentPreview}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Prefix (e.g. STU-, REG-)</label>
            <input type="text" value={form.studentPrefix} onChange={(e) => setForm({ ...form, studentPrefix: e.target.value })} className="input-field bg-white" placeholder="e.g. STU-" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Include Year in Code?</label>
            <div className="flex items-center h-[42px] px-3 bg-white border rounded-lg">
              <input type="checkbox" id="studentIncludeYear" checked={form.studentIncludeYear} onChange={(e) => setForm({ ...form, studentIncludeYear: e.target.checked })} className="rounded text-primary-600 focus:ring-primary-500 mr-2" />
              <label htmlFor="studentIncludeYear" className="text-xs font-bold text-slate-700">Include Year (2026-)</label>
            </div>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Start Number</label>
            <input type="number" min="1" value={form.studentStartNo} onChange={(e) => setForm({ ...form, studentStartNo: parseInt(e.target.value) || 1 })} className="input-field bg-white" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Padding Digits</label>
            <input type="number" min="1" max="10" value={form.studentPadLength} onChange={(e) => setForm({ ...form, studentPadLength: parseInt(e.target.value) || 4 })} className="input-field bg-white" />
          </div>
        </div>
      </div>

      {/* Certificate Code Config */}
      <div className="p-4 bg-slate-50 border rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-slate-800">3. Certificate Serial Number Series</h4>
          <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            Preview: {certPreview}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Prefix (e.g. CERT-, VC-)</label>
            <input type="text" value={form.certificatePrefix} onChange={(e) => setForm({ ...form, certificatePrefix: e.target.value })} className="input-field bg-white" placeholder="e.g. CERT-" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Start Number</label>
            <input type="number" min="1" value={form.certificateStartNo} onChange={(e) => setForm({ ...form, certificateStartNo: parseInt(e.target.value) || 1 })} className="input-field bg-white" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Padding Digits (e.g. 6 = 000001)</label>
            <input type="number" min="1" max="10" value={form.certificatePadLength} onChange={(e) => setForm({ ...form, certificatePadLength: parseInt(e.target.value) || 6 })} className="input-field bg-white" />
          </div>
        </div>
      </div>

      <div className="pt-2 border-t flex justify-end">
        <button onClick={() => onSave(form)} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Code Series Settings
        </button>
      </div>
    </div>
  );
}

export function CustomSectionsEditor({ homepage, onAddSection, onUpdateSection, onDeleteSection, onAddCard, onDeleteCard }) {
  const sections = homepage.customSections || [];
  const iconOptions = ['book', 'briefcase', 'users', 'award', 'monitor', 'building', 'target', 'heart', 'trending', 'wifi'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Custom Card Sections</h3>
          <p className="text-xs text-slate-500">Create new card blocks to display on the homepage. Add cards with icons, images, descriptions, and links.</p>
        </div>
        <button onClick={() => onAddSection({ title: 'New Section', subtitle: '', badge: '', bgStyle: 'white', columns: 4 })} className="btn-primary flex items-center gap-2 text-xs">
          <Plus className="w-4 h-4" /> Add Section
        </button>
      </div>

      {sections.length === 0 ? (
        <div className="card text-center py-12 text-slate-400">
          <p className="text-sm">No custom sections yet. Click "Add Section" to create one.</p>
        </div>
      ) : (
        sections.map((section) => (
          <div key={section.id} className="card space-y-4 border-l-4 border-l-indigo-500">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{section.id}</span>
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={section.show !== false} onChange={(e) => onUpdateSection(section.id, { show: e.target.checked })} className="rounded" />
                  Visible
                </label>
              </div>
              <button onClick={() => onDeleteSection(section.id)} className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Section Title">
                <input type="text" value={section.title} onChange={(e) => onUpdateSection(section.id, { title: e.target.value })} className="input-field" placeholder="e.g. Our Facilities" />
              </Field>
              <Field label="Badge Label">
                <input type="text" value={section.badge || ''} onChange={(e) => onUpdateSection(section.id, { badge: e.target.value })} className="input-field" placeholder="e.g. Highlights" />
              </Field>
              <Field label="Subtitle">
                <input type="text" value={section.subtitle || ''} onChange={(e) => onUpdateSection(section.id, { subtitle: e.target.value })} className="input-field" placeholder="Short description" />
              </Field>
              <Field label="Background Style">
                <select value={section.bgStyle || 'white'} onChange={(e) => onUpdateSection(section.id, { bgStyle: e.target.value })} className="input-field">
                  <option value="white">White</option>
                  <option value="slate">Light Slate</option>
                  <option value="dark">Dark</option>
                </select>
              </Field>
            </div>

            <div className="border-t pt-3">
              <p className="text-xs font-bold text-slate-600 mb-2">Cards ({section.cards?.length || 0})</p>
              {section.cards?.length > 0 && (
                <div className="space-y-2 mb-3">
                  {section.cards.map((card, cIdx) => (
                    <div key={cIdx} className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input type="text" value={card.title} onChange={(e) => {
                          const updated = [...section.cards];
                          updated[cIdx] = { ...card, title: e.target.value };
                          onUpdateSection(section.id, { cards: updated });
                        }} className="input-field text-xs" placeholder="Card title" />
                        <select value={card.icon} onChange={(e) => {
                          const updated = [...section.cards];
                          updated[cIdx] = { ...card, icon: e.target.value };
                          onUpdateSection(section.id, { cards: updated });
                        }} className="input-field text-xs">
                          {iconOptions.map(ic => <option key={ic} value={ic}>{ic}</option>)}
                        </select>
                        <input type="text" value={card.description} onChange={(e) => {
                          const updated = [...section.cards];
                          updated[cIdx] = { ...card, description: e.target.value };
                          onUpdateSection(section.id, { cards: updated });
                        }} className="input-field text-xs" placeholder="Description" />
                        <input type="text" value={card.link || ''} onChange={(e) => {
                          const updated = [...section.cards];
                          updated[cIdx] = { ...card, link: e.target.value };
                          onUpdateSection(section.id, { cards: updated });
                        }} className="input-field text-xs" placeholder="Link URL (optional)" />
                        <div className="flex items-center gap-2">
                          {card.image && <img src={card.image} alt="card" className="w-8 h-8 rounded object-cover border border-slate-200 shrink-0" onError={(e) => { e.target.style.display = 'none'; }} />}
                          <input type="text" value={card.image || ''} onChange={(e) => {
                            const updated = [...section.cards];
                            updated[cIdx] = { ...card, image: e.target.value };
                            onUpdateSection(section.id, { cards: updated });
                          }} className="input-field text-xs flex-1" placeholder="Image URL (optional, overrides icon)" />
                        </div>
                        <input type="text" value={card.linkText || ''} onChange={(e) => {
                          const updated = [...section.cards];
                          updated[cIdx] = { ...card, linkText: e.target.value };
                          onUpdateSection(section.id, { cards: updated });
                        }} className="input-field text-xs" placeholder="Link text (e.g. Learn More)" />
                      </div>
                      <button onClick={() => onDeleteCard(section.id, cIdx)} className="text-rose-500 hover:text-rose-700 p-1 rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={() => onAddCard(section.id, { icon: 'book', title: 'New Card', description: '', link: '', linkText: 'Learn More' })}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Card
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function CentersStripEditor({ homepage, onUpdate, onAddCenter, onDeleteCenter }) {
  const { showSuccess, showError } = useToast();
  const [uploadingIndex, setUploadingIndex] = useState(null);
  const [local, setLocal] = useState(homepage.centersStrip || { show: false, title: 'Our Centers', centers: [] });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLocal(homepage.centersStrip || { show: false, title: 'Our Centers', centers: [] });
  }, [homepage.centersStrip]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdate(local);
    } finally {
      setSaving(false);
    }
  };

  const updateLocal = (patch) => setLocal(prev => ({ ...prev, ...patch }));

  const handleLogoUpload = async (e, index) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploadingIndex(index);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      const updated = [...(local.centers || [])];
      updated[index] = { ...updated[index], logo: res.data.imageUrl };
      updateLocal({ centers: updated });
      showSuccess('Center logo uploaded. Click Save to apply.');
    } catch (err) {
      showError(getUploadErrorMessage(err));
    } finally {
      setUploadingIndex(null);
      e.target.value = '';
    }
  };

  const addLocalCenter = () => {
    const updated = [...(local.centers || []), { name: 'New Center', logo: '', link: '' }];
    updateLocal({ centers: updated });
  };

  const removeLocalCenter = (index) => {
    const updated = [...(local.centers || [])];
    updated.splice(index, 1);
    updateLocal({ centers: updated });
  };

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Centers Strip</h3>
          <p className="text-xs text-slate-500">Shows a strip of organization-owned centers below the navbar. Clicking a center opens its page.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={local.show !== false} onChange={(e) => updateLocal({ show: e.target.checked })} className="rounded" />
          Show Strip
        </label>
      </div>

      <Field label="Strip Title">
        <input type="text" value={local.title || ''} onChange={(e) => updateLocal({ title: e.target.value })} className="input-field" placeholder="e.g. Our Centers" />
      </Field>

      <div className="border-t pt-3">
        <p className="text-xs font-bold text-slate-600 mb-2">Centers ({local.centers?.length || 0})</p>
        {local.centers?.length > 0 && (
          <div className="space-y-2 mb-3">
            {local.centers.map((center, i) => (
              <div key={i} className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    {center.logo ? (
                      <img src={center.logo.startsWith('/uploads/') ? `/api${center.logo}` : center.logo} alt={center.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200" onError={(e) => { e.target.style.display = 'none'; }} />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-200 flex items-center justify-center">
                        <Globe className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                    <label className="btn-secondary flex items-center gap-1 cursor-pointer text-xs px-2.5 py-1.5">
                      <Upload className="w-3.5 h-3.5" /> {uploadingIndex === i ? 'Uploading...' : 'Upload Logo'}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleLogoUpload(e, i)} disabled={uploadingIndex === i} />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input type="text" value={center.name} onChange={(e) => {
                      const updated = [...local.centers];
                      updated[i] = { ...center, name: e.target.value };
                      updateLocal({ centers: updated });
                    }} className="input-field text-xs" placeholder="Center name" />
                    <input type="text" value={center.link || ''} onChange={(e) => {
                      const updated = [...local.centers];
                      updated[i] = { ...center, link: e.target.value };
                      updateLocal({ centers: updated });
                    }} className="input-field text-xs" placeholder="Link URL (e.g. /center/1)" />
                  </div>
                </div>
                <button onClick={() => removeLocalCenter(i)} className="text-rose-500 hover:text-rose-700 p-1 rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        <button
          onClick={addLocalCenter}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Add Center
        </button>
      </div>

      <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2 w-full justify-center">
        <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Centers Strip'}
      </button>
    </div>
  );
}

export function LayoutOrderEditor({ homepage, onSave }) {
  const [order, setOrder] = useState(homepage.layoutOrder || [
    'hero', 'categories', 'verticals', 'services', 'verifyWidget', 'about', 'certifications', 'gallery', 'testimonials', 'cta', 'contact'
  ]);

  useEffect(() => {
    setOrder(homepage.layoutOrder || [
      'hero', 'categories', 'verticals', 'services', 'verifyWidget', 'about', 'certifications', 'gallery', 'testimonials', 'cta', 'contact'
    ]);
  }, [homepage]);

  const sectionLabels = {
    hero: 'Hero Section',
    categories: 'Category Strip',
    verticals: 'Verticals / Streams',
    services: 'Services / Training Programs',
    verifyWidget: 'Certificate Verify Widget',
    about: 'About Us',
    certifications: 'Certifications & Affiliations',
    gallery: 'Gallery',
    testimonials: 'Testimonials',
    cta: 'Call to Action (CTA)',
    contact: 'Contact Us',
  };

  const hiddenByDefault = ['courses', 'franchise', 'notices', 'stats'];

  const allSections = Object.keys(sectionLabels);
  const customSections = (homepage.customSections || []).map(s => ({ id: s.id, label: s.title || s.id }));

  const currentOrder = order.filter(s => sectionLabels[s] || s.startsWith('custom_'));
  const availableToAdd = allSections.filter(s => !currentOrder.includes(s));

  const moveUp = (i) => {
    if (i === 0) return;
    const updated = [...currentOrder];
    [updated[i], updated[i - 1]] = [updated[i - 1], updated[i]];
    setOrder(updated);
  };

  const moveDown = (i) => {
    if (i === currentOrder.length - 1) return;
    const updated = [...currentOrder];
    [updated[i], updated[i + 1]] = [updated[i + 1], updated[i]];
    setOrder(updated);
  };

  const remove = (s) => {
    setOrder(currentOrder.filter(x => x !== s));
  };

  const add = (s) => {
    setOrder([...currentOrder, s]);
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-bold text-lg mb-2 text-slate-800 border-b pb-2">Section Order & Visibility</h3>
      <p className="text-xs text-slate-500">Reorder sections to control how they appear on the homepage. Remove sections you don't want shown.</p>

      <div className="space-y-2">
        {currentOrder.map((s, i) => {
          const isCustom = s.startsWith('custom_');
          const label = isCustom ? (customSections.find(c => c.id === s)?.label || s) : sectionLabels[s];
          if (!label) return null;
          return (
            <div key={s} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/60">
              <span className="text-xs font-mono font-bold text-slate-400 w-6 text-center">{i + 1}</span>
              <span className="flex-1 text-sm font-semibold text-slate-700">{label}</span>
              <div className="flex items-center gap-1">
                <button onClick={() => moveUp(i)} disabled={i === 0} className={`p-1.5 rounded-lg border transition-all ${i === 0 ? 'text-slate-200 cursor-not-allowed bg-slate-50' : 'text-slate-600 hover:bg-white hover:shadow-sm cursor-pointer'}`}>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => moveDown(i)} disabled={i === currentOrder.length - 1} className={`p-1.5 rounded-lg border transition-all ${i === currentOrder.length - 1 ? 'text-slate-200 cursor-not-allowed bg-slate-50' : 'text-slate-600 hover:bg-white hover:shadow-sm cursor-pointer'}`}>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => remove(s)} className="p-1.5 rounded-lg border text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-all cursor-pointer" title="Remove from homepage">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {availableToAdd.length > 0 && (
        <div className="border-t pt-3">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Available Sections</p>
          <div className="flex flex-wrap gap-2">
            {availableToAdd.map(s => (
              <button key={s} onClick={() => add(s)} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-all flex items-center gap-1">
                <Plus className="w-3 h-3" /> {sectionLabels[s]}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t pt-3">
        <p className="text-[11px] text-slate-400">Note: Hero section is always shown first. Franchise, Notices, Stats, and Courses sections have dedicated pages and are managed separately.</p>
      </div>

      <button onClick={() => onSave(order)} className="btn-primary flex items-center gap-2 w-full justify-center">
        <Save className="w-4 h-4" /> Save Section Order
      </button>
    </div>
  );
}

export function VerifyWidgetEditor({ homepage, onSave }) {
  const vw = homepage.verifyWidget || { show: true, badge: 'Online Verification', title: 'Verify Student Certificate', subtitle: '', placeholder: '', buttonText: 'Verify Now' };
  const [show, setShow] = useState(vw.show !== false);
  const [badge, setBadge] = useState(vw.badge || 'Online Verification');
  const [title, setTitle] = useState(vw.title || 'Verify Student Certificate');
  const [subtitle, setSubtitle] = useState(vw.subtitle || '');
  const [placeholder, setPlaceholder] = useState(vw.placeholder || '');
  const [buttonText, setButtonText] = useState(vw.buttonText || 'Verify Now');

  useEffect(() => {
    const u = homepage.verifyWidget || {};
    setShow(u.show !== false);
    setBadge(u.badge || 'Online Verification');
    setTitle(u.title || 'Verify Student Certificate');
    setSubtitle(u.subtitle || '');
    setPlaceholder(u.placeholder || '');
    setButtonText(u.buttonText || 'Verify Now');
  }, [homepage]);

  return (
    <div className="card space-y-4">
      <h3 className="font-bold text-lg mb-2 text-slate-800 border-b pb-2">Certificate Verification Widget</h3>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="showVerify" checked={show} onChange={(e) => setShow(e.target.checked)} className="rounded text-primary-600 focus:ring-primary-500" />
        <label htmlFor="showVerify" className="text-sm font-semibold text-slate-700">Display Verify Widget on Homepage</label>
      </div>
      <Field label="Badge Text"><input type="text" value={badge} onChange={(e) => setBadge(e.target.value)} className="input-field" placeholder="Online Verification" /></Field>
      <Field label="Title"><input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" placeholder="Verify Student Certificate" /></Field>
      <Field label="Subtitle / Description"><textarea rows="2" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="input-field" placeholder="Check authenticity, institute name, grade, and passing year online..." /></Field>
      <Field label="Input Placeholder"><input type="text" value={placeholder} onChange={(e) => setPlaceholder(e.target.value)} className="input-field" placeholder="Enter Certificate Code (e.g. CERT-00123)" /></Field>
      <Field label="Button Text"><input type="text" value={buttonText} onChange={(e) => setButtonText(e.target.value)} className="input-field" placeholder="Verify Now" /></Field>
      <button onClick={() => onSave({ show, badge, title, subtitle, placeholder, buttonText })} className="btn-primary flex items-center gap-2"><Save className="w-4 h-4" /> Save Widget</button>
    </div>
  );
}

export function CategoriesEditor({ homepage, onSave }) {
  const cats = homepage.categories || { show: true, items: [] };
  const [show, setShow] = useState(cats.show !== false);
  const [items, setItems] = useState(cats.items || []);

  useEffect(() => {
    const u = homepage.categories || {};
    setShow(u.show !== false);
    setItems(u.items || []);
  }, [homepage]);

  const iconOptions = [
    { value: 'monitor', label: 'Monitor (Computer)' },
    { value: 'heart', label: 'Heart (Healthcare)' },
    { value: 'trending', label: 'Trending (Accounting)' },
    { value: 'sparkles', label: 'Sparkles (Design)' },
    { value: 'briefcase', label: 'Briefcase (Business)' },
    { value: 'award', label: 'Award (Certificate)' },
    { value: 'book', label: 'Book (Education)' },
    { value: 'users', label: 'Users (Community)' },
    { value: 'building', label: 'Building (Institute)' },
    { value: 'target', label: 'Target (Goals)' },
  ];

  const addItem = () => {
    setItems([...items, { label: '', icon: 'book', link: '/courses', color: '#2563eb' }]);
  };

  const updateItem = (i, field, value) => {
    const updated = [...items];
    updated[i] = { ...updated[i], [field]: value };
    setItems(updated);
  };

  const removeItem = (i) => {
    setItems(items.filter((_, idx) => idx !== i));
  };

  const moveItem = (i, dir) => {
    if (dir === 'up' && i > 0) {
      const updated = [...items];
      [updated[i], updated[i - 1]] = [updated[i - 1], updated[i]];
      setItems(updated);
    } else if (dir === 'down' && i < items.length - 1) {
      const updated = [...items];
      [updated[i], updated[i + 1]] = [updated[i + 1], updated[i]];
      setItems(updated);
    }
  };

  return (
    <div className="card space-y-4">
      <h3 className="font-bold text-lg mb-2 text-slate-800 border-b pb-2">Category Strip</h3>
      <p className="text-xs text-slate-500">Quick-access category links shown below the hero section.</p>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="showCats" checked={show} onChange={(e) => setShow(e.target.checked)} className="rounded text-primary-600 focus:ring-primary-500" />
        <label htmlFor="showCats" className="text-sm font-semibold text-slate-700">Display Category Strip</label>
      </div>

      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-400 w-6 text-center">{i + 1}</span>
              <input type="text" value={item.label} onChange={(e) => updateItem(i, 'label', e.target.value)} className="input-field text-sm flex-1" placeholder="Category label (e.g. Computer & Software)" />
              <button onClick={() => moveItem(i, 'up')} disabled={i === 0} className={`p-1.5 rounded-lg border ${i === 0 ? 'text-slate-200 cursor-not-allowed' : 'text-slate-600 hover:bg-white cursor-pointer'}`}>
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => moveItem(i, 'down')} disabled={i === items.length - 1} className={`p-1.5 rounded-lg border ${i === items.length - 1 ? 'text-slate-200 cursor-not-allowed' : 'text-slate-600 hover:bg-white cursor-pointer'}`}>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => removeItem(i)} className="p-1.5 rounded-lg border text-rose-500 hover:bg-rose-50 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pl-8">
              <select value={item.icon} onChange={(e) => updateItem(i, 'icon', e.target.value)} className="input-field text-xs">
                {iconOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
              <input type="text" value={item.link} onChange={(e) => updateItem(i, 'link', e.target.value)} className="input-field text-xs" placeholder="/courses" />
              <div className="flex items-center gap-2">
                <input type="color" value={item.color} onChange={(e) => updateItem(i, 'color', e.target.value)} className="w-8 h-8 border rounded cursor-pointer" />
                <input type="text" value={item.color} onChange={(e) => updateItem(i, 'color', e.target.value)} className="input-field text-xs flex-1" placeholder="#2563eb" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button onClick={addItem} className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
        <Plus className="w-3.5 h-3.5" /> Add Category
      </button>

      <button onClick={() => onSave({ show, items })} className="btn-primary flex items-center gap-2">
        <Save className="w-4 h-4" /> Save Categories
      </button>
    </div>
  );
}

export function CertificateTemplateEditor({ homepage, onSave }) {
  const tpl = homepage.certificateTemplate || {};
  const [data, setData] = useState({
    backgroundUrl: tpl.backgroundUrl || '',
    orgLogoUrl: tpl.orgLogoUrl || '',
    logoWidth: tpl.logoWidth || 120,
    logoHeight: tpl.logoHeight || 120,
    logoPosition: tpl.logoPosition || 'center',
    primaryColor: tpl.primaryColor || '#1e40af',
    secondaryColor: tpl.secondaryColor || '#0f172a',
    accentColor: tpl.accentColor || '#ca8a04',
    titleText: tpl.titleText || 'Certificate of Completion',
    titleFontSize: tpl.titleFontSize || 32,
    titleColor: tpl.titleColor || '#1e40af',
    bodyFontSize: tpl.bodyFontSize || 16,
    bodyColor: tpl.bodyColor || '#1e293b',
    studentNameFontSize: tpl.studentNameFontSize || 28,
    studentNameColor: tpl.studentNameColor || '#0f172a',
    borderColor: tpl.borderColor || '#ca8a04',
    borderWidth: tpl.borderWidth || 3,
    showWatermark: tpl.showWatermark !== false,
    watermarkText: tpl.watermarkText || '',
    showSignature: tpl.showSignature !== false,
    signatureLabel: tpl.signatureLabel || 'Authorized Signatory',
    showDate: tpl.showDate !== false,
    showGrade: tpl.showGrade !== false,
    showVerificationCode: tpl.showVerificationCode !== false,
    footerText: tpl.footerText || 'This certificate can be verified online at our official website',
  });
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const { showSuccess, showError } = useToast();

  const handleBgUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploadingBg(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      setData(prev => ({ ...prev, backgroundUrl: res.data.imageUrl }));
      showSuccess('Background uploaded');
    } catch (err) {
      showError(getUploadErrorMessage(err));
    } finally {
      setUploadingBg(false);
      e.target.value = '';
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateFileSize(file, showError)) { e.target.value = ''; return; }
    setUploadingLogo(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      setData(prev => ({ ...prev, orgLogoUrl: res.data.imageUrl }));
      showSuccess('Logo uploaded');
    } catch (err) {
      showError(getUploadErrorMessage(err));
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const numField = (key, label, min, max) => (
    <Field label={label}>
      <input type="number" min={min} max={max} value={data[key]} onChange={(e) => setData({ ...data, [key]: +e.target.value })} className="input-field" />
    </Field>
  );

  const colorField = (key, label) => (
    <Field label={label}>
      <div className="flex gap-2 items-center">
        <input type="color" value={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.value })} className="w-10 h-10 rounded border cursor-pointer" />
        <input type="text" value={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.value })} className="input-field flex-1" />
      </div>
    </Field>
  );

  const toggleField = (key, label) => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.checked })} /> {label}
    </label>
  );

  return (
    <div className="card space-y-5">
      <div>
        <h3 className="font-semibold text-base">Certificate Template Design</h3>
        <p className="text-xs text-slate-500">Customize how certificates look when issued to students</p>
      </div>

      {/* Background & Logo */}
      <div className="border-t pt-4 space-y-3">
        <h4 className="text-sm font-bold text-slate-700">Background & Logo</h4>
        <Field label="Background Image URL (optional)">
          <div className="flex gap-2 items-center">
            <input type="text" placeholder="Background image URL or upload" value={data.backgroundUrl} onChange={(e) => setData({ ...data, backgroundUrl: e.target.value })} className="input-field flex-1" />
            <label className="btn-secondary flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <Upload className="w-4 h-4" /> {uploadingBg ? 'Uploading...' : 'Upload BG'}
              <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} disabled={uploadingBg} />
            </label>
          </div>
        </Field>
        {data.backgroundUrl && <img src={data.backgroundUrl} alt="bg preview" className="w-full h-32 object-cover rounded-lg border" />}

        <Field label="Organization Logo URL (optional, overrides default logo on certificate)">
          <div className="flex gap-2 items-center">
            <input type="text" placeholder="Logo URL or upload" value={data.orgLogoUrl} onChange={(e) => setData({ ...data, orgLogoUrl: e.target.value })} className="input-field flex-1" />
            <label className="btn-secondary flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <Upload className="w-4 h-4" /> {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={uploadingLogo} />
            </label>
          </div>
        </Field>
        {data.orgLogoUrl && <img src={data.orgLogoUrl} alt="logo preview" className="w-20 h-20 object-contain rounded border" />}

        <div className="grid grid-cols-3 gap-3">
          {numField('logoWidth', 'Logo Width (px)', 40, 300)}
          {numField('logoHeight', 'Logo Height (px)', 40, 300)}
          <Field label="Logo Position">
            <select value={data.logoPosition} onChange={(e) => setData({ ...data, logoPosition: e.target.value })} className="input-field">
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </Field>
        </div>
      </div>

      {/* Colors */}
      <div className="border-t pt-4 space-y-3">
        <h4 className="text-sm font-bold text-slate-700">Colors</h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {colorField('primaryColor', 'Primary Color')}
          {colorField('secondaryColor', 'Secondary Color')}
          {colorField('accentColor', 'Accent Color')}
          {colorField('titleColor', 'Title Color')}
          {colorField('studentNameColor', 'Student Name Color')}
          {colorField('bodyColor', 'Body Text Color')}
          {colorField('borderColor', 'Border Color')}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {numField('borderWidth', 'Border Width (px)', 0, 10)}
        </div>
      </div>

      {/* Text Content */}
      <div className="border-t pt-4 space-y-3">
        <h4 className="text-sm font-bold text-slate-700">Text Content</h4>
        <Field label="Certificate Title"><input type="text" value={data.titleText} onChange={(e) => setData({ ...data, titleText: e.target.value })} className="input-field" /></Field>
        <Field label="Footer Text"><input type="text" value={data.footerText} onChange={(e) => setData({ ...data, footerText: e.target.value })} className="input-field" /></Field>
        <Field label="Watermark Text (optional)"><input type="text" placeholder="e.g. ORG NAME" value={data.watermarkText} onChange={(e) => setData({ ...data, watermarkText: e.target.value })} className="input-field" /></Field>
        <Field label="Signature Label"><input type="text" value={data.signatureLabel} onChange={(e) => setData({ ...data, signatureLabel: e.target.value })} className="input-field" /></Field>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {numField('titleFontSize', 'Title Size', 16, 60)}
          {numField('studentNameFontSize', 'Student Name Size', 16, 50)}
          {numField('bodyFontSize', 'Body Size', 10, 30)}
        </div>
      </div>

      {/* Display Toggles */}
      <div className="border-t pt-4 space-y-2">
        <h4 className="text-sm font-bold text-slate-700">Display Options</h4>
        <div className="grid grid-cols-2 gap-2">
          {toggleField('showWatermark', 'Show Watermark')}
          {toggleField('showSignature', 'Show Signature Line')}
          {toggleField('showDate', 'Show Issue Date')}
          {toggleField('showGrade', 'Show Grade')}
          {toggleField('showVerificationCode', 'Show Verification Code')}
        </div>
      </div>

      {/* Live Preview */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-bold text-slate-700 mb-2">Live Preview</h4>
        <div className="relative w-full max-w-2xl mx-auto bg-white rounded-lg overflow-hidden shadow-lg" style={{ border: `${data.borderWidth}px solid ${data.borderColor}`, aspectRatio: '1.414 / 1' }}>
          {data.backgroundUrl && (
            <img src={data.backgroundUrl} alt="bg" className="absolute inset-0 w-full h-full object-cover opacity-20" />
          )}
          {data.showWatermark && data.watermarkText && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-6xl font-black opacity-5" style={{ color: data.primaryColor, transform: 'rotate(-30deg)' }}>{data.watermarkText}</span>
            </div>
          )}
          <div className="relative z-10 flex flex-col items-center justify-center h-full p-6 text-center">
            {data.orgLogoUrl && (
              <img src={data.orgLogoUrl} alt="logo" style={{ width: data.logoWidth, height: data.logoHeight }} className="object-contain mb-2" />
            )}
            <h2 style={{ fontSize: data.titleFontSize, color: data.titleColor }} className="font-black mb-1">{data.titleText}</h2>
            <p style={{ fontSize: data.bodyFontSize, color: data.bodyColor }} className="mb-2">This is to certify that</p>
            <p style={{ fontSize: data.studentNameFontSize, color: data.studentNameColor }} className="font-bold mb-2">Student Name</p>
            <p style={{ fontSize: data.bodyFontSize, color: data.bodyColor }} className="mb-2">has successfully completed the course</p>
            <p style={{ fontSize: data.bodyFontSize + 2, color: data.primaryColor }} className="font-bold mb-3">Course Name</p>
            <div className="flex justify-between w-full max-w-md mt-auto">
              <div className="text-left">
                {data.showDate && <p style={{ fontSize: 12, color: data.bodyColor }}>Date: {new Date().toLocaleDateString()}</p>}
                {data.showGrade && <p style={{ fontSize: 12, color: data.bodyColor }}>Grade: A</p>}
              </div>
              {data.showVerificationCode && (
                <p style={{ fontSize: 10, color: data.bodyColor }} className="text-right">Code: ABC12345</p>
              )}
            </div>
            {data.showSignature && (
              <div className="mt-3">
                <div style={{ borderTop: `1px solid ${data.secondaryColor}`, width: 150 }}></div>
                <p style={{ fontSize: 10, color: data.bodyColor }} className="mt-1">{data.signatureLabel}</p>
              </div>
            )}
            <p style={{ fontSize: 9, color: data.bodyColor }} className="mt-2 opacity-60">{data.footerText}</p>
          </div>
        </div>
      </div>

      <button onClick={() => onSave(data)} className="btn-primary flex items-center gap-2 w-full justify-center py-3">
        <Save className="w-4 h-4" /> Save Certificate Template
      </button>
    </div>
  );
}

export function DisclaimerEditor({ homepage, onSave }) {
  const [data, setData] = useState(() => {
    const d = homepage?.disclaimer || {};
    return {
      show: d.show !== false,
      title: d.title || 'Disclaimer & Legal Notice',
      linkTitle: d.linkTitle || 'Disclaimer & Legal',
      subtitle: d.subtitle || 'Important disclosures regarding our educational guidance, allied health consultations, and financial training modules.',
      lastUpdated: d.lastUpdated || 'September 2026',
      stockMarket: {
        title: d.stockMarket?.title || 'Disclaimer for Stock Market Training',
        badge: d.stockMarket?.badge || 'SEBI & Investment Risk Notice',
        content: d.stockMarket?.content || 'Disclaimer: The content shared here is strictly for educational, informational, and analytical purposes only and does not constitute financial advice, an endorsement, or a recommendation to buy or sell any securities. Investments in securities markets are subject to market risks; read all related documents carefully before investing. We are not a SEBI-registered Investment Adviser (IA) or Research Analyst (RA). Viewers must consult a certified financial professional before making any investment decisions.',
      },
      educationalConsultant: {
        title: d.educationalConsultant?.title || 'Educational Consultant Disclaimer for Lili Organisation',
        badge: d.educationalConsultant?.badge || 'Educational & Healthcare Consulting Notice',
        organizationName: d.educationalConsultant?.organizationName || 'Lili Organisation',
        sections: (d.educationalConsultant?.sections && d.educationalConsultant.sections.length > 0)
          ? d.educationalConsultant.sections
          : [
            {
              number: '1',
              title: 'General Information Only',
              content: 'The information, guidance, and recommendations provided by Lili Organisation regarding allied health courses, institutions, and career paths are for educational and informational purposes only. While we strive to keep all details accurate and up to date, academic programs, admission requirements, and course availability can change frequently and without notice.',
            },
            {
              number: '2',
              title: 'No Guarantee of Admission or Outcomes',
              content: 'Enlisting the consulting services of Lili Organisation does not guarantee admission into any specific college, university, or allied health program. Final admission decisions rest entirely with the respective educational institutions. Furthermore, we do not guarantee employment, salary levels, or specific career outcomes upon graduation.',
            },
            {
              number: '3',
              title: 'Licensing, Accreditation, and Certification Standards',
              content: 'Allied health professions are heavily regulated. Lili Organisation provides general advice regarding common industry pathways. However, it is the sole responsibility of the student to independently verify that their chosen program maintains the proper institutional accreditation and meets the specific state, national, or regional licensing and certification requirements for their intended place of practice.',
            },
            {
              number: '4',
              title: 'External Links and Third-Party Entities',
              content: 'Our services, materials, or website may reference third-party universities, clinical sites, or professional testing bodies. Lili Organisation does not endorse, control, or assume liability for the policies, tuition rates, curriculum changes, or actions of these independent institutions.',
            },
            {
              number: '5',
              title: 'Limitation of Liability',
              content: 'By using our consulting services, you agree that Lili Organisation is not legally or financially liable for any academic, professional, or financial decisions you make based on our advice. Students are strongly encouraged to verify all tuition costs, clinical placement requirements, and prerequisite courses directly with the institution\'s official admissions office before enrolling.',
            },
          ],
      },
      footerNotice: d.footerNotice || 'Please ensure you thoroughly review all institution guidelines, government accreditation records, and fee structures before confirming admissions or investments.',
    };
  });

  const handleSectionChange = (idx, field, value) => {
    const updated = [...(data.educationalConsultant.sections || [])];
    updated[idx] = { ...updated[idx], [field]: value };
    setData({
      ...data,
      educationalConsultant: {
        ...data.educationalConsultant,
        sections: updated,
      },
    });
  };

  const handleAddSection = () => {
    const updated = [...(data.educationalConsultant.sections || [])];
    const nextNum = updated.length + 1;
    updated.push({
      number: String(nextNum),
      title: 'New Section Title',
      content: 'Enter section disclaimer details here...',
    });
    setData({
      ...data,
      educationalConsultant: {
        ...data.educationalConsultant,
        sections: updated,
      },
    });
  };

  const handleRemoveSection = (idx) => {
    const updated = [...(data.educationalConsultant.sections || [])];
    updated.splice(idx, 1);
    setData({
      ...data,
      educationalConsultant: {
        ...data.educationalConsultant,
        sections: updated,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-800">Page Header & Navigation Headings</h3>
            <p className="text-xs text-slate-500">Edit the main page title (H1), footer link label, and introductory descriptions.</p>
          </div>
          <a
            href="/disclaimer"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-primary-600 hover:text-primary-700 underline"
          >
            Preview Live Page ↗
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Disclaimer Page Main Heading (H1)">
            <input
              type="text"
              value={data.title}
              onChange={(e) => setData({ ...data, title: e.target.value })}
              className="input-field font-bold text-slate-800"
              placeholder="e.g. Disclaimer & Legal Notice"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Displayed as main banner heading on /disclaimer</span>
          </Field>
          <Field label="Footer Link Text (Heading)">
            <input
              type="text"
              value={data.linkTitle || ''}
              onChange={(e) => setData({ ...data, linkTitle: e.target.value })}
              className="input-field font-medium"
              placeholder="e.g. Disclaimer & Legal"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Text displayed in website footer Quick Links</span>
          </Field>
          <Field label="Last Updated Label">
            <input
              type="text"
              value={data.lastUpdated}
              onChange={(e) => setData({ ...data, lastUpdated: e.target.value })}
              className="input-field"
              placeholder="e.g. September 2026"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Notice date badge displayed below the heading</span>
          </Field>
        </div>

        <Field label="Subtitle / Intro Text">
          <textarea
            rows="2"
            value={data.subtitle}
            onChange={(e) => setData({ ...data, subtitle: e.target.value })}
            className="input-field"
            placeholder="Introduction description..."
          />
        </Field>
      </div>

      {/* Stock Market Training Disclaimer */}
      <div className="bg-white rounded-2xl p-6 border border-amber-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-amber-100">
          <div>
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold uppercase tracking-wider mb-1">
              Financial & Trading Disclaimers
            </div>
            <h3 className="text-base font-bold text-slate-800">1. Stock Market Training Disclaimer</h3>
            <p className="text-xs text-slate-500">SEBI non-registration disclosure and financial market risk statement.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Stock Market Disclaimer Heading">
            <input
              type="text"
              value={data.stockMarket.title}
              onChange={(e) => setData({
                ...data,
                stockMarket: { ...data.stockMarket, title: e.target.value }
              })}
              className="input-field font-bold text-slate-800"
              placeholder="e.g. Disclaimer for Stock Market Training"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Title heading for this disclaimer section</span>
          </Field>
          <Field label="Badge / Category Tag">
            <input
              type="text"
              value={data.stockMarket.badge}
              onChange={(e) => setData({
                ...data,
                stockMarket: { ...data.stockMarket, badge: e.target.value }
              })}
              className="input-field"
            />
          </Field>
        </div>

        <Field label="Disclaimer Statement">
          <textarea
            rows="5"
            value={data.stockMarket.content}
            onChange={(e) => setData({
              ...data,
              stockMarket: { ...data.stockMarket, content: e.target.value }
            })}
            className="input-field font-sans text-sm leading-relaxed"
            placeholder="Enter the complete stock market disclaimer text..."
          />
        </Field>
      </div>

      {/* Educational Consultant Disclaimer */}
      <div className="bg-white rounded-2xl p-6 border border-indigo-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-indigo-100">
          <div>
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold uppercase tracking-wider mb-1">
              Consulting & Academic Disclaimers
            </div>
            <h3 className="text-base font-bold text-slate-800">2. Educational Consultant Disclaimer (Lili Organisation)</h3>
            <p className="text-xs text-slate-500">Allied health guidance, admission guarantees, accreditation and liabilities.</p>
          </div>
          <button
            type="button"
            onClick={handleAddSection}
            className="btn-secondary text-xs flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" /> Add New Point
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Educational Consultant Disclaimer Heading">
            <input
              type="text"
              value={data.educationalConsultant.title}
              onChange={(e) => setData({
                ...data,
                educationalConsultant: { ...data.educationalConsultant, title: e.target.value }
              })}
              className="input-field font-bold text-slate-800"
              placeholder="e.g. Educational Consultant Disclaimer for Lili Organisation"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Title heading for this disclaimer section</span>
          </Field>
          <Field label="Organization / Consultant Entity Name">
            <input
              type="text"
              value={data.educationalConsultant.organizationName}
              onChange={(e) => setData({
                ...data,
                educationalConsultant: { ...data.educationalConsultant, organizationName: e.target.value }
              })}
              className="input-field"
            />
          </Field>
        </div>

        {/* Structured Points */}
        <div className="space-y-4 pt-2">
          {data.educationalConsultant.sections?.map((sec, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-indigo-650 uppercase tracking-wider">
                  Point #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveSection(idx)}
                  className="text-xs text-rose-500 hover:text-rose-700 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-1">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Number / Index</label>
                  <input
                    type="text"
                    value={sec.number || `${idx + 1}`}
                    onChange={(e) => handleSectionChange(idx, 'number', e.target.value)}
                    className="input-field text-sm"
                    placeholder="e.g. 1"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Point Heading</label>
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => handleSectionChange(idx, 'title', e.target.value)}
                    className="input-field text-sm font-semibold"
                    placeholder="e.g. General Information Only"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Point Body / Details</label>
                <textarea
                  rows="3"
                  value={sec.content}
                  onChange={(e) => handleSectionChange(idx, 'content', e.target.value)}
                  className="input-field text-sm leading-relaxed"
                  placeholder="Enter details for this disclaimer section..."
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Summary Notice */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-800">Footer Legal Advisory Note</h3>
        <Field label="Advisory Callout Text">
          <textarea
            rows="2"
            value={data.footerNotice}
            onChange={(e) => setData({ ...data, footerNotice: e.target.value })}
            className="input-field text-sm"
            placeholder="Important reminder notice for candidates..."
          />
        </Field>
      </div>

      {/* Save Action */}
      <div className="sticky bottom-4 z-20">
        <button
          type="button"
          onClick={() => onSave(data)}
          className="btn-primary flex items-center justify-center gap-2 w-full py-3.5 text-base font-bold shadow-lg"
        >
          <Save className="w-5 h-5" /> Save Disclaimer Changes
        </button>
      </div>
    </div>
  );
}
