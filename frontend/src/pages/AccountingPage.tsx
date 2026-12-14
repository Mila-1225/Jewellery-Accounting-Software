import { useEffect, useState } from 'react';
import { accountingApi } from '../api';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { BookOpen, Wallet, FileText, TrendingDown } from 'lucide-react';

export default function AccountingPage() {
  const [activeTab, setActiveTab] = useState('daybook');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [dayBook, setDayBook] = useState<any>(null);
  const [cashBook, setCashBook] = useState<any>(null);
  const [salesSummary, setSalesSummary] = useState<any>(null);
  const [expenses, setExpenses] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const tabs = [
    { key: 'daybook', label: 'Day Book', icon: BookOpen },
    { key: 'cashbook', label: 'Cash Book', icon: Wallet },
    { key: 'sales', label: 'Sales Summary', icon: FileText },
    { key: 'expenses', label: 'Expenses', icon: TrendingDown },
  ];

  useEffect(() => { loadTab(); }, [activeTab, date]);

  const loadTab = async () => {
    setLoading(true);
    try {
      if (activeTab === 'daybook') { const r = await accountingApi.dayBook({ date }); setDayBook(r.data); }
      else if (activeTab === 'cashbook') { const r = await accountingApi.cashBook({ date }); setCashBook(r.data); }
      else if (activeTab === 'sales') { const r = await accountingApi.salesSummary({ from: date, to: date }); setSalesSummary(r.data); }
      else if (activeTab === 'expenses') { const r = await accountingApi.expenses({ from: date, to: date }); setExpenses(r.data); }
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <Header title="Accounting" subtitle="Financial records and summaries" />
      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === t.key ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-surface-600 hover:bg-surface-50 border border-surface-200'}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
        <input type="date" className="input-field w-auto ml-auto" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" /></div> : (
        <>
          {activeTab === 'daybook' && dayBook && (
            <div className="card">
              <div className="flex gap-4 mb-4">
                <div className="bg-blue-50 px-4 py-2.5 rounded-xl"><span className="text-xs text-surface-500">Debit</span> <strong className="text-blue-700">₹{dayBook.totalDebit.toLocaleString()}</strong></div>
                <div className="bg-emerald-50 px-4 py-2.5 rounded-xl"><span className="text-xs text-surface-500">Credit</span> <strong className="text-emerald-700">₹{dayBook.totalCredit.toLocaleString()}</strong></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="table-header"><th className="px-4 py-3">Time</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3 text-right">Debit</th><th className="px-4 py-3 text-right">Credit</th></tr></thead>
                  <tbody className="divide-y divide-surface-100">
                    {dayBook.entries?.map((e: any) => (
                      <tr key={e.id} className="hover:bg-surface-50/50">
                        <td className="px-4 py-3 text-surface-500 text-xs">{new Date(e.entryDate).toLocaleTimeString('en-IN')}</td>
                        <td className="px-4 py-3 text-surface-700">{e.description}</td>
                        <td className="px-4 py-3 text-surface-500">{e.customer?.name || '-'}</td>
                        <td className="px-4 py-3 text-right text-red-600 font-medium">{Number(e.debitAmount) > 0 ? `₹${Number(e.debitAmount).toLocaleString()}` : '-'}</td>
                        <td className="px-4 py-3 text-right text-emerald-600 font-medium">{Number(e.creditAmount) > 0 ? `₹${Number(e.creditAmount).toLocaleString()}` : '-'}</td>
                      </tr>
                    ))}
                    {dayBook.entries?.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-surface-400">No entries for this date</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'cashbook' && cashBook && (
            <div className="card">
              <div className="flex gap-4 mb-4">
                <div className="bg-emerald-50 px-4 py-2.5 rounded-xl"><span className="text-xs text-surface-500">In</span> <strong className="text-emerald-700">₹{cashBook.totalIn.toLocaleString()}</strong></div>
                <div className="bg-red-50 px-4 py-2.5 rounded-xl"><span className="text-xs text-surface-500">Out</span> <strong className="text-red-700">₹{cashBook.totalOut.toLocaleString()}</strong></div>
                <div className="bg-blue-50 px-4 py-2.5 rounded-xl"><span className="text-xs text-surface-500">Net</span> <strong className="text-blue-700">₹{cashBook.netCash.toLocaleString()}</strong></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="table-header"><th className="px-4 py-3">Time</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Description</th><th className="px-4 py-3 text-right">Amount</th></tr></thead>
                  <tbody className="divide-y divide-surface-100">
                    {cashBook.entries?.map((e: any) => (
                      <tr key={e.id} className="hover:bg-surface-50/50">
                        <td className="px-4 py-3 text-surface-500 text-xs">{new Date(e.entryDate).toLocaleTimeString('en-IN')}</td>
                        <td className="px-4 py-3"><span className={`px-2 py-1 rounded-lg text-xs font-semibold ${e.type === 'IN' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{e.type}</span></td>
                        <td className="px-4 py-3 text-surface-700">{e.description}</td>
                        <td className="px-4 py-3 text-right font-semibold text-surface-800">₹{Number(e.amount).toLocaleString()}</td>
                      </tr>
                    ))}
                    {cashBook.entries?.length === 0 && <tr><td colSpan={4} className="text-center py-8 text-surface-400">No entries</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'sales' && salesSummary && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="card"><p className="text-xs text-surface-500 uppercase tracking-wider">Invoices</p><p className="text-2xl font-bold text-surface-900 mt-1">{salesSummary.totalSales}</p></div>
              <div className="card"><p className="text-xs text-surface-500 uppercase tracking-wider">Revenue</p><p className="text-2xl font-bold text-surface-900 mt-1">₹{salesSummary.totalRevenue.toLocaleString()}</p></div>
              <div className="card"><p className="text-xs text-surface-500 uppercase tracking-wider">GST</p><p className="text-2xl font-bold text-surface-900 mt-1">₹{salesSummary.totalGst.toLocaleString()}</p></div>
              <div className="card"><p className="text-xs text-surface-500 uppercase tracking-wider">Discounts</p><p className="text-2xl font-bold text-surface-900 mt-1">₹{salesSummary.totalDiscount.toLocaleString()}</p></div>
            </div>
          )}

          {activeTab === 'expenses' && expenses && (
            <div className="card">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-surface-800">Expenses</h3>
                <span className="text-lg font-bold text-surface-900">Total: ₹{expenses.total.toLocaleString()}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="table-header"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Description</th><th className="px-4 py-3 text-right">Amount</th></tr></thead>
                  <tbody className="divide-y divide-surface-100">
                    {expenses.expenses?.map((e: any) => (
                      <tr key={e.id} className="hover:bg-surface-50/50">
                        <td className="px-4 py-3 text-surface-600">{new Date(e.expenseDate).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3"><span className="bg-surface-100 text-surface-600 px-2 py-1 rounded-lg text-xs font-medium">{e.category}</span></td>
                        <td className="px-4 py-3 text-surface-700">{e.description}</td>
                        <td className="px-4 py-3 text-right font-semibold text-surface-800">₹{Number(e.amount).toLocaleString()}</td>
                      </tr>
                    ))}
                    {expenses.expenses?.length === 0 && <tr><td colSpan={4} className="text-center py-8 text-surface-400">No expenses</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
