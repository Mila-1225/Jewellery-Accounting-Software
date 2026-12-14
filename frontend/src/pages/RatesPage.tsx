import { useEffect, useState } from 'react';
import { ratesApi } from '../api';
import { RateFixing } from '../types';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { TrendingUp, History, Save, RefreshCw, Sparkles } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function RatesPage() {
  const [todayRates, setTodayRates] = useState<RateFixing[]>([]);
  const [history, setHistory] = useState<RateFixing[]>([]);
  const [loading, setLoading] = useState(true);
  const [goldRate, setGoldRate] = useState('');
  const [silverRate, setSilverRate] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'fix' | 'history'>('fix');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [todayRes, historyRes] = await Promise.all([
        ratesApi.today(),
        ratesApi.history({ metalType: 'GOLD', limit: 30 }),
      ]);
      setTodayRates(todayRes.data);
      setHistory(historyRes.data);
      const gold = todayRes.data.find((r: RateFixing) => r.metalType === 'GOLD');
      const silver = todayRes.data.find((r: RateFixing) => r.metalType === 'SILVER');
      if (gold) setGoldRate(String(gold.baseRatePer10g));
      if (silver) setSilverRate(String(silver.baseRatePer10g));
    } catch { toast.error('Failed to load rates'); }
    finally { setLoading(false); }
  };

  const handleSaveRates = async () => {
    if (!goldRate || !silverRate) { toast.error('Please enter both rates'); return; }
    setSaving(true);
    try {
      await ratesApi.bulkFix({
        rates: [
          { metalType: 'GOLD', baseRatePer10g: parseFloat(goldRate) },
          { metalType: 'SILVER', baseRatePer10g: parseFloat(silverRate) },
        ],
      });
      toast.success('Rates updated successfully!');
      loadData();
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  const goldHistory = history
    .filter((r) => r.metalType === 'GOLD')
    .map((r) => ({ date: new Date(r.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), rate: r.baseRatePer10g }))
    .reverse();

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" /></div>;

  const gold = todayRates.find((r) => r.metalType === 'GOLD');
  const silver = todayRates.find((r) => r.metalType === 'SILVER');

  return (
    <div>
      <Header title="Rate Management" subtitle="Fix and track daily gold & silver rates" />

      {/* Current Rates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="card group relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-50 rounded-full -translate-y-16 translate-x-16 opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
                <TrendingUp size={14} className="text-white" />
              </div>
              <span className="text-sm font-semibold text-surface-700">Gold (24K Fine)</span>
            </div>
            <p className="text-4xl font-bold text-surface-900">₹{gold?.baseRatePer10g.toLocaleString() || '--'}</p>
            <p className="text-xs text-surface-500 mt-1">per 10 grams</p>
            <div className="grid grid-cols-3 gap-2 mt-4">
              {[['22K/g', gold?.rate22KPerGram], ['18K/g', gold?.rate18KPerGram], ['14K/g', gold?.rate14KPerGram]].map(([label, val]) => (
                <div key={label} className="bg-surface-50 rounded-lg p-2 text-center">
                  <span className="text-[10px] text-surface-400 uppercase">{label}</span>
                  <p className="text-sm font-bold text-surface-800">₹{Number(val || 0).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card group relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-surface-100 rounded-full -translate-y-16 translate-x-16 opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 bg-surface-500 rounded-lg flex items-center justify-center">
                <TrendingUp size={14} className="text-white" />
              </div>
              <span className="text-sm font-semibold text-surface-700">Silver (999 Fine)</span>
            </div>
            <p className="text-4xl font-bold text-surface-900">₹{silver?.baseRatePer10g.toLocaleString() || '--'}</p>
            <p className="text-xs text-surface-500 mt-1">per 10 grams</p>
            <div className="mt-4 bg-surface-50 rounded-lg p-2 text-center">
              <span className="text-[10px] text-surface-400 uppercase">Per Kg</span>
              <p className="text-lg font-bold text-surface-800">₹{silver?.rateSilverPerKg?.toLocaleString() || '--'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {[
          { key: 'fix' as const, label: "Fix Today's Rate", icon: Save },
          { key: 'history' as const, label: 'Rate History', icon: History },
        ].map((tab) => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${activeTab === tab.key ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-surface-600 hover:bg-surface-50 border border-surface-200'}`}>
            <tab.icon size={15} /> {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'fix' && (
        <div className="card">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles size={18} className="text-brand-500" />
            <h3 className="text-lg font-semibold text-surface-900">Set Today's Rates</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <label className="label">Gold Rate per 10 grams (24K)</label>
              <div className="relative">
                <span className="absolute left-4 top-3 text-surface-400 font-medium">₹</span>
                <input type="number" className="input-field pl-9 text-xl font-bold py-3" placeholder="63500" value={goldRate} onChange={(e) => setGoldRate(e.target.value)} />
              </div>
              {goldRate && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[['Per gram', (parseFloat(goldRate) / 10)], ['22K/g', (parseFloat(goldRate) / 10) * 0.916], ['18K/g', (parseFloat(goldRate) / 10) * 0.75]].map(([l, v]) => (
                    <div key={l as string} className="bg-surface-50 rounded-lg p-2 text-center">
                      <span className="text-[10px] text-surface-400">{l}</span>
                      <p className="text-sm font-bold text-surface-700">₹{(v as number).toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="label">Silver Rate per 10 grams</label>
              <div className="relative">
                <span className="absolute left-4 top-3 text-surface-400 font-medium">₹</span>
                <input type="number" className="input-field pl-9 text-xl font-bold py-3" placeholder="780" value={silverRate} onChange={(e) => setSilverRate(e.target.value)} />
              </div>
              {silverRate && (
                <div className="mt-3 bg-surface-50 rounded-lg p-2 text-center">
                  <span className="text-[10px] text-surface-400">Per Kg</span>
                  <p className="text-lg font-bold text-surface-700">₹{(parseFloat(silverRate) * 10).toLocaleString()}</p>
                </div>
              )}
            </div>
          </div>
          <button onClick={handleSaveRates} disabled={saving} className="mt-8 btn-primary flex items-center gap-2 py-3 px-6">
            {saving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? 'Publishing...' : 'Publish Rates for Today'}
          </button>
        </div>
      )}

      {activeTab === 'history' && (
        <div>
          <div className="card mb-6">
            <h3 className="text-sm font-semibold text-surface-700 mb-4">Gold Rate Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={goldHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#7f89a8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#7f89a8' }} domain={['dataMin - 500', 'dataMax + 500']} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e5e8f0' }} formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Rate/10g']} />
                <Line type="monotone" dataKey="rate" stroke="#e09807" strokeWidth={2.5} dot={{ r: 4, fill: '#e09807', strokeWidth: 2, stroke: '#fff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-surface-700 mb-4">Rate History</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-header">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Metal</th>
                    <th className="px-4 py-3">Base Rate (10g)</th>
                    <th className="px-4 py-3">24K/g</th>
                    <th className="px-4 py-3">22K/g</th>
                    <th className="px-4 py-3">Set By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {history.slice(0, 15).map((rate) => (
                    <tr key={rate.id} className="hover:bg-surface-50/50 transition-colors">
                      <td className="px-4 py-3 text-surface-600">{new Date(rate.date).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${rate.metalType === 'GOLD' ? 'bg-brand-50 text-brand-600' : 'bg-surface-100 text-surface-600'}`}>
                          {rate.metalType}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-surface-900">₹{Number(rate.baseRatePer10g).toLocaleString()}</td>
                      <td className="px-4 py-3 text-surface-600">₹{Number(rate.rate24KPerGram).toLocaleString()}</td>
                      <td className="px-4 py-3 text-surface-600">₹{Number(rate.rate22KPerGram).toLocaleString()}</td>
                      <td className="px-4 py-3 text-surface-400 text-xs">{rate.createdBy?.name || 'System'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
