import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUnitAdmins, createUnitAdmin, updateUnitAdmin, deleteUnitAdmin } from '../../api';
import { useToast } from '../../context/ToastContext';
import { UNITS } from '../../config/units';
import {
  UserCog, Plus, KeyRound, Trash2, X, ExternalLink, ShieldCheck, ShieldOff, Pencil, AlertTriangle, RefreshCw,
} from 'lucide-react';

const emptyForm = { name: '', email: '', phone: '', password: '' };

export default function UnitAdmins() {
  const { showSuccess, showError } = useToast();
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // modal: { type: 'create' | 'edit' | 'password', unit, admin }
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getUnitAdmins();
      setUnits(res.data?.units || []);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load unit admins');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openModal = (type, unit, admin = null) => {
    setModal({ type, unit, admin });
    setForm(
      type === 'edit' && admin
        ? { name: admin.name, email: admin.email, phone: admin.phone || '', password: '' }
        : emptyForm
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.type === 'create') {
        await createUnitAdmin({ unitKey: modal.unit.key, ...form });
        showSuccess(`Admin login created for ${modal.unit.shortName}`);
      } else if (modal.type === 'edit') {
        await updateUnitAdmin(modal.admin._id, { name: form.name, email: form.email, phone: form.phone });
        showSuccess('Admin details updated');
      } else if (modal.type === 'password') {
        await updateUnitAdmin(modal.admin._id, { password: form.password });
        showSuccess('Password reset successfully');
      }
      setModal(null);
      load();
    } catch (err) {
      showError(err.response?.data?.message || 'Action failed');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (admin) => {
    try {
      await updateUnitAdmin(admin._id, { isActive: !admin.isActive });
      showSuccess(admin.isActive ? 'Admin deactivated' : 'Admin activated');
      load();
    } catch (err) {
      showError(err.response?.data?.message || 'Update failed');
    }
  };

  const handleDelete = async (admin) => {
    if (!window.confirm(`Delete admin login ${admin.email}?`)) return;
    try {
      await deleteUnitAdmin(admin._id);
      showSuccess('Admin login deleted');
      load();
    } catch (err) {
      showError(err.response?.data?.message || 'Delete failed');
    }
  };

  const unitMeta = (scope) => UNITS.find((u) => u.slug === scope);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <UserCog className="w-6 h-6 text-indigo-600" /> Unit Admin Logins
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Har unit ke isolated Admin Portal ke liye login banayein, password reset karein ya access band karein.
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary text-xs inline-flex items-center gap-1.5 self-start">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="card text-center text-sm text-slate-500 py-10">Loading unit admins...</div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {units.map((unit) => {
            const meta = unitMeta(unit.scope);
            const color = meta?.themeColor || '#4f46e5';
            const usesDefault = unit.admins.some((a) => a.isDefaultAccount);
            return (
              <div key={unit.key} className="card space-y-4 border-t-4" style={{ borderTopColor: color }}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-extrabold text-slate-900 text-base">{unit.name}</h2>
                    {meta && (
                      <Link
                        to={`${meta.pathPrefix}/admin-login`}
                        target="_blank"
                        className="text-xs font-semibold inline-flex items-center gap-1 mt-0.5 hover:underline"
                        style={{ color }}
                      >
                        {meta.pathPrefix}/admin-login <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openModal('create', unit)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-bold shrink-0"
                    style={{ backgroundColor: color }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Admin
                  </button>
                </div>

                {usesDefault && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Is unit me default login abhi bhi use ho raha hai. Security ke liye uska password reset karein ya naya admin banakar default ko hata dein.
                    </span>
                  </div>
                )}

                {unit.admins.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-4 text-center">
                    Abhi koi admin login nahi hai. Default login pehli baar Admin Login page khulne par apne aap ban jayega, ya yahan "Add Admin" se banayein.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                    {unit.admins.map((admin) => (
                      <div key={admin._id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-sm text-slate-900 truncate">{admin.name}</p>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                admin.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {admin.isActive ? 'Active' : 'Deactivated'}
                            </span>
                            {admin.isDefaultAccount && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">Default</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">{admin.email}{admin.phone ? ` · ${admin.phone}` : ''}</p>
                          <p className="text-[11px] text-slate-400">
                            Last login: {admin.lastLogin ? new Date(admin.lastLogin).toLocaleString('en-IN') : 'Never'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" title="Edit details" onClick={() => openModal('edit', unit, admin)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button type="button" title="Reset password" onClick={() => openModal('password', unit, admin)} className="p-2 rounded-lg hover:bg-slate-100 text-indigo-600">
                            <KeyRound className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title={admin.isActive ? 'Deactivate' : 'Activate'}
                            onClick={() => toggleActive(admin)}
                            className={`p-2 rounded-lg hover:bg-slate-100 ${admin.isActive ? 'text-amber-600' : 'text-emerald-600'}`}
                          >
                            {admin.isActive ? <ShieldOff className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                          </button>
                          <button type="button" title="Delete" onClick={() => handleDelete(admin)} className="p-2 rounded-lg hover:bg-red-50 text-red-600">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-base">
                {modal.type === 'create' && `New Admin — ${modal.unit.shortName}`}
                {modal.type === 'edit' && 'Edit Admin Details'}
                {modal.type === 'password' && `Reset Password — ${modal.admin.email}`}
              </h3>
              <button type="button" onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              {modal.type !== 'password' && (
                <>
                  <input type="text" required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field text-sm" />
                  <input type="email" required placeholder="Login email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field text-sm" />
                  <input type="tel" placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field text-sm" />
                </>
              )}
              {modal.type !== 'edit' && (
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder={modal.type === 'password' ? 'New password (min 6 characters)' : 'Password (min 6 characters)'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-field text-sm"
                />
              )}
              <button type="submit" disabled={saving} className="btn-primary w-full text-sm py-2.5 disabled:opacity-60">
                {saving ? 'Saving...' : modal.type === 'create' ? 'Create Admin Login' : modal.type === 'edit' ? 'Save Changes' : 'Reset Password'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
