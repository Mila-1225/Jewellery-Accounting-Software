import { useEffect, useState } from 'react';
import { inventoryApi } from '../api';
import { InventoryItem, Category } from '../types';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { Package, Plus, Search, Edit2, Trash2, X, Filter } from 'lucide-react';

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [metalFilter, setMetalFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState({
    itemCode: '', name: '', metalType: 'GOLD', purity: 'K22_916', purityValue: 916,
    grossWeight: '', netWeight: '', stoneWeight: '0', stoneType: '', stonePrice: '0',
    makingChargePerGram: '0', makingChargeFixed: '0', makingChargeType: 'per_gram',
    hsnCode: '7113', tagPrice: '0', quantity: '1', categoryId: '', description: '',
    huid: '', barcode: '',
  });

  useEffect(() => { loadData(); }, [search, metalFilter]);

  const loadData = async () => {
    try {
      const [itemsRes, catsRes] = await Promise.all([
        inventoryApi.list({ search: search || undefined, metalType: metalFilter || undefined, limit: 100 }),
        inventoryApi.categories(),
      ]);
      setItems(itemsRes.data.items);
      setTotal(itemsRes.data.total);
      setCategories(catsRes.data);
    } catch { toast.error('Failed to load inventory'); }
    finally { setLoading(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = { ...form, grossWeight: parseFloat(form.grossWeight), netWeight: parseFloat(form.netWeight), stoneWeight: parseFloat(form.stoneWeight), stonePrice: parseFloat(form.stonePrice), makingChargePerGram: parseFloat(form.makingChargePerGram), makingChargeFixed: parseFloat(form.makingChargeFixed), tagPrice: parseFloat(form.tagPrice), quantity: parseInt(form.quantity), purityValue: parseInt(String(form.purityValue)) };
      if (editingItem) { await inventoryApi.update(editingItem.id, data); toast.success('Item updated'); }
      else { await inventoryApi.create(data); toast.success('Item created'); }
      setShowModal(false); setEditingItem(null); resetForm(); loadData();
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed to save'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deactivate this item?')) return;
    try { await inventoryApi.delete(id); toast.success('Item deactivated'); loadData(); }
    catch { toast.error('Failed to delete'); }
  };

  const openEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setForm({ itemCode: item.itemCode, name: item.name, metalType: item.metalType, purity: item.purity, purityValue: item.purityValue, grossWeight: String(item.grossWeight), netWeight: String(item.netWeight), stoneWeight: String(item.stoneWeight), stoneType: item.stoneType || '', stonePrice: String(item.stonePrice), makingChargePerGram: String(item.makingChargePerGram), makingChargeFixed: String(item.makingChargeFixed), makingChargeType: item.makingChargeType, hsnCode: item.hsnCode || '7113', tagPrice: String(item.tagPrice), quantity: String(item.quantity), categoryId: item.categoryId, description: item.description || '', huid: item.huid || '', barcode: item.barcode || '' });
    setShowModal(true);
  };

  const resetForm = () => setForm({ itemCode: '', name: '', metalType: 'GOLD', purity: 'K22_916', purityValue: 916, grossWeight: '', netWeight: '', stoneWeight: '0', stoneType: '', stonePrice: '0', makingChargePerGram: '0', makingChargeFixed: '0', makingChargeType: 'per_gram', hsnCode: '7113', tagPrice: '0', quantity: '1', categoryId: '', description: '', huid: '', barcode: '' });

  return (
    <div>
      <Header title="Inventory" subtitle={`${total} items in stock`} />

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3.5 top-2.5 text-surface-400" />
          <input type="text" className="input-field pl-10" placeholder="Search items..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input-field w-auto min-w-[140px]" value={metalFilter} onChange={(e) => setMetalFilter(e.target.value)}>
          <option value="">All Metals</option>
          <option value="GOLD">Gold</option>
          <option value="SILVER">Silver</option>
        </select>
        <button onClick={() => { resetForm(); setEditingItem(null); setShowModal(true); }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Item
        </button>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3">Metal</th>
                <th className="px-4 py-3">Purity</th>
                <th className="px-4 py-3">Net Wt</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Tag Price</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12 text-surface-400">Loading...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-surface-400">No items found</td></tr>
              ) : items.map((item) => (
                <tr key={item.id} className="hover:bg-surface-50/50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-surface-500">{item.itemCode}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-surface-800">{item.name}</div>
                    {item.huid && <div className="text-[10px] text-surface-400 mt-0.5">HUID: {item.huid}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${item.metalType === 'GOLD' ? 'bg-brand-50 text-brand-600' : 'bg-surface-100 text-surface-600'}`}>{item.metalType}</span>
                  </td>
                  <td className="px-4 py-3 text-surface-600 text-xs">{item.purity}</td>
                  <td className="px-4 py-3 text-surface-700">{item.netWeight}g</td>
                  <td className="px-4 py-3">
                    <span className={`font-bold ${item.quantity <= 2 ? 'text-red-500' : 'text-surface-700'}`}>{item.quantity}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-surface-800">₹{item.tagPrice.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(item)} className="w-8 h-8 flex items-center justify-center rounded-lg text-surface-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => handleDelete(item.id)} className="w-8 h-8 flex items-center justify-center rounded-lg text-surface-400 hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-elevated">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <h2 className="text-lg font-bold text-surface-900">{editingItem ? 'Edit Item' : 'Add New Item'}</h2>
              <button onClick={() => { setShowModal(false); setEditingItem(null); }} className="w-8 h-8 flex items-center justify-center rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 transition-colors"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Item Code *</label><input className="input-field" value={form.itemCode} onChange={(e) => setForm({ ...form, itemCode: e.target.value })} required /></div>
                <div><label className="label">Item Name *</label><input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div><label className="label">Metal Type</label><select className="input-field" value={form.metalType} onChange={(e) => setForm({ ...form, metalType: e.target.value })}><option value="GOLD">Gold</option><option value="SILVER">Silver</option><option value="PLATINUM">Platinum</option></select></div>
                <div><label className="label">Purity</label><select className="input-field" value={form.purity} onChange={(e) => setForm({ ...form, purity: e.target.value, purityValue: e.target.value === 'K24_999' ? 999 : e.target.value === 'K22_916' ? 916 : e.target.value === 'K18_750' ? 750 : 585 })}><option value="K24_999">24K (999)</option><option value="K22_916">22K (916)</option><option value="K18_750">18K (750)</option><option value="K14_585">14K (585)</option></select></div>
                <div><label className="label">Gross Weight (g) *</label><input type="number" step="0.001" className="input-field" value={form.grossWeight} onChange={(e) => setForm({ ...form, grossWeight: e.target.value })} required /></div>
                <div><label className="label">Net Weight (g) *</label><input type="number" step="0.001" className="input-field" value={form.netWeight} onChange={(e) => setForm({ ...form, netWeight: e.target.value })} required /></div>
                <div><label className="label">Stone Weight (g)</label><input type="number" step="0.001" className="input-field" value={form.stoneWeight} onChange={(e) => setForm({ ...form, stoneWeight: e.target.value })} /></div>
                <div><label className="label">Stone Price (₹)</label><input type="number" className="input-field" value={form.stonePrice} onChange={(e) => setForm({ ...form, stonePrice: e.target.value })} /></div>
                <div><label className="label">Making Charge (₹/g)</label><input type="number" className="input-field" value={form.makingChargePerGram} onChange={(e) => setForm({ ...form, makingChargePerGram: e.target.value })} /></div>
                <div><label className="label">Making Charge (Fixed ₹)</label><input type="number" className="input-field" value={form.makingChargeFixed} onChange={(e) => setForm({ ...form, makingChargeFixed: e.target.value })} /></div>
                <div><label className="label">Tag Price (₹)</label><input type="number" className="input-field" value={form.tagPrice} onChange={(e) => setForm({ ...form, tagPrice: e.target.value })} /></div>
                <div><label className="label">Quantity</label><input type="number" className="input-field" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
                <div><label className="label">Category</label><select className="input-field" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}><option value="">Select...</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div><label className="label">HSN Code</label><input className="input-field" value={form.hsnCode} onChange={(e) => setForm({ ...form, hsnCode: e.target.value })} /></div>
                <div><label className="label">HUID</label><input className="input-field" value={form.huid} onChange={(e) => setForm({ ...form, huid: e.target.value })} /></div>
                <div><label className="label">Barcode</label><input className="input-field" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} /></div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-surface-100">
                <button type="button" onClick={() => { setShowModal(false); setEditingItem(null); }} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editingItem ? 'Update' : 'Create'} Item</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
