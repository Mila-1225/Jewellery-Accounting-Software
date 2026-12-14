import { useEffect, useState, useCallback } from 'react';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { CreditCard, Smartphone, Banknote, Building, CheckCircle, XCircle, Clock, RefreshCw, ArrowUpDown } from 'lucide-react';

const methods = [
  { key: 'UPI', label: 'UPI', icon: Smartphone, color: 'emerald', desc: 'Google Pay, PhonePe, Paytm' },
  { key: 'CASH', label: 'Cash', icon: Banknote, color: 'brand', desc: 'Physical cash payment' },
  { key: 'CARD', label: 'Card', icon: CreditCard, color: 'blue', desc: 'Debit / Credit card' },
  { key: 'EMI', label: 'EMI', icon: ArrowUpDown, color: 'purple', desc: 'Monthly installments' },
  { key: 'BANK_TRANSFER', label: 'Bank Transfer', icon: Building, color: 'amber', desc: 'NEFT / RTGS / IMPS' },
];

const statusConfig: Record<string, { icon: any; color: string; label: string }> = {
  SUCCESS: { icon: CheckCircle, color: 'text-emerald-600 bg-emerald-50', label: 'Success' },
  FAILED: { icon: XCircle, color: 'text-red-600 bg-red-50', label: 'Failed' },
  PENDING: { icon: Clock, color: 'text-amber-600 bg-amber-50', label: 'Pending' },
  PROCESSING: { icon: RefreshCw, color: 'text-blue-600 bg-blue-50', label: 'Processing' },
  REFUNDED: { icon: ArrowUpDown, color: 'text-purple-600 bg-purple-50', label: 'Refunded' },
};

export default function PaymentSimPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [selectedMethod, setSelectedMethod] = useState('UPI');
  const [amount, setAmount] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [bankName, setBankName] = useState('');
  const [emiMonths, setEmiMonths] = useState('12');
  const [emiRate, setEmiRate] = useState('12');
  const [processing, setProcessing] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [pRes, sRes] = await Promise.all([
        fetch('/api/payments', { headers }).then(r => r.json()),
        fetch('/api/payments/stats/overview', { headers }).then(r => r.json()),
      ]);
      setPayments(pRes);
      setStats(sRes);
    } catch { toast.error('Failed to load'); }
  };

  const simulatePayment = async () => {
    if (!amount || Number(amount) <= 0) { toast.error('Enter valid amount'); return; }
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      const body: any = {
        amount: parseFloat(amount),
        paymentMethod: selectedMethod,
        customerName: customerName || 'Walk-in Customer',
        upiId: selectedMethod === 'UPI' ? upiId : undefined,
        cardLast4: selectedMethod === 'CARD' ? cardLast4 : undefined,
        bankName: selectedMethod === 'BANK_TRANSFER' ? bankName : undefined,
        emiMonths: selectedMethod === 'EMI' ? parseInt(emiMonths) : undefined,
        emiRate: selectedMethod === 'EMI' ? parseFloat(emiRate) : undefined,
      };

      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      toast.success('Payment simulation started! Polling...');

      // Poll for status
      const pollId = setInterval(async () => {
        const statusRes = await fetch(`/api/payments/${data.id}/status`, { headers: { Authorization: `Bearer ${token}` } });
        const statusData = await statusRes.json();
        if (statusData.status === 'SUCCESS' || statusData.status === 'FAILED') {
          clearInterval(pollId);
          setProcessing(false);
          if (statusData.status === 'SUCCESS') toast.success(`Payment of ₹${parseFloat(amount).toLocaleString()} successful!`);
          else toast.error(`Payment failed: ${statusData.failureReason}`);
          load();
        }
      }, 1000);

      // Safety timeout
      setTimeout(() => { clearInterval(pollId); setProcessing(false); }, 10000);
    } catch { toast.error('Simulation failed'); setProcessing(false); }
  };

  return (
    <div>
      <Header title="Payment Simulation" subtitle="Simulate UPI, cash, card, EMI and bank transfers" />

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <div className="card text-center py-3"><p className="text-[10px] text-surface-400 uppercase">Total</p><p className="text-xl font-bold text-surface-900">{stats.total}</p></div>
          <div className="card text-center py-3"><p className="text-[10px] text-emerald-400 uppercase">Success</p><p className="text-xl font-bold text-emerald-700">{stats.success}</p></div>
          <div className="card text-center py-3"><p className="text-[10px] text-red-400 uppercase">Failed</p><p className="text-xl font-bold text-red-700">{stats.failed}</p></div>
          <div className="card text-center py-3"><p className="text-[10px] text-purple-400 uppercase">Refunded</p><p className="text-xl font-bold text-purple-700">{stats.refunded}</p></div>
          <div className="card text-center py-3"><p className="text-[10px] text-brand-400 uppercase">Total Value</p><p className="text-xl font-bold text-brand-700">₹{Number(stats.totalAmount).toLocaleString()}</p></div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Form */}
        <div className="card">
          <h3 className="font-bold text-surface-800 mb-4">Simulate Payment</h3>

          {/* Method Selection */}
          <div className="grid grid-cols-5 gap-2 mb-6">
            {methods.map(m => (
              <button key={m.key} onClick={() => setSelectedMethod(m.key)} className={`flex flex-col items-center gap-1.5 p-3 rounded-xl text-xs font-medium transition-all ${selectedMethod === m.key ? `bg-${m.color}-50 text-${m.color}-600 border-2 border-${m.color}-300` : 'bg-surface-50 text-surface-500 border-2 border-transparent hover:bg-surface-100'}`}>
                <m.icon size={20} />
                {m.label}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <label className="label">Amount (₹) *</label>
              <input type="number" className="input-field text-2xl font-bold" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
            </div>
            <div>
              <label className="label">Customer Name</label>
              <input className="input-field" placeholder="Walk-in Customer" value={customerName} onChange={e => setCustomerName(e.target.value)} />
            </div>

            {selectedMethod === 'UPI' && (
              <div><label className="label">UPI ID</label><input className="input-field" placeholder="customer@upi" value={upiId} onChange={e => setUpiId(e.target.value)} /></div>
            )}
            {selectedMethod === 'CARD' && (
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Card Last 4 Digits</label><input className="input-field" maxLength={4} placeholder="1234" value={cardLast4} onChange={e => setCardLast4(e.target.value)} /></div>
                <div><label className="label">Bank Name</label><input className="input-field" placeholder="HDFC" value={bankName} onChange={e => setBankName(e.target.value)} /></div>
              </div>
            )}
            {selectedMethod === 'EMI' && (
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">EMI Months</label><select className="input-field" value={emiMonths} onChange={e => setEmiMonths(e.target.value)}>{[3, 6, 9, 12, 18, 24, 36].map(m => <option key={m} value={m}>{m} months</option>)}</select></div>
                <div><label className="label">Interest Rate (% p.a.)</label><input type="number" className="input-field" value={emiRate} onChange={e => setEmiRate(e.target.value)} /></div>
              </div>
            )}
            {selectedMethod === 'BANK_TRANSFER' && (
              <div><label className="label">Bank Name</label><input className="input-field" placeholder="HDFC Bank" value={bankName} onChange={e => setBankName(e.target.value)} /></div>
            )}

            {selectedMethod === 'EMI' && amount && (
              <div className="p-3 bg-purple-50 rounded-xl text-sm">
                <p className="text-purple-700 font-semibold">Estimated EMI: ₹{(parseFloat(amount) * (parseFloat(emiRate) / 100 / 12) * Math.pow(1 + parseFloat(emiRate) / 100 / 12, parseInt(emiMonths)) / (Math.pow(1 + parseFloat(emiRate) / 100 / 12, parseInt(emiMonths)) - 1)).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} / month</p>
                <p className="text-purple-500 text-xs mt-1">Total payable: ₹{(parseFloat(amount) * (parseFloat(emiRate) / 100 / 12) * Math.pow(1 + parseFloat(emiRate) / 100 / 12, parseInt(emiMonths)) / (Math.pow(1 + parseFloat(emiRate) / 100 / 12, parseInt(emiMonths)) - 1) * parseInt(emiMonths)).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} | Interest: ₹{((parseFloat(amount) * (parseFloat(emiRate) / 100 / 12) * Math.pow(1 + parseFloat(emiRate) / 100 / 12, parseInt(emiMonths)) / (Math.pow(1 + parseFloat(emiRate) / 100 / 12, parseInt(emiMonths)) - 1) * parseInt(emiMonths)) - parseFloat(amount)).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}</p>
              </div>
            )}

            <button onClick={simulatePayment} disabled={processing || !amount} className="w-full btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-50">
              {processing ? <><div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" /> Processing...</> : <>Simulate ₹{amount ? parseFloat(amount).toLocaleString() : '0'} Payment</>}
            </button>
          </div>
        </div>

        {/* Payment History */}
        <div className="card">
          <h3 className="font-bold text-surface-800 mb-4">Recent Simulations</h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {payments.map(p => {
              const sc = statusConfig[p.status] || statusConfig.PENDING;
              return (
                <div key={p.id} className="flex items-center justify-between p-3 bg-surface-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${sc.color}`}><sc.icon size={16} /></div>
                    <div>
                      <div className="text-sm font-medium text-surface-800">{p.customerName || 'Walk-in'}</div>
                      <div className="text-xs text-surface-400">{p.paymentMethod} &middot; {new Date(p.simulatedAt || p.createdAt).toLocaleTimeString('en-IN')}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-surface-800">₹{Number(p.amount).toLocaleString()}</div>
                    <div className={`text-xs font-semibold ${sc.color.split(' ')[0]}`}>{sc.label}</div>
                  </div>
                </div>
              );
            })}
            {payments.length === 0 && <p className="text-center text-surface-400 py-8">No simulations yet. Make one!</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
