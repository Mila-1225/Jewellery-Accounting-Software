import { useEffect, useState } from 'react';
import { customersApi } from '../api';
import { Customer } from '../types';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { Users, Plus, Search, Eye, X } from 'lucide-react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', panNumber: '', aadhaarNumber: '' });

  useEffect(() => { loadCustomers(); }, [search]);

  const loadCustomers = async () => {
    try { const res = await customersApi.list({ search: search || undefined }); setCustomers(res.data.customers); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await customersApi.create(form); toast.success('Customer created'); setShowModal(false); setForm({ name: '', phone: '', email: '', address: '', panNumber: '', aadhaarNumber: '' }); loadCustomers(); }
    catch (err: any) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const viewCustomer = async (id: string) => {
    try { const res = await customersApi.get(id); setSelectedCustomer(res.data); }
    catch { toast.error('Failed'); }
  };

  return (
    <div>
      <Header title="Customers" subtitle={`${customers.length} registered customers`} />
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-2.5 text-surface-400" /><input className="input-field pl-10" placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus size={16} /> Add Customer</button>
      </div>
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="table-header"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">PAN</th><th className="px-4 py-3">Purchases</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
          <tbody className="divide-y divide-surface-100">
            {loading ? <tr><td colSpan={6} className="text-center py-12 text-surface-400">Loading...</td></tr>
            : customers.map((c) => (
              <tr key={c.id} className="hover:bg-surface-50/50 transition-colors">
                <td className="px-4 py-3 font-medium text-surface-800">{c.name} {c.isVip && <span className="text-[10px] bg-brand-50 text-brand-600 px-1.5 py-0.5 rounded-md font-semibold ml-1">VIP</span>}</td>
                <td className="px-4 py-3 text-surface-600">{c.phone || '-'}</td>
                <td className="px-4 py-3 text-surface-500 text-xs">{c.email || '-'}</td>
                <td className="px-4 py-3 font-mono text-xs text-surface-500">{c.panNumber || '-'}</td>
                <td className="px-4 py-3 text-surface-700">{c._count?.invoices || 0}</td>
                <td className="px-4 py-3 text-right"><button onClick={() => viewCustomer(c.id)} className="w-8 h-8 flex items-center justify-center rounded-lg text-surface-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"><Eye size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-elevated">
            <div className="flex justify-between items-center p-5 border-b border-surface-100">
              <h2 className="text-lg font-bold text-surface-900">Add Customer</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 flex items-center justify-center rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div><label className="label">Name *</label><input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Phone</label><input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><label className="label">Email</label><input type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div><label className="label">Address</label><textarea className="input-field" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">PAN</label><input className="input-field" value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} /></div>
                <div><label className="label">Aadhaar</label><input className="input-field" value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} /></div>
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-surface-100">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto shadow-elevated">
            <div className="flex justify-between items-center p-5 border-b border-surface-100">
              <h2 className="text-lg font-bold text-surface-900">{selectedCustomer.name}</h2>
              <button onClick={() => setSelectedCustomer(null)} className="w-8 h-8 flex items-center justify-center rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-surface-400">Phone:</span> <span className="text-surface-700">{selectedCustomer.phone || '-'}</span></div>
                <div><span className="text-surface-400">Email:</span> <span className="text-surface-700">{selectedCustomer.email || '-'}</span></div>
                <div><span className="text-surface-400">PAN:</span> <span className="text-surface-700">{selectedCustomer.panNumber || '-'}</span></div>
                <div><span className="text-surface-400">Address:</span> <span className="text-surface-700">{selectedCustomer.address || '-'}</span></div>
              </div>
              {selectedCustomer.invoices && selectedCustomer.invoices.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm text-surface-700 mb-2">Recent Purchases</h4>
                  <div className="space-y-2">
                    {selectedCustomer.invoices.map((inv) => (
                      <div key={inv.id} className="flex justify-between text-sm py-2 border-b border-surface-100 last:border-0">
                        <span className="font-mono text-xs text-surface-500">{inv.invoiceNumber}</span>
                        <span className="text-surface-600">{new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</span>
                        <span className="font-semibold text-surface-800">₹{Number(inv.totalAmount).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
