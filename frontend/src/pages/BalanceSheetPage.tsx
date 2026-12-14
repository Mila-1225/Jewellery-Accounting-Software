import { useEffect, useState } from 'react';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { Scale, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';

export default function BalanceSheetPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/accounting/balance-sheet', { headers: { Authorization: `Bearer ${token}` } });
      setData(await res.json());
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" /></div>;

  return (
    <div>
      <Header title="Balance Sheet" subtitle="Assets, liabilities & equity" />

      {data && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="card text-center">
              <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center mx-auto mb-3"><TrendingUp size={20} className="text-emerald-600" /></div>
              <p className="text-[10px] text-surface-400 uppercase tracking-wider">Total Assets</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">₹{data.totalAssets.toLocaleString()}</p>
            </div>
            <div className="card text-center">
              <div className="w-11 h-11 bg-red-50 rounded-xl flex items-center justify-center mx-auto mb-3"><TrendingDown size={20} className="text-red-600" /></div>
              <p className="text-[10px] text-surface-400 uppercase tracking-wider">Total Liabilities</p>
              <p className="text-2xl font-bold text-red-700 mt-1">₹{data.totalLiabilities.toLocaleString()}</p>
            </div>
            <div className="card text-center">
              <div className="w-11 h-11 bg-brand-50 rounded-xl flex items-center justify-center mx-auto mb-3"><Scale size={20} className="text-brand-600" /></div>
              <p className="text-[10px] text-surface-400 uppercase tracking-wider">Net Equity</p>
              <p className="text-2xl font-bold text-brand-700 mt-1">₹{data.totalEquity.toLocaleString()}</p>
            </div>
          </div>

          {!data.balanced && (
            <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl mb-6 text-sm text-amber-700">
              <AlertTriangle size={18} /> Balance sheet is not balanced. Assets ≠ Liabilities + Equity.
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Assets */}
            <div className="card">
              <h3 className="font-bold text-surface-800 mb-4 flex items-center gap-2"><TrendingUp size={18} className="text-emerald-600" /> Assets</h3>
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-surface-400 uppercase tracking-wider">Current Assets</h4>
                {Object.entries(data.assets.currentAssets).map(([key, val]) => (
                  <div key={key} className="flex justify-between items-center py-2 border-b border-surface-100 last:border-0">
                    <span className="text-sm text-surface-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="font-semibold text-surface-800">₹{Number(val).toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between items-center pt-2 border-t-2 border-surface-300">
                  <span className="font-bold text-surface-900">Total Assets</span>
                  <span className="font-bold text-lg text-emerald-700">₹{data.totalAssets.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Liabilities */}
            <div className="card">
              <h3 className="font-bold text-surface-800 mb-4 flex items-center gap-2"><TrendingDown size={18} className="text-red-600" /> Liabilities & Equity</h3>
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-surface-400 uppercase tracking-wider">Current Liabilities</h4>
                {Object.entries(data.liabilities.currentLiabilities).map(([key, val]) => (
                  <div key={key} className="flex justify-between items-center py-2 border-b border-surface-100 last:border-0">
                    <span className="text-sm text-surface-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="font-semibold text-surface-800">₹{Number(val).toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between items-center py-2 border-b border-surface-100">
                  <span className="text-sm text-surface-600">Total Liabilities</span>
                  <span className="font-semibold text-red-700">₹{data.totalLiabilities.toLocaleString()}</span>
                </div>

                <h4 className="text-xs font-semibold text-surface-400 uppercase tracking-wider pt-2">Equity</h4>
                <div className="flex justify-between items-center py-2 border-b border-surface-100">
                  <span className="text-sm text-surface-600">Retained Earnings</span>
                  <span className="font-semibold text-surface-800">₹{data.equity.retainedEarnings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t-2 border-surface-300">
                  <span className="font-bold text-surface-900">Total Liabilities + Equity</span>
                  <span className="font-bold text-lg text-brand-700">₹{(data.totalLiabilities + data.totalEquity).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
