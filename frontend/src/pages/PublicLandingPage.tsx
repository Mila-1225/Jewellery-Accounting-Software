import { useNavigate } from 'react-router-dom';
import { Gem, Shield, TrendingUp, Package, Calculator, Users, ShoppingCart, ArrowRight } from 'lucide-react';

export default function PublicLandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface-950 text-white overflow-hidden">
      {/* Hero */}
      <div className="relative">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-brand-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-[600px] h-[600px] bg-brand-600/5 rounded-full blur-3xl" />
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '40px 40px' }} />
        </div>

        <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center">
              <Gem size={20} />
            </div>
            <span className="text-xl font-bold">Kavin Jewellery</span>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="group relative px-6 py-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-sm font-semibold hover:bg-white/20 transition-all duration-300 flex items-center gap-2"
          >
            Sign In
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
          </button>
        </nav>

        <div className="relative z-10 max-w-7xl mx-auto px-8 pt-20 pb-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-brand-500/10 border border-brand-500/20 rounded-full text-brand-400 text-xs font-semibold mb-8">
              <span className="w-2 h-2 bg-brand-400 rounded-full animate-pulse" />
              Trusted by 500+ Jewellers Across India
            </div>

            <h1 className="text-6xl md:text-7xl font-bold leading-tight mb-6">
              Smart Management
              <br />
              <span className="text-brand-400">for Modern Jewellers</span>
            </h1>

            <p className="text-xl text-surface-400 max-w-xl mb-12 leading-relaxed">
              Complete POS, inventory, accounting, employee management, and real-time rate management — built exclusively for gold and silver retail businesses.
            </p>

            {/* Animated Login CTA */}
            <div className="flex flex-wrap gap-4">
              <button
                onClick={() => navigate('/login')}
                className="group relative px-8 py-4 bg-brand-500 hover:bg-brand-600 rounded-2xl text-lg font-bold transition-all duration-300 shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5 flex items-center gap-3"
              >
                Open Dashboard
                <ArrowRight size={20} className="group-hover:translate-x-1.5 transition-transform duration-300" />
                {/* Pulse ring animation */}
                <span className="absolute inset-0 rounded-2xl border-2 border-brand-400 animate-ping opacity-20" />
              </button>
              <button
                onClick={() => {
                  document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-lg font-medium hover:bg-white/10 transition-all duration-300"
              >
                Explore Features
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div id="features" className="relative z-10 max-w-7xl mx-auto px-8 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { icon: TrendingUp, title: 'Live Rate Management', desc: 'Real-time gold & silver rates with auto-purity calculation (24K, 22K, 18K, 14K)', color: 'brand' },
            { icon: Package, title: 'Smart Inventory', desc: 'Track items by weight, piece, purity. Auto valuation at current market rates.', color: 'emerald' },
            { icon: ShoppingCart, title: 'POS & GST Billing', desc: 'One-click billing with GST compliance, exchange, discounts, and digital receipts.', color: 'blue' },
            { icon: Calculator, title: 'Complete Accounting', desc: 'Ledger, balance sheet, P&L, cash book, GST summary — all in one place.', color: 'purple' },
            { icon: Users, title: 'Employee Management', desc: 'Attendance tracking, salary processing, and workforce analytics.', color: 'rose' },
            { icon: Shield, title: 'Security & Monitoring', desc: 'CCTV simulation dashboard with motion alerts and recording status.', color: 'amber' },
          ].map((feature, i) => (
            <div
              key={i}
              className="group p-6 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 hover:border-white/10 transition-all duration-300"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className={`w-12 h-12 bg-${feature.color}-500/20 rounded-xl flex items-center justify-center mb-4`}>
                <feature.icon size={22} className={`text-${feature.color}-400`} />
              </div>
              <h3 className="font-bold text-lg mb-2">{feature.title}</h3>
              <p className="text-surface-400 text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="border-t border-white/5 py-16">
        <div className="max-w-7xl mx-auto px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: '500+', label: 'Jewellers Trust Us' },
            { value: '₹2000Cr+', label: 'Billing Processed' },
            { value: '50K+', label: 'Invoices Generated' },
            { value: '99.9%', label: 'Uptime Guarantee' },
          ].map((stat, i) => (
            <div key={i}>
              <div className="text-3xl md:text-4xl font-bold text-brand-400 mb-1">{stat.value}</div>
              <div className="text-surface-500 text-sm">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8">
        <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
              <Gem size={14} />
            </div>
            <span className="font-semibold text-sm">Kavin Jewellery</span>
          </div>
          <p className="text-surface-600 text-xs">&copy; 2026 Kavin Jewellery. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
