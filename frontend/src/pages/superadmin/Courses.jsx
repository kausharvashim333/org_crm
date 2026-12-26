import { useState, useEffect } from 'react';
import { getCourses, createStandardCourse, updateCourse, approveCourse, deleteCourse, reorderCourses, getAllCourseCategories, createCourseCategory, updateCourseCategory, deleteCourseCategory, uploadOrgImage, getCenterTypes, createCenterType, renameCenterType, deleteCenterType } from '../../api';
import { UNITS, getUnitBySlug } from '../../config/units';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import { Table, TableRow, TableCell } from '../../components/Table';
import ChapterManagerModal from '../../components/ChapterManagerModal';
import AIDescriptionModal from '../../components/AIDescriptionModal';
import { Plus, Check, X, Trash2, BookOpen, Video, Edit, FileText, Sparkles, ChevronUp, ChevronDown, Clock, Tag, Settings2, Image as ImageIcon, Upload, Star, ListOrdered, Layers, CheckCircle2, AlertCircle, HelpCircle, Users } from 'lucide-react';

const initialCourseState = {
  name: '',
  code: '',
  description: '',
  freeDescription: '',
  paidDescription: '',
  duration: '',
  durationMonths: '',
  totalHours: '',
  fee: '',
  monthlyFee: '',
  feeDisplayType: 'full',
  feeNote: '',
  availableToPartners: true,
  organizationFee: '',
  studentFee: '',
  certificateFee: '',
  registrationFee: '',
  originalPrice: '',
  salePrice: '',
  isFree: false,
  category: '',
  centerType: 'All',
  image: '',
  level: 'Beginner to Advanced',
  language: 'Hindi / Hinglish',
  badge: 'Govt Certified',
  highlights: [],
  whatYouWillLearn: [],
  syllabus: [],
  requiredDocumentsList: [
    { docName: 'Passport Photo', isCompulsory: true },
    { docName: 'Aadhaar Card', isCompulsory: true },
    { docName: '10th Marksheet', isCompulsory: true },
  ],
};

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editCourse, setEditCourse] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [showChapterModal, setShowChapterModal] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [selectedCenterFilter, setSelectedCenterFilter] = useState('All');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('All');
  const [categories, setCategories] = useState([]);
  const [showCatModal, setShowCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '', icon: 'BookOpen', color: '#2563eb', order: 0 });
  const [editCat, setEditCat] = useState(null);
  const { showSuccess, showError } = useToast();
  const [formData, setFormData] = useState(initialCourseState);
  const [newDocName, setNewDocName] = useState('');
  const [newDocCompulsory, setNewDocCompulsory] = useState(true);
  const [newDocType, setNewDocType] = useState('document');
  const [modalTab, setModalTab] = useState('basic');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newHighlight, setNewHighlight] = useState('');
  const [centerTypes, setCenterTypes] = useState([]);
  const [showCTModal, setShowCTModal] = useState(false);
  const [ctForm, setCtForm] = useState({ name: '' });
  const [editCT, setEditCT] = useState(null);
  const [renameCTName, setRenameCTName] = useState('');

  // Syllabus & Outcomes Local Inputs
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newModuleDuration, setNewModuleDuration] = useState('');
  const [newModuleDesc, setNewModuleDesc] = useState('');
  const [newModuleTopicsText, setNewModuleTopicsText] = useState('');
  const [newLearnItem, setNewLearnItem] = useState('');

  const load = () => {
    getCourses().then(res => { setCourses(res.data.courses); setLoading(false); }).catch(() => setLoading(false));
  };

  const loadCategories = () => {
    getAllCourseCategories().then(res => { setCategories(res.data.categories || []); }).catch(() => {});
  };

  const loadCenterTypes = () => {
    getCenterTypes().then(res => { setCenterTypes(res.data.centerTypes || []); }).catch(() => {});
  };

  useEffect(() => { load(); loadCategories(); loadCenterTypes(); }, []);

  const handleOpenAdd = () => {
    setEditCourse(null);
    setFormData(initialCourseState);
    setModalTab('basic');
    setShowAdd(true);
  };

  const handleEdit = (c) => {
    setEditCourse(c);
    setModalTab('basic');
    let docs = [];
    if (Array.isArray(c.requiredDocuments) && c.requiredDocuments.length > 0) {
      docs = c.requiredDocuments.map(d => {
        if (typeof d === 'string') return { docName: d, isCompulsory: true, docType: 'document' };
        return {
          docName: d.docName || 'Document',
          isCompulsory: d.isCompulsory !== false,
          docType: d.docType || 'document',
        };
      });
    } else {
      docs = initialCourseState.requiredDocumentsList;
    }

    setFormData({
      name: c.name,
      code: c.code || '',
      description: c.description || '',
      freeDescription: c.freeDescription || '',
      paidDescription: c.paidDescription || '',
      duration: c.duration || '',
      durationMonths: c.durationMonths ? String(c.durationMonths) : '',
      totalHours: c.totalHours ? String(c.totalHours) : '',
      fee: c.studentFee || c.fee ? String(c.studentFee || c.fee) : '',
      monthlyFee: c.monthlyFee ? String(c.monthlyFee) : '',
      feeDisplayType: c.feeDisplayType || 'full',
      feeNote: c.feeNote || '',
      availableToPartners: c.availableToPartners !== false,
      organizationFee: c.organizationFee ? String(c.organizationFee) : '',
      studentFee: c.studentFee || c.fee ? String(c.studentFee || c.fee) : '',
      certificateFee: c.certificateFee ? String(c.certificateFee) : '',
      registrationFee: c.registrationFee ? String(c.registrationFee) : '',
      originalPrice: c.originalPrice ? String(c.originalPrice) : '',
      salePrice: c.salePrice ? String(c.salePrice) : '',
      isFree: Boolean(c.isFree) || (Number(c.salePrice || 0) === 0 && Number(c.fee || 0) === 0),
      category: c.category || '',
      centerType: c.centerType || 'All',
      image: c.image || '',
      level: c.level || 'Beginner to Advanced',
      language: c.language || 'Hindi / Hinglish',
      badge: c.badge || 'Govt Certified',
      highlights: c.highlights || [],
      whatYouWillLearn: Array.isArray(c.whatYouWillLearn) ? c.whatYouWillLearn : [],
      syllabus: Array.isArray(c.syllabus) ? c.syllabus : [],
      requiredDocumentsList: docs,
    });
    setShowAdd(true);
  };

  const addDocumentItem = () => {
    if (!newDocName.trim()) return;
    setFormData(prev => ({
      ...prev,
      requiredDocumentsList: [
        ...prev.requiredDocumentsList,
        { docName: newDocName.trim(), isCompulsory: newDocCompulsory, docType: newDocType }
      ]
    }));
    setNewDocName('');
    setNewDocCompulsory(true);
    setNewDocType('document');
  };

  const removeDocumentItem = (index) => {
    setFormData(prev => ({
      ...prev,
      requiredDocumentsList: prev.requiredDocumentsList.filter((_, i) => i !== index)
    }));
  };

  const toggleDocumentCompulsory = (index) => {
    setFormData(prev => {
      const updated = [...prev.requiredDocumentsList];
      updated[index].isCompulsory = !updated[index].isCompulsory;
      return { ...prev, requiredDocumentsList: updated };
    });
  };

  const updateDocumentType = (index, newType) => {
    setFormData(prev => {
      const updated = [...prev.requiredDocumentsList];
      updated[index].docType = newType;
      return { ...prev, requiredDocumentsList: updated };
    });
  };

  const moveDocumentItem = (index, direction) => {
    setFormData(prev => {
      const updated = [...prev.requiredDocumentsList];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= updated.length) return prev;

      const temp = updated[index];
      updated[index] = updated[targetIndex];
      updated[targetIndex] = temp;

      return { ...prev, requiredDocumentsList: updated };
    });
  };

  // Syllabus & Outcome Helpers
  const handleAddModule = () => {
    if (!newModuleTitle.trim()) return;
    const topicsArray = newModuleTopicsText
      .split(/[\n,]+/)
      .map(t => t.trim())
      .filter(Boolean);

    setFormData(prev => ({
      ...prev,
      syllabus: [
        ...(prev.syllabus || []),
        {
          module: newModuleTitle.trim(),
          durationHours: newModuleDuration.trim(),
          description: newModuleDesc.trim(),
          topics: topicsArray,
        }
      ]
    }));
    setNewModuleTitle('');
    setNewModuleDuration('');
    setNewModuleDesc('');
    setNewModuleTopicsText('');
  };

  const handleRemoveModule = (index) => {
    setFormData(prev => ({
      ...prev,
      syllabus: (prev.syllabus || []).filter((_, i) => i !== index)
    }));
  };

  const handleRemoveTopic = (modIdx, topicIdx) => {
    setFormData(prev => {
      const updatedSyllabus = [...(prev.syllabus || [])];
      const targetMod = { ...updatedSyllabus[modIdx] };
      targetMod.topics = targetMod.topics.filter((_, i) => i !== topicIdx);
      updatedSyllabus[modIdx] = targetMod;
      return { ...prev, syllabus: updatedSyllabus };
    });
  };

  const handleAddLearnItem = () => {
    if (!newLearnItem.trim()) return;
    setFormData(prev => ({
      ...prev,
      whatYouWillLearn: [...(prev.whatYouWillLearn || []), newLearnItem.trim()]
    }));
    setNewLearnItem('');
  };

  const handleRemoveLearnItem = (index) => {
    setFormData(prev => ({
      ...prev,
      whatYouWillLearn: (prev.whatYouWillLearn || []).filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        durationMonths: +formData.durationMonths || 0,
        totalHours: +formData.totalHours || 0,
        fee: +formData.fee || 0,
        monthlyFee: +formData.monthlyFee || 0,
        organizationFee: +formData.organizationFee || 0,
        studentFee: +formData.studentFee || 0,
        certificateFee: +formData.certificateFee || 0,
        registrationFee: +formData.registrationFee || 0,
        originalPrice: +formData.originalPrice || 0,
        salePrice: +formData.salePrice || 0,
        isFree: Boolean(formData.isFree),
        highlights: (formData.highlights || []).filter(h => h.trim()),
        whatYouWillLearn: (formData.whatYouWillLearn || []).filter(w => w.trim()),
        syllabus: formData.syllabus || [],
        requiredDocuments: formData.requiredDocumentsList,
      };
      delete payload.requiredDocumentsList;

      if (editCourse) {
        await updateCourse(editCourse._id, payload);
        showSuccess('Course updated successfully');
      } else {
        await createStandardCourse(payload);
        showSuccess('Standard course created successfully');
      }
      setShowAdd(false);
      setEditCourse(null);
      setFormData(initialCourseState);
      load();
    } catch (error) {
      showError(error.response?.data?.message || 'Failed to save course');
    }
  };

  const handleApprove = async (id, status) => {
    try { await approveCourse(id, status); showSuccess(`Course ${status}`); load(); }
    catch { showError('Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this course? It will be removed from the website and course catalog.')) return;
    try { await deleteCourse(id); showSuccess('Course deleted'); load(); }
    catch (error) { showError(error.response?.data?.message || 'Failed to delete course'); }
  };

  const togglePartnerAccess = async (c) => {
    try {
      await updateCourse(c._id, { availableToPartners: !c.availableToPartners });
      showSuccess(c.availableToPartners ? 'Course hidden from partners' : 'Course made available to partners');
      load();
    } catch { showError('Failed'); }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingImage(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await uploadOrgImage(fd);
      setFormData(prev => ({ ...prev, image: res.data.imageUrl }));
      showSuccess('Course image uploaded');
    } catch { showError('Failed to upload image'); }
    finally { setUploadingImage(false); e.target.value = ''; }
  };

  const addHighlight = () => {
    if (!newHighlight.trim()) return;
    setFormData(prev => ({ ...prev, highlights: [...prev.highlights, newHighlight.trim()] }));
    setNewHighlight('');
  };

  const removeHighlight = (idx) => {
    setFormData(prev => ({ ...prev, highlights: prev.highlights.filter((_, i) => i !== idx) }));
  };

  const filterCoursesList = (list) =>
    list.filter((c) => {
      const centerOk =
        selectedCenterFilter === 'All' ||
        c.centerType === selectedCenterFilter ||
        c.centerType === 'All' ||
        !c.centerType;
      const unitOk =
        selectedUnitFilter === 'All'
          ? true
          : selectedUnitFilter === 'main'
            ? !c.unitScope
            : c.unitScope === selectedUnitFilter;
      return centerOk && unitOk;
    });

  const handleReorder = async (index, direction) => {
    const visibleCourses = filterCoursesList(courses);
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= visibleCourses.length) return;
    const reordered = [...visibleCourses];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    const orderedIds = reordered.map(c => c._id);
    try {
      await reorderCourses(orderedIds);
      load();
    } catch { showError('Failed to reorder'); }
  };

  const handleCatSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editCat) {
        await updateCourseCategory(editCat._id, catForm);
        showSuccess('Category updated');
      } else {
        await createCourseCategory(catForm);
        showSuccess('Category created');
      }
      setShowCatModal(false);
      setEditCat(null);
      setCatForm({ name: '', description: '', icon: 'BookOpen', color: '#2563eb', order: 0 });
      loadCategories();
    } catch (error) {
      showError(error.response?.data?.message || 'Failed to save category');
    }
  };

  const handleCatDelete = async (id) => {
    if (!confirm('Delete this category? Courses using it will keep their text value.')) return;
    try { await deleteCourseCategory(id); showSuccess('Category deleted'); loadCategories(); }
    catch { showError('Failed'); }
  };

  const handleCatEdit = (cat) => {
    setEditCat(cat);
    setCatForm({ name: cat.name, description: cat.description || '', icon: cat.icon || 'BookOpen', color: cat.color || '#2563eb', order: cat.order || 0 });
    setShowCatModal(true);
  };

  const handleCTSubmit = async (e) => {
    e.preventDefault();
    if (!ctForm.name.trim()) return;
    try {
      await createCenterType({ name: ctForm.name.trim() });
      showSuccess('Center type added');
      setCtForm({ name: '' });
      loadCenterTypes();
    } catch { showError('Failed to add center type'); }
  };

  const handleCTRename = async (id) => {
    if (!renameCTName.trim()) return;
    try {
      await renameCenterType(id, renameCTName.trim());
      showSuccess('Center type renamed — all courses updated');
      setEditCT(null);
      setRenameCTName('');
      loadCenterTypes();
      load();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to rename');
    }
  };

  const handleCTDelete = async (id) => {
    if (!confirm('Delete this center type? Make sure no courses are using it.')) return;
    try {
      await deleteCenterType(id);
      showSuccess('Center type deleted');
      loadCenterTypes();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Courses & Document Requirements</h1>
          <p className="text-gray-500">Manage standard courses, center-type verticals, video lessons, and required upload documents</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedUnitFilter}
            onChange={(e) => setSelectedUnitFilter(e.target.value)}
            className="input-field py-2 text-xs font-bold text-slate-800 border-slate-200 bg-white"
          >
            <option value="All">All Units / Sources</option>
            <option value="main">Main Organization / Standard</option>
            {UNITS.map((u) => (
              <option key={u.slug} value={u.slug}>{u.name}</option>
            ))}
          </select>
          <select
            value={selectedCenterFilter}
            onChange={(e) => setSelectedCenterFilter(e.target.value)}
            className="input-field py-2 text-xs font-bold text-indigo-900 border-indigo-200 bg-indigo-50/50"
          >
            <option value="All">Filter: All Center Types</option>
            {centerTypes.map(ct => (
              <option key={ct._id} value={ct.name}>{ct.name}</option>
            ))}
          </select>
          <button onClick={() => { setShowCTModal(true); setCtForm({ name: '' }); setEditCT(null); }} className="btn-secondary flex items-center gap-2 text-xs py-2 whitespace-nowrap">
            <Settings2 className="w-4 h-4" /> Center Types
          </button>
          <button onClick={() => { setEditCat(null); setCatForm({ name: '', description: '', icon: 'BookOpen', color: '#2563eb', order: 0 }); setShowCatModal(true); }} className="btn-secondary flex items-center gap-2 text-xs py-2 whitespace-nowrap">
            <Tag className="w-4 h-4" /> Categories
          </button>
          <button onClick={handleOpenAdd} className="btn-primary flex items-center gap-2 text-xs py-2 whitespace-nowrap">
            <Plus className="w-4 h-4" /> Add Standard Course
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? <div className="text-center py-8 text-gray-400">Loading courses...</div> : (
          <Table headers={['Course Details', 'Duration & Unit', 'Pricing Breakdown (3-Tier)', 'Enrolled Students', 'Required Documents', 'Actions & Status']}>
            {filterCoursesList(courses).map((c, idx, filteredArr) => {
              const unitMeta = c.unitScope ? getUnitBySlug(c.unitScope) : null;
              return (
              <TableRow key={c._id}>
                {/* Column 1: Course Details */}
                <TableCell>
                  <div className="flex items-start gap-3 py-1">
                    <div className="flex flex-col gap-0.5 flex-shrink-0">
                      <button
                        onClick={() => handleReorder(idx, 'up')}
                        disabled={idx === 0}
                        className="text-slate-400 hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-slate-400 p-0.5"
                        title="Move Up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleReorder(idx, 'down')}
                        disabled={idx === filteredArr.length - 1}
                        className="text-slate-400 hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-slate-400 p-0.5"
                        title="Move Down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold flex-shrink-0 mt-0.5">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-slate-900 text-sm">{c.name}</span>
                        {c.code && (
                          <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {c.code}
                          </span>
                        )}
                      </div>
                      {c.category && <p className="text-xs text-slate-500 font-medium">{c.category}</p>}
                    </div>
                  </div>
                </TableCell>

                {/* Column 2: Duration & Unit */}
                <TableCell>
                  <div className="space-y-1.5 py-1">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> {c.duration || 'Flexible'}
                    </div>
                    {unitMeta ? (
                      <span
                        className="inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border whitespace-nowrap"
                        style={{
                          backgroundColor: `${unitMeta.themeColor}14`,
                          borderColor: `${unitMeta.themeColor}35`,
                          color: unitMeta.themeColor,
                        }}
                      >
                        {unitMeta.name}
                      </span>
                    ) : (
                      <span className="inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                        {c.centerType === 'All' || !c.centerType ? '🌐 All Center Types' : c.centerType}
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Column 3: 3-Tier Pricing Breakdown */}
                <TableCell>
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1 min-w-[170px]">
                    {c.isFree ? (
                      <div className="text-center py-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                          Free Course (₹0)
                        </span>
                      </div>
                    ) : (
                      <>
                        {(c.feeDisplayType === 'monthly' || c.feeDisplayType === 'both') && (
                          <div className="flex items-center justify-between text-[11px] pb-1 border-b border-slate-200">
                            <span className="text-slate-500 font-semibold flex items-center gap-1">📅 Monthly:</span>
                            <span className="font-black text-emerald-700">₹{c.monthlyFee || 0}</span>
                          </div>
                        )}
                        {!unitMeta && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 font-semibold flex items-center gap-1">🏛️ Org Royalty:</span>
                            <span className="font-black text-indigo-700">₹{c.organizationFee || 0}</span>
                          </div>
                        )}
                        {Number(c.registrationFee || 0) > 0 && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 font-semibold">📝 Reg Fee:</span>
                            <span className="font-black text-slate-700">₹{c.registrationFee}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500 font-semibold flex items-center gap-1">📜 Cert Fee:</span>
                          <span className="font-black text-blue-700">₹{c.certificateFee || 0}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200">
                          <span className="text-slate-900 font-extrabold flex items-center gap-1">🎓 Student Price:</span>
                          <span className="font-black text-slate-900">₹{c.studentFee || c.fee || 0}</span>
                        </div>
                        {c.feeDisplayType && c.feeDisplayType !== 'full' && (
                          <div className="text-[9px] text-slate-400 font-bold pt-0.5">
                            Display: {c.feeDisplayType === 'monthly' ? 'Monthly Only' : 'Monthly + Full'}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </TableCell>

                {/* Column 4: Enrolled Students Count */}
                <TableCell>
                  <div className="py-1">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border whitespace-nowrap ${
                        (c.enrolledCount || 0) > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{c.enrolledCount || 0} Enrolled</span>
                    </span>
                  </div>
                </TableCell>

                {/* Column 4: Required Documents */}
                <TableCell>
                  <div className="flex flex-wrap gap-1 max-w-[200px]">
                    {(() => {
                      const docs = c.requiredDocuments && c.requiredDocuments.length > 0 ? c.requiredDocuments : ['Aadhaar Card', '10th Marksheet'];
                      const visibleDocs = docs.slice(0, 2);
                      const hiddenCount = docs.length - visibleDocs.length;

                      return (
                        <>
                          {visibleDocs.map((doc, idx) => {
                            const docTitle = typeof doc === 'string' ? doc : doc.docName || 'Document';
                            const isComp = typeof doc === 'string' ? true : doc.isCompulsory !== false;
                            return (
                              <span
                                key={idx}
                                title={isComp ? `${docTitle} (Compulsory)` : `${docTitle} (Optional)`}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] border ${
                                  isComp
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200/80 font-bold'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200/80 font-medium'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isComp ? 'bg-indigo-600' : 'bg-emerald-500'}`}></span>
                                <span className="truncate max-w-[85px]">{docTitle}</span>
                              </span>
                            );
                          })}
                          {hiddenCount > 0 && (
                            <span className="bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded-md text-[10px] font-bold">
                              +{hiddenCount} docs
                            </span>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </TableCell>

                {/* Column 5: Actions & Status */}
                <TableCell>
                  <div className="space-y-2 py-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`badge ${c.isStandard ? 'badge-info' : 'badge-warning'}`}>
                        {c.isStandard ? 'Standard' : 'Custom'}
                      </span>
                      <span className={`badge ${c.approvalStatus === 'approved' ? 'badge-success' : c.approvalStatus === 'pending' ? 'badge-warning' : 'badge-danger'}`}>
                        {c.approvalStatus}
                      </span>
                      {c.isStandard && (
                        <button
                          onClick={() => togglePartnerAccess(c)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all ${
                            c.availableToPartners !== false
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                          }`}
                          title={c.availableToPartners !== false ? 'Click to hide from partners' : 'Click to make available to partners'}
                        >
                          {c.availableToPartners !== false ? '✓ Partners' : '✗ Partners'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => { setSelectedCourseId(c._id); setShowChapterModal(true); }}
                        className="btn-secondary text-xs py-1 px-2 flex items-center gap-1 text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-bold"
                        title="Manage Chapters & Quiz"
                      >
                        <Video className="w-3.5 h-3.5" /> Chapters ({c.chapters?.length || 0})
                      </button>

                      <button
                        onClick={() => handleEdit(c)}
                        className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg border border-indigo-100 transition"
                        title="Edit Course"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      {c.approvalStatus === 'pending' && (
                        <>
                          <button onClick={() => handleApprove(c._id, 'approved')} className="p-1 text-green-600 hover:bg-green-50 rounded-lg"><Check className="w-4 h-4" /></button>
                          <button onClick={() => handleApprove(c._id, 'rejected')} className="p-1 text-red-600 hover:bg-red-50 rounded-lg"><X className="w-4 h-4" /></button>
                        </>
                      )}

                      <button onClick={() => handleDelete(c._id)} className="p-1 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
              );
            })}
          </Table>
        )}
      </div>

      <ChapterManagerModal
        isOpen={showChapterModal}
        onClose={() => setShowChapterModal(false)}
        courseId={selectedCourseId}
        onSaved={load}
      />

      <Modal isOpen={showAdd} onClose={() => { setShowAdd(false); setEditCourse(null); }} title={editCourse ? 'Edit Course & Curriculum Syllabus' : 'Create Course & Curriculum'} size="xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Modal Tab Headers */}
          <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-bold scrollbar-none">
            <button
              type="button"
              onClick={() => setModalTab('basic')}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 ${
                modalTab === 'basic' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>📌 1. Basic Info & Nature</span>
            </button>

            <button
              type="button"
              onClick={() => setModalTab('descriptions')}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 ${
                modalTab === 'descriptions' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>📝 2. Free & Paid Descriptions</span>
              {(formData.freeDescription || formData.paidDescription) && (
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setModalTab('syllabus')}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 ${
                modalTab === 'syllabus' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>📚 3. Syllabus & Modules</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${modalTab === 'syllabus' ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'}`}>
                {formData.syllabus?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setModalTab('pricing')}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 ${
                modalTab === 'pricing' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>💰 4. Pricing & Commercials</span>
              {formData.isFree ? (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-emerald-100 text-emerald-800">FREE</span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setModalTab('documents')}
              className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 ${
                modalTab === 'documents' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>📎 5. Documents ({formData.requiredDocumentsList?.length || 0})</span>
            </button>
          </div>

          {/* TAB 1: BASIC INFO & COURSE NATURE */}
          {modalTab === 'basic' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Free vs Paid Nature Toggle */}
              <div className="bg-gradient-to-r from-indigo-50/80 via-white to-emerald-50/80 p-4 rounded-2xl border border-slate-200 space-y-2">
                <label className="block text-xs font-black text-slate-800">
                  Course Classification & Program Nature *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isFree: false })}
                    className={`p-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-3 border text-left ${
                      !formData.isFree
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-200'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black ${!formData.isFree ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                      💳
                    </div>
                    <div>
                      <div className="font-extrabold text-sm">Certified Paid Course</div>
                      <div className={`text-[10px] ${!formData.isFree ? 'text-indigo-100' : 'text-slate-400'}`}>
                        Pro program with fees, verified certificate & placement
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isFree: true, fee: '0', studentFee: '0', salePrice: '0', monthlyFee: '0' })}
                    className={`p-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-3 border text-left ${
                      formData.isFree
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-200'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black ${formData.isFree ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-600'}`}>
                      🎁
                    </div>
                    <div>
                      <div className="font-extrabold text-sm">100% Free Foundation Course</div>
                      <div className={`text-[10px] ${formData.isFree ? 'text-emerald-100' : 'text-slate-400'}`}>
                        Zero fee enrollment, instant access in Free segment
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Course Title / Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field text-xs font-semibold"
                    placeholder="e.g. ADCA - Advanced Diploma in Computer Applications"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Course Code / Short ID</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="input-field text-xs uppercase font-mono"
                    placeholder="e.g. ADCA-101"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Center Type / Vertical *</label>
                  <select
                    value={formData.centerType || 'All'}
                    onChange={(e) => setFormData({ ...formData, centerType: e.target.value })}
                    className="input-field bg-white font-semibold text-slate-800 text-xs"
                  >
                    <option value="All">🌐 All Center Types (Global)</option>
                    {centerTypes.map(ct => (<option key={ct._id} value={ct.name}>{ct.name}</option>))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Academic Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="input-field bg-white font-semibold text-slate-800 text-xs"
                  >
                    <option value="">— Select Category —</option>
                    {categories.map(cat => (<option key={cat._id} value={cat.name}>{cat.name}</option>))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Duration Display *</label>
                  <input
                    type="text"
                    required
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="input-field text-xs"
                    placeholder="e.g. 6 Months (Daily 2 Hours)"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Months</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.durationMonths}
                      onChange={(e) => setFormData({ ...formData, durationMonths: e.target.value })}
                      className="input-field text-xs"
                      placeholder="e.g. 6"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Total Hours</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.totalHours}
                      onChange={(e) => setFormData({ ...formData, totalHours: e.target.value })}
                      className="input-field text-xs"
                      placeholder="e.g. 180"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Skill Level</label>
                  <select
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                    className="input-field text-xs bg-white"
                  >
                    <option value="Beginner to Advanced">Beginner to Advanced</option>
                    <option value="Beginner">Beginner Level</option>
                    <option value="Intermediate">Intermediate Level</option>
                    <option value="Advanced / Professional">Advanced / Professional</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Medium / Language</label>
                  <input
                    type="text"
                    value={formData.language}
                    onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                    className="input-field text-xs"
                    placeholder="e.g. Hindi / Hinglish"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setModalTab('descriptions')}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5"
                >
                  Next: Course Descriptions &rarr;
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: FREE & PAID DESCRIPTIONS */}
          {modalTab === 'descriptions' && (
            <div className="space-y-5 animate-fadeIn">
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold">Tailored Experience for Free vs Paid Learners:</strong>
                  <p className="mt-0.5 text-amber-800">
                    Aap Free aur Paid courses ke liye alag-alag description aur highlights likh sakte hain. Yeh public course detail page par automatically switch ho jayega.
                  </p>
                </div>
              </div>

              {/* Free Course Description Section */}
              <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <span>🎁 Free Course Specific Description</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded-full">Shown in Free Mode</span>
                  </label>
                </div>
                <p className="text-[11px] text-emerald-700">
                  Highlight free foundation access, community membership, self-paced assessments, and zero upfront fees.
                </p>
                <textarea
                  rows="3"
                  value={formData.freeDescription}
                  onChange={(e) => setFormData({ ...formData, freeDescription: e.target.value })}
                  className="input-field bg-white text-xs leading-relaxed border-emerald-200"
                  placeholder="e.g. Enroll for 100% Free and get instant access to foundation video lectures, practical exercises, and interactive quizzes. Perfect for beginners starting their journey..."
                />
              </div>

              {/* Paid Course Description Section */}
              <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-black text-indigo-950 flex items-center gap-1.5">
                    <span>⭐ Certified Paid Course Specific Description</span>
                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] rounded-full">Shown in Paid Mode</span>
                  </label>
                </div>
                <p className="text-[11px] text-indigo-700">
                  Highlight pro career benefits, physical lab sessions, ISO/Govt verified certificate, mentorship, and placement assistance.
                </p>
                <textarea
                  rows="3"
                  value={formData.paidDescription}
                  onChange={(e) => setFormData({ ...formData, paidDescription: e.target.value })}
                  className="input-field bg-white text-xs leading-relaxed border-indigo-200"
                  placeholder="e.g. Complete industry-standard professional diploma with physical lab training, capstone industrial projects, 1-on-1 expert doubt clearing, and QR-verifiable authorized certification..."
                />
              </div>

              {/* General Overview Description */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">General Overview Description (Fallback)</label>
                  <button
                    type="button"
                    onClick={() => setShowAIModal(true)}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-lg"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Write with AI
                  </button>
                </div>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field text-xs leading-relaxed"
                  placeholder="Comprehensive overview of the course scope and syllabus..."
                />
              </div>

              {/* What You Will Learn (Key Outcomes) */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> What Students Will Learn (Key Outcomes)
                </label>
                <div className="space-y-2">
                  {(formData.whatYouWillLearn || []).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 text-xs">
                      <span className="font-semibold text-slate-700 flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {item}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveLearnItem(idx)}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newLearnItem}
                    onChange={(e) => setNewLearnItem(e.target.value)}
                    placeholder="e.g. Master GST invoicing, balance sheets, and Tally Prime reporting"
                    className="input-field text-xs flex-1"
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddLearnItem(); } }}
                  />
                  <button
                    type="button"
                    onClick={handleAddLearnItem}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold shrink-0 hover:bg-indigo-700"
                  >
                    + Add Outcome
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <button
                  type="button"
                  onClick={() => setModalTab('basic')}
                  className="px-4 py-2 border rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
                >
                  &larr; Back to Basics
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('syllabus')}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5"
                >
                  Next: Syllabus & Modules &rarr;
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: SYLLABUS & CURRICULUM MODULES */}
          {modalTab === 'syllabus' && (
            <div className="space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">Course Syllabus & Curriculum Modules</h4>
                  <p className="text-xs text-slate-500">Break down the course into structured modules, durations, and key topics.</p>
                </div>
                <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs font-bold rounded-full">
                  {formData.syllabus?.length || 0} Modules Configured
                </span>
              </div>

              {/* Existing Modules List */}
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {(formData.syllabus || []).map((mod, modIdx) => (
                  <div key={modIdx} className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                          {modIdx + 1}
                        </div>
                        <div>
                          <div className="font-extrabold text-xs text-slate-900">{mod.module}</div>
                          {mod.durationHours && (
                            <span className="text-[10px] text-indigo-600 font-bold flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {mod.durationHours}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveModule(modIdx)}
                        className="text-slate-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50"
                        title="Delete Module"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {mod.description && (
                      <p className="text-[11px] text-slate-500 leading-relaxed italic">{mod.description}</p>
                    )}

                    {/* Topics List */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Topics Covered:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(mod.topics || []).map((topic, topIdx) => (
                          <span
                            key={topIdx}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-medium border border-slate-200"
                          >
                            <span>{topic}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveTopic(modIdx, topIdx)}
                              className="text-slate-400 hover:text-red-600"
                            >
                              &times;
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}

                {(formData.syllabus || []).length === 0 && (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-600">No syllabus modules added yet.</p>
                    <p className="text-[11px] text-slate-400">Use the form below to create modules and chapter topics.</p>
                  </div>
                )}
              </div>

              {/* Add New Module Box */}
              <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-200 space-y-3">
                <div className="font-extrabold text-xs text-indigo-950 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-indigo-600" /> Add New Module to Syllabus
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Module Title *</label>
                    <input
                      type="text"
                      value={newModuleTitle}
                      onChange={(e) => setNewModuleTitle(e.target.value)}
                      placeholder="e.g. Module 1: Computer Fundamentals & Operating System"
                      className="input-field text-xs bg-white font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Duration / Hours</label>
                    <input
                      type="text"
                      value={newModuleDuration}
                      onChange={(e) => setNewModuleDuration(e.target.value)}
                      placeholder="e.g. 15 Hours"
                      className="input-field text-xs bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Module Summary / Description (Optional)</label>
                  <input
                    type="text"
                    value={newModuleDesc}
                    onChange={(e) => setNewModuleDesc(e.target.value)}
                    placeholder="Short description of this unit..."
                    className="input-field text-xs bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Topics (Separate by commas or new lines)</label>
                  <textarea
                    rows="2"
                    value={newModuleTopicsText}
                    onChange={(e) => setNewModuleTopicsText(e.target.value)}
                    placeholder="e.g. Introduction to GUI, Windows 11 Navigation, File Explorer, System Shortcuts, Control Panel Settings"
                    className="input-field text-xs bg-white"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleAddModule}
                    disabled={!newModuleTitle.trim()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Save Module to Curriculum
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <button
                  type="button"
                  onClick={() => setModalTab('descriptions')}
                  className="px-4 py-2 border rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
                >
                  &larr; Back to Descriptions
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('pricing')}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5"
                >
                  Next: Commercials & Pricing &rarr;
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: PRICING & COMMERCIALS */}
          {modalTab === 'pricing' && (
            <div className="space-y-4 animate-fadeIn">
              {formData.isFree ? (
                <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl mx-auto">
                    🎁
                  </div>
                  <h4 className="font-black text-sm text-emerald-950">100% Free Program Configuration</h4>
                  <p className="text-xs text-emerald-800 max-w-md mx-auto">
                    Aapne is course ko <strong>Free Course</strong> mark kiya hai. Iske sabhi fees (Tuition, Wholesale, Cert fee) automatic ₹0 rahenge aur students 1-click se enroll kar payenge.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isFree: false })}
                    className="mt-2 text-xs font-bold text-indigo-600 hover:underline"
                  >
                    Switch to Paid Course to configure commercial fees
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Fee Display Type + Fee Input */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <div>
                      <label className="block text-xs font-black text-slate-700 mb-1">Fee Display Type</label>
                      <select value={formData.feeDisplayType} onChange={(e) => setFormData({ ...formData, feeDisplayType: e.target.value })} className="input-field bg-white font-bold text-slate-800 border-slate-300 text-xs">
                        <option value="full">Full Fee Only</option>
                        <option value="monthly">Monthly Fee Only</option>
                        <option value="both">Both (Monthly + Full)</option>
                      </select>
                      <span className="text-[10px] text-slate-500 block mt-0.5">How fee appears on public course page</span>
                    </div>

                    <div>
                      <label className="block text-xs font-black text-slate-700 mb-1">Student Full Fee (₹) *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formData.studentFee}
                        onChange={(e) => setFormData({ ...formData, studentFee: e.target.value, fee: e.target.value })}
                        className="input-field bg-white font-extrabold text-slate-800 border-slate-300 text-xs"
                        placeholder="e.g. 3500"
                      />
                      <span className="text-[10px] text-slate-500 block mt-0.5">Total course tuition fee</span>
                    </div>

                    {(formData.feeDisplayType === 'monthly' || formData.feeDisplayType === 'both') && (
                      <div>
                        <label className="block text-xs font-black text-slate-700 mb-1">Monthly Installment Fee (₹)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formData.monthlyFee}
                          onChange={(e) => setFormData({ ...formData, monthlyFee: e.target.value })}
                          className="input-field bg-white font-extrabold text-slate-800 border-slate-300 text-xs"
                          placeholder="e.g. 1500"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-black text-slate-700 mb-1">Fee Note (Optional)</label>
                      <input
                        type="text"
                        value={formData.feeNote}
                        onChange={(e) => setFormData({ ...formData, feeNote: e.target.value })}
                        className="input-field bg-white text-slate-800 border-slate-300 text-xs"
                        placeholder="e.g. Flexible EMI, Exam fee included"
                      />
                    </div>
                  </div>

                  {/* 3-Tier Fee Section */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-indigo-50/60 p-4 rounded-2xl border border-indigo-100">
                    <div>
                      <label className="block text-xs font-black text-indigo-900 mb-1 flex items-center gap-1"><span>🏛️</span> Wholesale Royalty (₹)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formData.organizationFee}
                        onChange={(e) => setFormData({ ...formData, organizationFee: e.target.value })}
                        className="input-field bg-white font-extrabold text-indigo-900 border-indigo-200 text-xs"
                        placeholder="e.g. 500"
                      />
                      <span className="text-[10px] text-indigo-600 block mt-0.5">Franchise Royalty</span>
                    </div>
                    <div>
                      <label className="block text-xs font-black text-blue-900 mb-1 flex items-center gap-1"><span>📜</span> Cert-Only Charge (₹)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formData.certificateFee}
                        onChange={(e) => setFormData({ ...formData, certificateFee: e.target.value })}
                        className="input-field bg-white font-extrabold text-blue-900 border-blue-200 text-xs"
                        placeholder="e.g. 250"
                      />
                      <span className="text-[10px] text-blue-600 block mt-0.5">Certificate Fee</span>
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-900 mb-1 flex items-center gap-1"><span>🎓</span> Student Retail Fee (₹)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formData.studentFee}
                        onChange={(e) => setFormData({ ...formData, studentFee: e.target.value, fee: e.target.value })}
                        className="input-field bg-white font-extrabold text-slate-900 border-slate-300 text-xs"
                        placeholder="e.g. 3500"
                      />
                      <span className="text-[10px] text-slate-500 block mt-0.5">Retail price</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-xl border flex items-center gap-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.availableToPartners}
                    onChange={(e) => setFormData({ ...formData, availableToPartners: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  Available to Partner Centers
                </label>
                <span className="text-[11px] text-slate-500">({formData.availableToPartners ? 'Visible to franchise network' : 'Hidden from partner network'})</span>
              </div>

              <div className="flex items-center justify-between pt-3">
                <button
                  type="button"
                  onClick={() => setModalTab('syllabus')}
                  className="px-4 py-2 border rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
                >
                  &larr; Back to Syllabus
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('documents')}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5"
                >
                  Next: Required Documents &rarr;
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: REQUIRED DOCUMENTS */}
          {modalTab === 'documents' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><FileText className="w-4 h-4 text-indigo-600" /> Student Verification Documents</span>
                  <span className="text-[10px] text-indigo-600 font-normal">Mark compulsory uploads</span>
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {formData.requiredDocumentsList.map((doc, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-2.5 bg-white border rounded-xl text-xs gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex flex-col gap-0.5">
                          <button type="button" disabled={idx === 0} onClick={() => moveDocumentItem(idx, 'up')} className="text-slate-400 hover:text-indigo-600 disabled:opacity-30 p-0.5"><ChevronUp className="w-3.5 h-3.5" /></button>
                          <button type="button" disabled={idx === formData.requiredDocumentsList.length - 1} onClick={() => moveDocumentItem(idx, 'down')} className="text-slate-400 hover:text-indigo-600 disabled:opacity-30 p-0.5"><ChevronDown className="w-3.5 h-3.5" /></button>
                        </div>
                        <span className="font-semibold text-slate-800">{doc.docName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <select value={doc.docType || 'document'} onChange={(e) => updateDocumentType(idx, e.target.value)} className="input-field text-[11px] py-1 px-2 font-semibold border-indigo-200 bg-slate-50 hover:bg-white text-indigo-900">
                          <option value="document">📄 PDF / Doc</option>
                          <option value="image">📷 Image</option>
                          <option value="id_proof">🪪 ID Proof</option>
                          <option value="any">📎 Any Format</option>
                        </select>
                        <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 font-medium text-[11px]">
                          <input type="checkbox" checked={doc.isCompulsory} onChange={() => toggleDocumentCompulsory(idx)} className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5" />
                          {doc.isCompulsory ? <span className="badge badge-danger text-[10px]">Compulsory</span> : <span className="badge badge-info text-[10px]">Optional</span>}
                        </label>
                        <button type="button" onClick={() => removeDocumentItem(idx)} className="text-slate-400 hover:text-red-600 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t">
                  <input type="text" value={newDocName} onChange={(e) => setNewDocName(e.target.value)} placeholder="e.g. 12th Marksheet, Income Certificate" className="input-field flex-1 text-xs py-1.5" />
                  <select value={newDocType} onChange={(e) => setNewDocType(e.target.value)} className="input-field text-xs py-1.5 w-36 font-semibold">
                    <option value="document">📄 PDF / Doc</option>
                    <option value="image">📷 Image</option>
                    <option value="id_proof">🪪 ID Proof</option>
                    <option value="any">📎 Any Format</option>
                  </select>
                  <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={newDocCompulsory} onChange={(e) => setNewDocCompulsory(e.target.checked)} className="rounded text-indigo-600 w-3.5 h-3.5" /> Compulsory
                  </label>
                  <button type="button" onClick={addDocumentItem} className="btn-secondary text-xs px-3 py-2 font-semibold text-indigo-600 border-indigo-200">+ Add</button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <button
                  type="button"
                  onClick={() => setModalTab('pricing')}
                  className="px-4 py-2 border rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
                >
                  &larr; Back to Pricing
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-md"
                >
                  <Check className="w-4 h-4" /> {editCourse ? 'Save & Update Course' : 'Create Course Now'}
                </button>
              </div>
            </div>
          )}

          {/* Bottom Sticky Submit Bar */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              Editing: <strong className="text-slate-700">{formData.name || 'New Course'}</strong> {formData.isFree ? '(100% Free)' : '(Paid)'}
            </span>
            <button type="submit" className="btn-primary py-2.5 px-6 text-xs font-bold flex items-center gap-2">
              <Check className="w-4 h-4" /> {editCourse ? 'Update Course & Curriculum' : 'Create Course Now'}
            </button>
          </div>
        </form>
      </Modal>

      <AIDescriptionModal
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        courseTitle={formData.name}
        category={formData.category}
        onGenerated={(aiText) => setFormData({ ...formData, description: aiText })}
      />

      {/* Category Management Modal */}
      <Modal isOpen={showCatModal} onClose={() => { setShowCatModal(false); setEditCat(null); }} title={editCat ? 'Edit Course Category' : 'Manage Course Categories'} size="md">
        <form onSubmit={handleCatSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">Category Name *</label>
              <input type="text" required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="input-field" placeholder="e.g. Paramedical, Diploma, Stock Market" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">Description</label>
              <input type="text" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} className="input-field" placeholder="Short description (optional)" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Icon Name</label>
              <input type="text" value={catForm.icon} onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })} className="input-field" placeholder="BookOpen, Heart, TrendingUp..." />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Color</label>
              <input type="color" value={catForm.color} onChange={(e) => setCatForm({ ...catForm, color: e.target.value })} className="w-full h-10 rounded-lg border border-slate-200 cursor-pointer" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Display Order</label>
              <input type="number" value={catForm.order} onChange={(e) => setCatForm({ ...catForm, order: +e.target.value })} className="input-field" />
            </div>
          </div>
          <button type="submit" className="btn-primary w-full py-2.5 text-sm font-bold">
            {editCat ? 'Update Category' : 'Add Category'}
          </button>
        </form>

        {/* Existing Categories List */}
        <div className="mt-5 pt-4 border-t">
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Existing Categories ({categories.length})</p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {categories.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">No categories yet. Create one above.</p>
            ) : categories.map(cat => (
              <div key={cat._id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: cat.color || '#2563eb' }}>
                    {cat.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{cat.name}</p>
                    {cat.description && <p className="text-[10px] text-slate-500">{cat.description}</p>}
                  </div>
                  {!cat.isActive && <span className="text-[9px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded">INACTIVE</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => handleCatEdit(cat)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg border border-indigo-100" title="Edit">
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleCatDelete(cat._id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg border border-red-100" title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Center Type Management Modal */}
      <Modal isOpen={showCTModal} onClose={() => { setShowCTModal(false); setEditCT(null); setRenameCTName(''); }} title="Manage Center Types" size="md">
        <form onSubmit={handleCTSubmit} className="space-y-3">
          <label className="block text-sm font-medium mb-1">Add New Center Type</label>
          <div className="flex gap-2">
            <input type="text" required value={ctForm.name} onChange={(e) => setCtForm({ name: e.target.value })} className="input-field flex-1" placeholder="e.g. Beauty & Wellness, Agriculture" />
            <button type="submit" className="btn-primary px-4 py-2 text-sm font-bold whitespace-nowrap">Add</button>
          </div>
        </form>

        <div className="mt-5 pt-4 border-t">
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Existing Center Types ({centerTypes.length})</p>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {centerTypes.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">No center types yet.</p>
            ) : centerTypes.map(ct => (
              <div key={ct._id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                {editCT && editCT._id === ct._id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input type="text" value={renameCTName} onChange={(e) => setRenameCTName(e.target.value)} className="input-field flex-1 text-sm" placeholder="New name" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCTRename(ct._id); } }} />
                    <button onClick={() => handleCTRename(ct._id)} className="btn-primary px-3 py-1.5 text-xs font-bold">Save</button>
                    <button onClick={() => { setEditCT(null); setRenameCTName(''); }} className="btn-secondary px-3 py-1.5 text-xs font-bold">Cancel</button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-indigo-100 text-indigo-600 font-bold text-xs">
                        <Settings2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{ct.name}</p>
                        {!ct.isActive && <span className="text-[9px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded">INACTIVE</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => { setEditCT(ct); setRenameCTName(ct.name); }} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg border border-indigo-100" title="Rename">
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleCTDelete(ct._id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg border border-red-100" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          <p className="text-[10px] text-slate-500 mt-3">Renaming a center type automatically updates all courses using it. Deletion is blocked if courses are using it.</p>
        </div>
      </Modal>
    </div>
  );
}
