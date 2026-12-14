import { useEffect, useState } from 'react';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { BookOpen, Filter } from 'lucide-react';

export default function LedgerPage() {
  const [data, setData] = useState<any>(null);
  const [dateFrom, setDateFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [dateTo, setDateTo] = useState(new Date().toISOString().slice(0, 10));
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [activeTab, dateFrom, dateTo]);

  const load = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      let res;
      if (activeTab === 'general') {
        res = await fetch(`/api/accounting/general-ledger?from=${dateFrom}&to=${dateTo}`, { headers });
      } else if (activeTab === 'daybook') {
        res = await fetch(`/api/accounting/day-book?date=${dateFrom}`, { headers });
      } else {
        res = await fetch(`/api/accounting/cash-book?date=${dateFrom}`, { headers });
      }
      setData(await res.json());
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <Header title="Accounting Ledger" subtitle="General ledger, day book & cash book" />

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { key: 'general', label: 'General Ledger' },
          { key: 'daybook', label: 'Day Book' },
          { key: 'cashbook', label: 'Cash Book' },
        ].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === t.key ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-surface-600 hover:bg-surface-50 border border-surface-200'}`}>
            <BookOpen size={14} /> {t.label}
          </button>
        ))}
        <div className="flex gap-2 ml-auto">
          <input type="date" className="input-field w-auto text-sm" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <input type="date" className="input-field w-auto text-sm" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" /></div> : data && (
        <>
          {/* General Ledger */}
          {activeTab === 'general' && (
            <>
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="card"><p className="text-[10px] text-surface-400 uppercase">Total Debit</p><p className="text-xl font-bold text-emerald-700">₹{data.totalDebit.toLocaleString()}</p></div>
                <div className="card"><p className="text-[10px] text-surface-400 uppercase">Total Credit</p><p className="text-xl font-bold text-red-700">₹{data.totalCredit.toLocaleString()}</p></div>
                <div className="card"><p className="text-[10px] text-surface-400 uppercase">Balance</p><p className={`text-xl font-bold ${data.isBalanced ? 'text-emerald-700' : 'text-red-700'}`}>₹{Math.abs(data.totalDebit - data.totalCredit).toLocaleString()}</p></div>
              </div>

              {/* T-Accounts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {Object.entries(data.accounts || {}).map(([account, accData]: [string, any]) => (
                  <div key={account} className="card">
                    <h4 className="font-bold text-sm text-surface-800 mb-3 capitalize">{account.replace(/_/g, ' ')}</h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-emerald-50 rounded-lg p-3">
                        <p className="text-emerald-600 font-semibold mb-1">DEBIT</p>
                        <p className="text-lg font-bold text-emerald-800">₹{accData.totalDebit.toLocaleString()}</p>
                      </div>
                      <div className="bg-red-50 rounded-lg p-3">
                        <p className="text-red-600 font-semibold mb-1">CREDIT</p>
                        <p className="text-lg font-bold text-red-800">₹{accData.totalCredit.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Full entries table */}
              <div className="card">
                <h4 className="font-bold text-sm text-surface-800 mb-3">All Journal Entries</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="table-header"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Account</th><th className="px-4 py-3 text-right">Debit</th><th className="px-4 py-3 text-right">Credit</th><th className="px-4 py-3">By</th></tr></thead>
                    <tbody className="divide-y divide-surface-100">
                      {data.entries?.map((e: any) => (
                        <tr key={e.id} className="hover:bg-surface-50/50">
                          <td className="px-4 py-3 text-xs text-surface-500">{new Date(e.entryDate).toLocaleDateString('en-IN')}</td>
                          <td className="px-4 py-3 text-surface-800">{e.description}</td>
                          <td className="px-4 py-3"><span className="px-2 py-0.5 bg-surface-100 rounded text-xs">{e.referenceType || 'GENERAL'}</span></td>
                          <td className="px-4 py-3 text-right font-semibold text-emerald-700">{Number(e.debitAmount) > 0 ? `₹${Number(e.debitAmount).toLocaleString()}` : '-'}</td>
                          <td className="px-4 py-3 text-right font-semibold text-red-700">{Number(e.creditAmount) > 0 ? `₹${Number(e.creditAmount).toLocaleString()}` : '-'}</td>
                          <td className="px-4 py-3 text-xs text-surface-500">{e.createdBy?.name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* Day Book */}
          {activeTab === 'daybook' && (
            <div className="card">
              <div className="flex gap-4 mb-4">
                <div className="bg-emerald-50 px-5 py-3 rounded-xl"><p className="text-[10px] text-emerald-600 uppercase">Total Debit</p><p className="text-xl font-bold text-emerald-800">₹{data.totalDebit?.toLocaleString()}</p></div>
                <div className="bg-red-50 px-5 py-3 rounded-xl"><p className="text-[10px] text-red-600 uppercase">Total Credit</p><p className="text-xl font-bold text-red-800">₹{data.totalCredit?.toLocaleString()}</p></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="table-header"><th className="px-4 py-3">Time</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3 text-right">Debit</th><th className="px-4 py-3 text-right">Credit</th></tr></thead>
                  <tbody className="divide-y divide-surface-100">
                    {data.entries?.map((e: any) => (
                      <tr key={e.id} className="hover:bg-surface-50/50">
                        <td className="px-4 py-3 text-xs text-surface-500">{new Date(e.entryDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="px-4 py-3 text-surface-800">{e.description}</td>
                        <td className="px-4 py-3 text-surface-500">{e.customer?.name || '-'}</td>
                        <td className="px-4 py-3 text-right">{Number(e.debitAmount) > 0 ? `₹${Number(e.debitAmount).toLocaleString()}` : '-'}</td>
                        <td className="px-4 py-3 text-right">{Number(e.creditAmount) > 0 ? `₹${Number(e.creditAmount).toLocaleString()}` : '-'}</td>
                      </tr>
                    ))}
                    {(!data.entries || data.entries.length === 0) && <tr><td colSpan={5} className="px-4 py-8 text-center text-surface-400">No entries for this date</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Cash Book */}
          {activeTab === 'cashbook' && (
            <div className="card">
              <div className="flex gap-4 mb-4">
                <div className="bg-emerald-50 px-5 py-3 rounded-xl"><p className="text-[10px] text-emerald-600 uppercase">Cash In</p><p className="text-xl font-bold text-emerald-800">₹{data.totalIn?.toLocaleString()}</p></div>
                <div className="bg-red-50 px-5 py-3 rounded-xl"><p className="text-[10px] text-red-600 uppercase">Cash Out</p><p className="text-xl font-bold text-red-800">₹{data.totalOut?.toLocaleString()}</p></div>
                <div className="bg-brand-50 px-5 py-3 rounded-xl"><p className="text-[10px] text-brand-600 uppercase">Net Cash</p><p className="text-xl font-bold text-brand-800">₹{data.netCash?.toLocaleString()}</p></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="table-header"><th className="px-4 py-3">Time</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Description</th><th className="px-4 py-3 text-right">Amount</th></tr></thead>
                  <tbody className="divide-y divide-surface-100">
                    {data.entries?.map((e: any) => (
                      <tr key={e.id} className="hover:bg-surface-50/50">
                        <td className="px-4 py-3 text-xs text-surface-500">{new Date(e.entryDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs font-semibold ${e.type === 'IN' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{e.type}</span></td>
                        <td className="px-4 py-3 text-surface-800">{e.description}</td>
                        <td className="px-4 py-3 text-right font-semibold">₹{Number(e.amount).toLocaleString()}</td>
                      </tr>
                    ))}
                    {(!data.entries || data.entries.length === 0) && <tr><td colSpan={4} className="px-4 py-8 text-center text-surface-400">No cash entries for this date</td></tr>}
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
