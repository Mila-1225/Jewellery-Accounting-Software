import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Gem, ArrowRight, Shield, TrendingUp, Package } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-surface-950 via-surface-900 to-brand-950 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-brand-400 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-brand-500 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-brand-500 rounded-2xl flex items-center justify-center">
              <Gem size={24} />
            </div>
            <span className="text-2xl font-bold">Kavin Jewellery</span>
          </div>
          <h2 className="text-4xl font-bold leading-tight mb-4">
            Smart Management<br />for Modern Jewellers
          </h2>
          <p className="text-surface-300 text-lg mb-10 max-w-md">
            Complete POS, inventory, accounting and rate management — built for gold and silver retail businesses.
          </p>
          <div className="space-y-4">
            {[
              { icon: TrendingUp, text: 'Live Gold & Silver Rate Management' },
              { icon: Package, text: 'Real-time Inventory & Stock Valuation' },
              { icon: Shield, text: 'GST-compliant Billing & Accounting' },
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 bg-brand-500/20 rounded-lg flex items-center justify-center">
                  <feature.icon size={16} className="text-brand-400" />
                </div>
                <span className="text-surface-300">{feature.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center">
              <Gem size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold text-surface-900">Kavin Jewellery</span>
          </div>

          <h1 className="text-2xl font-bold text-surface-900 mb-1">Welcome back</h1>
          <p className="text-surface-500 mb-8">Sign in to your account to continue</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pr-11"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-2.5 text-surface-400 hover:text-surface-600 transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 text-base flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
              ) : (
                <>
                  Sign In
                  <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 p-4 bg-surface-50 rounded-xl border border-surface-100">
            <p className="text-xs font-semibold text-surface-600 mb-2">Demo Credentials</p>
            <div className="space-y-1.5 text-xs text-surface-500">
              <p><span className="font-medium text-surface-700">Admin:</span> admin@kavinjewellery.com / admin123</p>
              <p><span className="font-medium text-surface-700">Manager:</span> manager@kavinjewellery.com / manager123</p>
              <p><span className="font-medium text-surface-700">Cashier:</span> cashier@kavinjewellery.com / cashier123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
