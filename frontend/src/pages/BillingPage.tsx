import { useEffect, useState } from 'react';
import { billingApi, inventoryApi, customersApi, ratesApi } from '../api';
import { InventoryItem, Customer, RateFixing } from '../types';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { ShoppingCart, Plus, Trash2, Receipt, Search, FileText, X } from 'lucide-react';

interface CartItem {
  inventory: InventoryItem;
  quantity: number;
  ratePerGram: number;
  makingCharge: number;
}

export default function BillingPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [rates, setRates] = useState<RateFixing[]>([]);
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [discount, setDiscount] = useState('0');
  const [exchangeWeight, setExchangeWeight] = useState('0');
  const [exchangeRate, setExchangeRate] = useState('0');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [showInvoices, setShowInvoices] = useState(false);

  useEffect(() => { loadData(); }, [search]);

  const loadData = async () => {
    try {
      const [itemsRes, custRes, ratesRes] = await Promise.all([
        inventoryApi.list({ search: search || undefined, limit: 50 }),
        customersApi.list({ limit: 100 }),
        ratesApi.today(),
      ]);
      setItems(itemsRes.data.items);
      setCustomers(custRes.data.customers);
      setRates(ratesRes.data);
    } catch { toast.error('Failed to load data'); }
  };

  const getRateForItem = (item: InventoryItem): number => {
    const rate = rates.find((r) => r.metalType === item.metalType);
    if (!rate) return 0;
    return Number(rate.rate24KPerGram) * (item.purityValue / 999);
  };

  const addToCart = (item: InventoryItem) => {
    if (item.quantity <= 0) { toast.error('Out of stock'); return; }
    const existing = cart.find((c) => c.inventory.id === item.id);
    if (existing) setCart(cart.map((c) => c.inventory.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
    else setCart([...cart, { inventory: item, quantity: 1, ratePerGram: getRateForItem(item), makingCharge: Number(item.makingChargePerGram) || Number(item.makingChargeFixed) }]);
  };

  const removeFromCart = (i: number) => setCart(cart.filter((_, idx) => idx !== i));
  const updateCartQty = (i: number, qty: number) => setCart(cart.map((c, idx) => idx === i ? { ...c, quantity: Math.max(1, qty) } : c));

  const subtotal = cart.reduce((s, c) => s + (c.ratePerGram * Number(c.inventory.netWeight) * c.quantity), 0);
  const makingCharges = cart.reduce((s, c) => {
    const mc = c.inventory.makingChargeType === 'per_gram' ? Number(c.makingCharge) * Number(c.inventory.netWeight) * c.quantity : Number(c.makingCharge) * c.quantity;
    return s + mc;
  }, 0);
  const stoneCharges = cart.reduce((s, c) => s + (Number(c.inventory.stonePrice) * c.quantity), 0);
  const exchangeValue = parseFloat(exchangeWeight) * parseFloat(exchangeRate);
  const taxableAmount = subtotal + makingCharges + stoneCharges - parseFloat(discount) - exchangeValue;
  const gstAmount = Math.round(taxableAmount * 0.03 * 100) / 100;
  const totalAmount = Math.round((taxableAmount + gstAmount) * 100) / 100;

  const handleCheckout = async () => {
    if (cart.length === 0) { toast.error('Cart is empty'); return; }
    setLoading(true);
    try {
      await billingApi.create({
        customerId: selectedCustomer || undefined,
        items: cart.map((c) => ({ inventoryId: c.inventory.id, quantity: c.quantity, grossWeight: Number(c.inventory.grossWeight), netWeight: Number(c.inventory.netWeight), stoneWeight: Number(c.inventory.stoneWeight), stonePrice: Number(c.inventory.stonePrice), ratePerGram: c.ratePerGram, makingCharge: c.makingCharge, makingChargeType: c.inventory.makingChargeType, huid: c.inventory.huid })),
        makingCharges, stoneCharges, discount: parseFloat(discount),
        exchangeWeight: parseFloat(exchangeWeight), exchangeRate: parseFloat(exchangeRate), exchangeValue,
        paymentMode, amountPaid: totalAmount, notes,
      });
      toast.success('Invoice created!');
      setCart([]); setSelectedCustomer(''); setDiscount('0'); setExchangeWeight('0'); setExchangeRate('0'); setNotes('');
      loadData();
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <Header title="Billing / POS" subtitle="Create sales invoices with live rates" />
        <button onClick={() => setShowInvoices(!showInvoices)} className="btn-secondary flex items-center gap-2">
          <FileText size={15} /> {showInvoices ? 'New Invoice' : 'View Invoices'}
        </button>
      </div>

      {showInvoices ? <InvoiceList /> : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="card p-4">
              <div className="relative mb-4">
                <Search size={16} className="absolute left-3.5 top-2.5 text-surface-400" />
                <input type="text" className="input-field pl-10" placeholder="Search items to add to cart..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                {items.filter((i) => i.quantity > 0).map((item) => (
                  <button key={item.id} onClick={() => addToCart(item)}
                    className="text-left p-3.5 rounded-xl border border-surface-200 hover:border-brand-400 hover:bg-brand-50/30 transition-all duration-150 group">
                    <div className="font-medium text-sm text-surface-800 truncate group-hover:text-brand-700">{item.name}</div>
                    <div className="text-[11px] text-surface-400 mt-1">{item.itemCode} &middot; {item.netWeight}g &middot; {item.purity}</div>
                    <div className="flex items-center justify-between mt-2">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold ${item.metalType === 'GOLD' ? 'bg-brand-50 text-brand-600' : 'bg-surface-100 text-surface-500'}`}>
                        ₹{getRateForItem(item).toFixed(0)}/g
                      </span>
                      <span className="text-[10px] text-surface-400">x{item.quantity}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <ShoppingCart size={16} className="text-surface-500" />
                <h3 className="font-semibold text-surface-800">Cart ({cart.length})</h3>
              </div>
              <div className="space-y-2.5 max-h-[250px] overflow-y-auto">
                {cart.length === 0 && <p className="text-surface-400 text-sm text-center py-6">Click items to add</p>}
                {cart.map((c, i) => (
                  <div key={i} className="flex items-center gap-2 py-2 border-b border-surface-100 last:border-0">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-surface-800 truncate">{c.inventory.name}</div>
                      <div className="text-[11px] text-surface-400">{c.inventory.netWeight}g @ ₹{c.ratePerGram.toFixed(0)}</div>
                    </div>
                    <input type="number" className="w-12 text-center border border-surface-200 rounded-lg px-1 py-1 text-xs" value={c.quantity} onChange={(e) => updateCartQty(i, parseInt(e.target.value) || 1)} min={1} />
                    <span className="text-sm font-semibold text-surface-800 w-20 text-right">₹{(c.ratePerGram * Number(c.inventory.netWeight) * c.quantity).toLocaleString()}</span>
                    <button onClick={() => removeFromCart(i)} className="w-7 h-7 flex items-center justify-center rounded-lg text-surface-300 hover:text-red-500 hover:bg-red-50 transition-colors"><Trash2 size={13} /></button>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="font-semibold text-surface-800 mb-3">Payment</h3>
              <div className="space-y-3">
                <div><label className="label">Customer</label><select className="input-field text-sm" value={selectedCustomer} onChange={(e) => setSelectedCustomer(e.target.value)}><option value="">Walk-in</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div><label className="label">Payment Mode</label><select className="input-field text-sm" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}><option value="CASH">Cash</option><option value="CARD">Card</option><option value="UPI">UPI</option><option value="BANK_TRANSFER">Bank Transfer</option></select></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">Discount (₹)</label><input type="number" className="input-field text-sm" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
                  <div><label className="label">Exchange Wt (g)</label><input type="number" step="0.001" className="input-field text-sm" value={exchangeWeight} onChange={(e) => setExchangeWeight(e.target.value)} /></div>
                </div>
                {parseFloat(exchangeWeight) > 0 && <div><label className="label">Exchange Rate (₹/g)</label><input type="number" className="input-field text-sm" value={exchangeRate} onChange={(e) => setExchangeRate(e.target.value)} /></div>}
              </div>
            </div>

            <div className="card bg-surface-50">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-surface-600"><span>Metal Value</span><span>₹{subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between text-surface-600"><span>Making</span><span>₹{makingCharges.toLocaleString()}</span></div>
                <div className="flex justify-between text-surface-600"><span>Stones</span><span>₹{stoneCharges.toLocaleString()}</span></div>
                {parseFloat(discount) > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-₹{parseFloat(discount).toLocaleString()}</span></div>}
                {exchangeValue > 0 && <div className="flex justify-between text-blue-600"><span>Exchange</span><span>-₹{exchangeValue.toLocaleString()}</span></div>}
                <div className="flex justify-between text-surface-600"><span>GST (3%)</span><span>₹{gstAmount.toLocaleString()}</span></div>
                <div className="border-t border-surface-200 pt-2 flex justify-between font-bold text-lg text-surface-900"><span>Total</span><span>₹{totalAmount.toLocaleString()}</span></div>
              </div>
              <button onClick={handleCheckout} disabled={loading || cart.length === 0} className="w-full mt-4 btn-primary py-3 text-base flex items-center justify-center gap-2 disabled:opacity-50">
                <Receipt size={18} />
                {loading ? 'Processing...' : `Pay ₹${totalAmount.toLocaleString()}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InvoiceList() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { billingApi.list({ limit: 50 }).then((res) => setInvoices(res.data.invoices)).catch(() => toast.error('Failed')).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" /></div>;

  return (
    <div className="card p-0 overflow-hidden">
      <div className="px-6 py-4 border-b border-surface-100">
        <h3 className="font-semibold text-surface-800">Recent Invoices</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-6 py-3">Invoice #</th>
              <th className="px-6 py-3">Date</th>
              <th className="px-6 py-3">Customer</th>
              <th className="px-6 py-3">Amount</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-surface-50/50 transition-colors">
                <td className="px-6 py-3 font-mono text-xs text-surface-600">{inv.invoiceNumber}</td>
                <td className="px-6 py-3 text-surface-600">{new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</td>
                <td className="px-6 py-3 text-surface-800">{inv.customer?.name || 'Walk-in'}</td>
                <td className="px-6 py-3 font-bold text-surface-900">₹{Number(inv.totalAmount).toLocaleString()}</td>
                <td className="px-6 py-3">
                  <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${inv.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-600' : inv.status === 'CANCELLED' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>{inv.status}</span>
                </td>
                <td className="px-6 py-3 text-xs text-surface-500">{inv.paymentMode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
