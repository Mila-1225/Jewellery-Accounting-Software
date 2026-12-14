import { useEffect, useState } from 'react';
import { adminApi } from '../api';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { Building, Users, Download, Plus, Edit2, Trash2, X, Shield } from 'lucide-react';
import { Permission, PERMISSION_GROUPS, DEFAULT_ROLE_PERMISSIONS } from '../types';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: Permission[];
  isActive: boolean;
  branchId?: string;
}

const emptyForm = { name: '', email: '', password: '', role: 'CASHIER' as string, branchId: '', permissions: [] as Permission[] };

export default function AdminPage() {
  const [company, setCompany] = useState<any>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('company');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try { const [c, u, b] = await Promise.all([adminApi.company(), adminApi.users(), adminApi.branches()]); setCompany(c.data); setUsers(u.data); setBranches(b.data); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const handleBackup = async () => {
    try {
      const res = await adminApi.backup();
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `kavin-jewellery-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      toast.success('Backup downloaded');
    } catch { toast.error('Failed'); }
  };

  const openCreate = () => {
    setEditingUser(null);
    setForm({ ...emptyForm, permissions: DEFAULT_ROLE_PERMISSIONS['CASHIER'] || [] });
    setModalOpen(true);
  };

  const openEdit = (u: UserRecord) => {
    setEditingUser(u);
    setForm({ name: u.name, email: u.email, password: '', role: u.role, branchId: u.branchId || '', permissions: u.permissions || [] });
    setModalOpen(true);
  };

  const handleRoleChange = (role: string) => {
    if (role === 'ADMIN') {
      setForm(f => ({ ...f, role, permissions: DEFAULT_ROLE_PERMISSIONS['ADMIN'] }));
    } else {
      setForm(f => ({ ...f, role, permissions: DEFAULT_ROLE_PERMISSIONS[role] || [] }));
    }
  };

  const togglePermission = (perm: Permission) => {
    setForm(f => {
      const perms = f.permissions.includes(perm)
        ? f.permissions.filter(p => p !== perm)
        : [...f.permissions, perm];
      return { ...f, permissions: perms };
    });
  };

  const toggleGroup = (groupPerms: Permission[]) => {
    setForm(f => {
      const allIncluded = groupPerms.every(p => f.permissions.includes(p));
      if (allIncluded) {
        return { ...f, permissions: f.permissions.filter(p => !groupPerms.includes(p)) };
      } else {
        const newPerms = [...new Set([...f.permissions, ...groupPerms])];
        return { ...f, permissions: newPerms };
      }
    });
  };

  const handleSave = async () => {
    if (!form.name || !form.email) { toast.error('Name and email required'); return; }
    if (!editingUser && !form.password) { toast.error('Password required for new user'); return; }
    setSaving(true);
    try {
      if (editingUser) {
        const data: any = { name: form.name, email: form.email, role: form.role, permissions: form.permissions, branchId: form.branchId || null };
        await adminApi.updateUser(editingUser.id, data);
        toast.success('User updated');
      } else {
        await adminApi.createUser({ name: form.name, email: form.email, password: form.password, role: form.role, permissions: form.permissions, branchId: form.branchId || undefined });
        toast.success('User created');
      }
      setModalOpen(false);
      const res = await adminApi.users();
      setUsers(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deactivate this user?')) return;
    try {
      await adminApi.deleteUser(id);
      toast.success('User deactivated');
      const res = await adminApi.users();
      setUsers(res.data);
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" /></div>;

  return (
    <div>
      <Header title="Settings" subtitle="System configuration" />
      <div className="flex gap-2 mb-6">
        {[{ key: 'company', label: 'Company', icon: Building }, { key: 'users', label: 'Users', icon: Users }, { key: 'backup', label: 'Backup', icon: Download }].map((t) => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === t.key ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-surface-600 hover:bg-surface-50 border border-surface-200'}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'company' && company && (
        <div className="card max-w-2xl">
          <h3 className="font-semibold text-surface-800 mb-4">Company Profile</h3>
          <div className="space-y-3 text-sm">
            {[['Name', company.name], ['GSTIN', company.gstin || '-'], ['Address', company.address || '-'], ['Phone', company.phone || '-'], ['Email', company.email || '-']].map(([l, v]) => (
              <div key={l as string} className="flex"><span className="text-surface-400 w-24">{l}:</span> <span className="font-medium text-surface-700">{v}</span></div>
            ))}
          </div>
          <h4 className="font-semibold mt-6 mb-3 text-surface-800">Branches ({branches.length})</h4>
          <div className="space-y-2">
            {branches.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3 bg-surface-50 rounded-xl">
                <div><span className="font-medium text-surface-800">{b.name}</span> <span className="text-xs text-surface-400 ml-2">{b.code}</span></div>
                <span className={`text-xs px-2.5 py-1 rounded-lg font-semibold ${b.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{b.isActive ? 'Active' : 'Inactive'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-surface-800">Users ({users.length})</h3>
            <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm"><Plus size={14} /> Add User</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="table-header"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Permissions</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-surface-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-50/50">
                    <td className="px-4 py-3 font-medium text-surface-800">{u.name}</td>
                    <td className="px-4 py-3 text-surface-500">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${u.role === 'ADMIN' ? 'bg-purple-50 text-purple-600' : u.role === 'MANAGER' ? 'bg-blue-50 text-blue-600' : u.role === 'CASHIER' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>{u.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {u.role === 'ADMIN' ? (
                          <span className="text-xs bg-purple-50 text-purple-600 px-2 py-0.5 rounded">All Access</span>
                        ) : (
                          (u.permissions || []).slice(0, 3).map(p => (
                            <span key={p} className="text-xs bg-surface-100 text-surface-600 px-2 py-0.5 rounded">{p.split(':')[1]}</span>
                          ))
                        )}
                        {u.role !== 'ADMIN' && (u.permissions || []).length > 3 && (
                          <span className="text-xs text-surface-400">+{(u.permissions || []).length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className={`text-xs font-medium ${u.isActive ? 'text-emerald-600' : 'text-red-600'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-400 hover:text-brand-600 transition-colors"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(u.id)} className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-400 hover:text-red-600 transition-colors"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'backup' && (
        <div className="card max-w-lg">
          <h3 className="font-semibold text-surface-800 mb-2">Database Backup</h3>
          <p className="text-sm text-surface-500 mb-6">Export your complete database as JSON. Includes inventory, invoices, customers, rates, and accounting data.</p>
          <button onClick={handleBackup} className="btn-primary flex items-center gap-2"><Download size={16} /> Download Full Backup</button>
        </div>
      )}

      {/* User Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-surface-100">
              <h3 className="text-lg font-semibold text-surface-800">{editingUser ? 'Edit User' : 'Add New User'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-400"><X size={18} /></button>
            </div>

            <div className="overflow-y-auto flex-1 p-6 space-y-5">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Name</label>
                  <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input-field" placeholder="Full name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Email</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="input-field" placeholder="Email address" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">{editingUser ? 'Password (leave blank to keep)' : 'Password'}</label>
                  <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} className="input-field" placeholder={editingUser ? '••••••••' : 'Enter password'} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Role</label>
                  <select value={form.role} onChange={e => handleRoleChange(e.target.value)} className="input-field">
                    <option value="ADMIN">Admin</option>
                    <option value="MANAGER">Manager</option>
                    <option value="CASHIER">Cashier</option>
                    <option value="ACCOUNTANT">Accountant</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-surface-700 mb-1">Branch</label>
                  <select value={form.branchId} onChange={e => setForm(f => ({ ...f, branchId: e.target.value }))} className="input-field">
                    <option value="">No branch</option>
                    {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>

              {/* Permissions */}
              {form.role !== 'ADMIN' && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Shield size={16} className="text-brand-500" />
                    <span className="text-sm font-semibold text-surface-800">Access Permissions</span>
                  </div>
                  <p className="text-xs text-surface-400 mb-3">Select what this user can access. Admin role always has full access.</p>

                  <div className="space-y-3">
                    {PERMISSION_GROUPS.map(group => {
                      const groupPerms = group.permissions.map(p => p.key);
                      const allIncluded = groupPerms.every(p => form.permissions.includes(p));
                      const someIncluded = groupPerms.some(p => form.permissions.includes(p));

                      return (
                        <div key={group.label} className="border border-surface-100 rounded-xl p-3">
                          <label className="flex items-center gap-2.5 cursor-pointer mb-2">
                            <input
                              type="checkbox"
                              checked={allIncluded}
                              ref={el => { if (el) el.indeterminate = someIncluded && !allIncluded; }}
                              onChange={() => toggleGroup(groupPerms)}
                              className="w-4 h-4 rounded border-surface-300 text-brand-500 focus:ring-brand-500"
                            />
                            <span className="text-sm font-medium text-surface-700">{group.label}</span>
                          </label>
                          <div className="flex flex-wrap gap-2 ml-6">
                            {group.permissions.map(perm => (
                              <label key={perm.key} className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={form.permissions.includes(perm.key)}
                                  onChange={() => togglePermission(perm.key)}
                                  className="w-3.5 h-3.5 rounded border-surface-300 text-brand-500 focus:ring-brand-500"
                                />
                                <span className="text-xs text-surface-600">{perm.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {form.role === 'ADMIN' && (
                <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 flex items-center gap-3">
                  <Shield size={18} className="text-purple-500" />
                  <span className="text-sm text-purple-700 font-medium">Admin role has full access to all features. Permissions cannot be restricted.</span>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-surface-100 flex justify-end gap-3">
              <button onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-surface-600 hover:bg-surface-100 transition-colors">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">{saving ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
