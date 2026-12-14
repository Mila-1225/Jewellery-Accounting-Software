import { useEffect, useState } from 'react';
import { reportsApi } from '../api';
import { DashboardData } from '../types';
import Header from '../components/layout/Header';
import { TrendingUp, Package, ShoppingCart, IndianRupee, AlertTriangle, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#e09807', '#97a2be', '#10b981'];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsApi.dashboard()
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" />
    </div>
  );
  if (!data) return <div className="text-center text-surface-500 py-12">Failed to load dashboard</div>;

  const metalPieData = [
    { name: 'Gold', value: data.stock.goldValue },
    { name: 'Silver', value: data.stock.silverValue },
  ];

  return (
    <div>
      <Header title="Dashboard" subtitle="Overview of your jewellery business" />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon={ShoppingCart}
          label="Today's Sales"
          value={data.today.sales.toString()}
          sub="invoices"
          trend="up"
          color="blue"
        />
        <StatCard
          icon={IndianRupee}
          label="Today's Revenue"
          value={`₹${data.today.revenue.toLocaleString()}`}
          sub="collected"
          trend="up"
          color="brand"
        />
        <StatCard
          icon={Package}
          label="Stock Items"
          value={data.stock.itemCount.toString()}
          sub="in inventory"
          color="green"
        />
        <StatCard
          icon={IndianRupee}
          label="Total Stock Value"
          value={`₹${data.stock.totalValue.toLocaleString()}`}
          sub="at current rate"
          color="purple"
        />
      </div>

      {/* Rate Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="card group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-surface-500 uppercase tracking-wider">Gold Rate (24K / 10g)</p>
              <p className="text-3xl font-bold text-surface-900 mt-1">₹{data.stock.goldRate.toLocaleString()}</p>
              <div className="flex gap-3 mt-2">
                <span className="text-xs text-surface-500">22K: <span className="font-semibold text-surface-700">₹{(data.stock.goldRate * 0.916).toLocaleString()}</span></span>
                <span className="text-xs text-surface-500">18K: <span className="font-semibold text-surface-700">₹{(data.stock.goldRate * 0.75).toLocaleString()}</span></span>
              </div>
            </div>
            <div className="w-10 h-10 bg-brand-50 rounded-xl flex items-center justify-center group-hover:bg-brand-100 transition-colors">
              <TrendingUp size={20} className="text-brand-500" />
            </div>
          </div>
        </div>
        <div className="card group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-surface-500 uppercase tracking-wider">Silver Rate (10g)</p>
              <p className="text-3xl font-bold text-surface-900 mt-1">₹{data.stock.silverRate.toLocaleString()}</p>
              <div className="flex gap-3 mt-2">
                <span className="text-xs text-surface-500">Per kg: <span className="font-semibold text-surface-700">₹{(data.stock.silverRate * 10).toLocaleString()}</span></span>
              </div>
            </div>
            <div className="w-10 h-10 bg-surface-100 rounded-xl flex items-center justify-center group-hover:bg-surface-200 transition-colors">
              <TrendingUp size={20} className="text-surface-500" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Rate Trend Chart */}
        <div className="lg:col-span-2 card">
          <h3 className="text-sm font-semibold text-surface-700 mb-4">Gold Rate Trend (30 Days)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.rateTrend.map((r) => ({
              date: new Date(r.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
              rate: r.baseRatePer10g,
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#7f89a8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#7f89a8' }} domain={['dataMin - 500', 'dataMax + 500']} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: '1px solid #e5e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.07)' }}
                formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Rate/10g']}
              />
              <Line type="monotone" dataKey="rate" stroke="#e09807" strokeWidth={2.5} dot={{ r: 4, fill: '#e09807', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Metal Split */}
        <div className="card">
          <h3 className="text-sm font-semibold text-surface-700 mb-4">Stock by Metal</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={metalPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value">
                {metalPieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip formatter={(v: any) => `₹${Number(v).toLocaleString()}`} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-brand-500" />
                <span className="text-sm text-surface-600">Gold</span>
              </div>
              <span className="text-sm font-semibold">₹{data.stock.goldValue.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-surface-400" />
                <span className="text-sm text-surface-600">Silver</span>
              </div>
              <span className="text-sm font-semibold">₹{data.stock.silverValue.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Selling */}
        <div className="card">
          <h3 className="text-sm font-semibold text-surface-700 mb-4">Top Selling Items</h3>
          <div className="space-y-3">
            {data.topSelling.length === 0 && <p className="text-surface-400 text-sm py-4 text-center">No sales recorded yet</p>}
            {data.topSelling.map((item, i) => (
              <div key={i} className="flex items-center justify-between py-2.5 border-b border-surface-100 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-surface-100 rounded-lg flex items-center justify-center text-xs font-bold text-surface-500">
                    {i + 1}
                  </div>
                  <div>
                    <span className="text-sm font-medium text-surface-800">{item.name}</span>
                    <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${item.metal === 'GOLD' ? 'bg-brand-50 text-brand-600' : 'bg-surface-100 text-surface-600'}`}>
                      {item.metal}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold">₹{item.revenue.toLocaleString()}</div>
                  <div className="text-[10px] text-surface-400">{item.count} sold</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock */}
        <div className="card">
          <h3 className="text-sm font-semibold text-surface-700 mb-4 flex items-center gap-2">
            <AlertTriangle size={14} className="text-amber-500" />
            Low Stock Alerts
          </h3>
          <div className="space-y-3">
            {data.lowStockItems.length === 0 && <p className="text-surface-400 text-sm py-4 text-center">All items well stocked</p>}
            {data.lowStockItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2.5 border-b border-surface-100 last:border-0">
                <div>
                  <div className="text-sm font-medium text-surface-800">{item.name}</div>
                  <div className="text-xs text-surface-400">{item.itemCode} &middot; {item.metalType}</div>
                </div>
                <div className={`px-2.5 py-1 rounded-lg text-xs font-bold ${item.quantity <= 1 ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>
                  {item.quantity} left
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, trend, color }: {
  icon: any;
  label: string;
  value: string;
  sub?: string;
  trend?: 'up' | 'down';
  color: string;
}) {
  const colorMap: Record<string, { bg: string; icon: string; ring: string }> = {
    blue: { bg: 'bg-blue-50', icon: 'text-blue-600', ring: 'ring-blue-100' },
    brand: { bg: 'bg-brand-50', icon: 'text-brand-600', ring: 'ring-brand-100' },
    green: { bg: 'bg-emerald-50', icon: 'text-emerald-600', ring: 'ring-emerald-100' },
    purple: { bg: 'bg-purple-50', icon: 'text-purple-600', ring: 'ring-purple-100' },
  };
  const c = colorMap[color] || colorMap.blue;

  return (
    <div className="card group">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-surface-500 uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold text-surface-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-surface-400 mt-0.5">{sub}</p>}
        </div>
        <div className={`w-10 h-10 ${c.bg} rounded-xl flex items-center justify-center ring-1 ${c.ring} group-hover:scale-110 transition-transform`}>
          <Icon size={18} className={c.icon} />
        </div>
      </div>
    </div>
  );
}
