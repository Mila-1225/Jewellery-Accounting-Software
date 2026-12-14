import { useEffect, useState } from 'react';
import { reportsApi, accountingApi } from '../api';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { FileText, Package, TrendingUp } from 'lucide-react';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('sales');
  const [dateRange, setDateRange] = useState({ from: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10) });
  const [salesRegister, setSalesRegister] = useState<any>(null);
  const [stockAging, setStockAging] = useState<any>(null);
  const [profitLoss, setProfitLoss] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadReport(); }, [activeTab, dateRange]);

  const loadReport = async () => {
    setLoading(true);
    try {
      if (activeTab === 'sales') { const r = await reportsApi.salesRegister({ from: dateRange.from, to: dateRange.to }); setSalesRegister(r.data); }
      else if (activeTab === 'aging') { const r = await reportsApi.stockAging(); setStockAging(r.data); }
      else if (activeTab === 'pnl') { const r = await accountingApi.profitLoss({ from: dateRange.from, to: dateRange.to }); setProfitLoss(r.data); }
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <Header title="Reports" subtitle="Business analytics and insights" />
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { key: 'sales', label: 'Sales Register', icon: FileText },
          { key: 'aging', label: 'Stock Aging', icon: Package },
          { key: 'pnl', label: 'Profit & Loss', icon: TrendingUp },
        ].map((t) => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === t.key ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-surface-600 hover:bg-surface-50 border border-surface-200'}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
        {activeTab !== 'aging' && (
          <div className="flex gap-2 ml-auto">
            <input type="date" className="input-field w-auto text-sm" value={dateRange.from} onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })} />
            <input type="date" className="input-field w-auto text-sm" value={dateRange.to} onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })} />
          </div>
        )}
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" /></div> : (
        <>
          {activeTab === 'sales' && salesRegister && (
            <div className="card">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-xl"><p className="text-[10px] text-surface-500 uppercase tracking-wider">Invoices</p><p className="text-2xl font-bold text-blue-900 mt-1">{salesRegister.summary.totalInvoices}</p></div>
                <div className="bg-brand-50 p-4 rounded-xl"><p className="text-[10px] text-surface-500 uppercase tracking-wider">Revenue</p><p className="text-2xl font-bold text-brand-900 mt-1">₹{salesRegister.summary.totalAmount.toLocaleString()}</p></div>
                <div className="bg-emerald-50 p-4 rounded-xl"><p className="text-[10px] text-surface-500 uppercase tracking-wider">GST</p><p className="text-2xl font-bold text-emerald-900 mt-1">₹{salesRegister.summary.totalGst.toLocaleString()}</p></div>
                <div className="bg-purple-50 p-4 rounded-xl"><p className="text-[10px] text-surface-500 uppercase tracking-wider">Discounts</p><p className="text-2xl font-bold text-purple-900 mt-1">₹{salesRegister.summary.totalDiscount.toLocaleString()}</p></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="table-header"><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3 text-right">GST</th><th className="px-4 py-3">Status</th></tr></thead>
                  <tbody className="divide-y divide-surface-100">
                    {salesRegister.invoices?.map((inv: any) => (
                      <tr key={inv.id} className="hover:bg-surface-50/50">
                        <td className="px-4 py-3 font-mono text-xs text-surface-500">{inv.invoiceNumber}</td>
                        <td className="px-4 py-3 text-surface-600">{new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3 text-surface-800">{inv.customer?.name || 'Walk-in'}</td>
                        <td className="px-4 py-3 text-right font-semibold">₹{Number(inv.totalAmount).toLocaleString()}</td>
                        <td className="px-4 py-3 text-right text-surface-600">₹{Number(inv.gstAmount).toLocaleString()}</td>
                        <td className="px-4 py-3"><span className={`px-2 py-1 rounded-lg text-xs font-semibold ${inv.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{inv.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'aging' && stockAging && (
            <div className="card">
              <div className="flex flex-wrap gap-3 mb-6">
                {Object.entries(stockAging.buckets).map(([bucket, count]) => (
                  <div key={bucket} className="bg-surface-50 px-5 py-3 rounded-xl text-center">
                    <p className="text-2xl font-bold text-surface-900">{count as number}</p>
                    <p className="text-[10px] text-surface-400 uppercase tracking-wider mt-0.5">{bucket}</p>
                  </div>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="table-header"><th className="px-4 py-3">Item</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Metal</th><th className="px-4 py-3">Qty</th><th className="px-4 py-3">Age (days)</th><th className="px-4 py-3">Bucket</th></tr></thead>
                  <tbody className="divide-y divide-surface-100">
                    {stockAging.items?.map((item: any) => (
                      <tr key={item.id} className="hover:bg-surface-50/50">
                        <td className="px-4 py-3 font-medium text-surface-800">{item.name}</td>
                        <td className="px-4 py-3 text-surface-500 text-xs">{item.category}</td>
                        <td className="px-4 py-3"><span className={`px-2 py-1 rounded-lg text-xs font-semibold ${item.metalType === 'GOLD' ? 'bg-brand-50 text-brand-600' : 'bg-surface-100 text-surface-600'}`}>{item.metalType}</span></td>
                        <td className="px-4 py-3 text-surface-700">{item.quantity}</td>
                        <td className="px-4 py-3 text-surface-700">{item.ageDays}</td>
                        <td className="px-4 py-3 text-xs text-surface-500">{item.ageBucket}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'pnl' && profitLoss && (
            <div className="card">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-emerald-50 p-6 rounded-xl"><h4 className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Revenue</h4><p className="text-3xl font-bold text-emerald-900 mt-2">₹{profitLoss.revenue.toLocaleString()}</p></div>
                <div className="bg-red-50 p-6 rounded-xl"><h4 className="text-xs font-semibold text-red-700 uppercase tracking-wider">Expenses</h4><p className="text-3xl font-bold text-red-900 mt-2">₹{profitLoss.totalExpenses.toLocaleString()}</p></div>
                <div className={`${profitLoss.netProfit >= 0 ? 'bg-blue-50' : 'bg-red-50'} p-6 rounded-xl`}>
                  <h4 className={`text-xs font-semibold uppercase tracking-wider ${profitLoss.netProfit >= 0 ? 'text-blue-700' : 'text-red-700'}`}>Net Profit</h4>
                  <p className={`text-3xl font-bold mt-2 ${profitLoss.netProfit >= 0 ? 'text-blue-900' : 'text-red-900'}`}>₹{profitLoss.netProfit.toLocaleString()}</p>
                  <p className="text-xs text-surface-500 mt-1">Margin: {profitLoss.margin}%</p>
                </div>
              </div>
              {Object.keys(profitLoss.expensesByCategory).length > 0 && (
                <div className="mt-6">
                  <h4 className="font-semibold text-sm text-surface-700 mb-3">Expense Breakdown</h4>
                  <div className="space-y-2">
                    {Object.entries(profitLoss.expensesByCategory).map(([cat, amount]) => (
                      <div key={cat} className="flex justify-between items-center py-2.5 border-b border-surface-100 last:border-0">
                        <span className="text-sm text-surface-700 capitalize">{cat}</span>
                        <span className="font-semibold text-surface-800">₹{Number(amount).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
