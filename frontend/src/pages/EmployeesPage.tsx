import { useEffect, useState } from 'react';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { UserPlus, Calendar, DollarSign, TrendingUp, Search, Users } from 'lucide-react';

const departments = ['Management', 'Operations', 'Sales', 'Accounts', 'Workshop', 'Security', 'Housekeeping'];

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showAttendance, setShowAttendance] = useState(false);
  const [activeTab, setActiveTab] = useState('list');
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', email: '', designation: '', department: 'Sales', salary: '', dateOfJoining: new Date().toISOString().slice(0, 10), address: '' });

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [empRes, statsRes] = await Promise.all([
        fetch('/api/employees', { headers }).then(r => r.json()),
        fetch('/api/employees/stats/overview', { headers }).then(r => r.json()),
      ]);
      setEmployees(empRes);
      setStats(statsRes);
    } catch { toast.error('Failed to load'); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/employees', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, salary: parseFloat(form.salary) }),
      });
      toast.success('Employee added');
      setShowModal(false);
      load();
    } catch { toast.error('Failed'); }
  };

  const filtered = employees.filter(e => {
    if (search && !e.name.toLowerCase().includes(search.toLowerCase()) && !e.employeeCode.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterDept && e.department !== filterDept) return false;
    return true;
  });

  const statusColors: Record<string, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-600',
    ON_LEAVE: 'bg-amber-50 text-amber-600',
    TERMINATED: 'bg-red-50 text-red-600',
    RESIGNED: 'bg-surface-100 text-surface-600',
  };

  return (
    <div>
      <Header title="Employees" subtitle="Manage your team" />
      
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="card flex items-center gap-4">
            <div className="w-11 h-11 bg-blue-50 rounded-xl flex items-center justify-center"><Users size={20} className="text-blue-600" /></div>
            <div><p className="text-[10px] text-surface-400 uppercase tracking-wider">Total</p><p className="text-2xl font-bold text-surface-900">{stats.total}</p></div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center"><UserPlus size={20} className="text-emerald-600" /></div>
            <div><p className="text-[10px] text-surface-400 uppercase tracking-wider">Active</p><p className="text-2xl font-bold text-surface-900">{stats.active}</p></div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="w-11 h-11 bg-amber-50 rounded-xl flex items-center justify-center"><Calendar size={20} className="text-amber-600" /></div>
            <div><p className="text-[10px] text-surface-400 uppercase tracking-wider">On Leave</p><p className="text-2xl font-bold text-surface-900">{stats.onLeave}</p></div>
          </div>
          <div className="card flex items-center gap-4">
            <div className="w-11 h-11 bg-brand-50 rounded-xl flex items-center justify-center"><DollarSign size={20} className="text-brand-600" /></div>
            <div><p className="text-[10px] text-surface-400 uppercase tracking-wider">Salary Paid</p><p className="text-2xl font-bold text-surface-900">₹{Number(stats.salaryPaidThisMonth).toLocaleString()}</p></div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6">
        {['list', 'attendance'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all capitalize ${activeTab === tab ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-surface-600 hover:bg-surface-50 border border-surface-200'}`}>{tab}</button>
        ))}
        <div className="flex gap-2 ml-auto">
          <div className="relative"><Search size={16} className="absolute left-3 top-2.5 text-surface-400" /><input className="input-field pl-9 w-56" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} /></div>
          <select className="input-field w-40" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
            <option value="">All Dept</option>
            {departments.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><UserPlus size={16} /> Add Employee</button>
        </div>
      </div>

      {activeTab === 'list' && (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="table-header">
                <th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Designation</th><th className="px-4 py-3">Department</th><th className="px-4 py-3 text-right">Salary</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Joined</th>
              </tr></thead>
              <tbody className="divide-y divide-surface-100">
                {filtered.map(emp => (
                  <tr key={emp.id} className="hover:bg-surface-50/50">
                    <td className="px-4 py-3 font-mono text-xs text-surface-500">{emp.employeeCode}</td>
                    <td className="px-4 py-3"><div className="font-medium text-surface-800">{emp.name}</div>{emp.phone && <div className="text-xs text-surface-400">{emp.phone}</div>}</td>
                    <td className="px-4 py-3 text-surface-600">{emp.designation}</td>
                    <td className="px-4 py-3"><span className="px-2 py-1 rounded-lg text-xs font-semibold bg-surface-100 text-surface-600">{emp.department}</span></td>
                    <td className="px-4 py-3 text-right font-semibold">₹{Number(emp.salary).toLocaleString()}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-lg text-xs font-semibold ${statusColors[emp.status] || 'bg-surface-100 text-surface-600'}`}>{emp.status}</span></td>
                    <td className="px-4 py-3 text-surface-500 text-xs">{new Date(emp.dateOfJoining).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="card">
          <div className="text-center py-12 text-surface-400">
            <Calendar size={48} className="mx-auto mb-4 opacity-50" />
            <p className="font-medium">Attendance Management</p>
            <p className="text-sm mt-1">Mark daily attendance with check-in/out times, overtime tracking, and monthly summaries.</p>
            <p className="text-xs mt-4 text-surface-300">Bulk attendance marking available for managers.</p>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-elevated w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-surface-100">
              <h3 className="font-bold text-lg text-surface-900">Add Employee</h3>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Full Name *</label><input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
                <div><label className="label">Phone</label><input className="input-field" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                <div><label className="label">Email</label><input type="email" className="input-field" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                <div><label className="label">Designation *</label><input className="input-field" value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} required /></div>
                <div><label className="label">Department *</label><select className="input-field" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}>{departments.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                <div><label className="label">Monthly Salary *</label><input type="number" className="input-field" value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} required /></div>
                <div><label className="label">Date of Joining *</label><input type="date" className="input-field" value={form.dateOfJoining} onChange={e => setForm({ ...form, dateOfJoining: e.target.value })} required /></div>
                <div><label className="label">Address</label><input className="input-field" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Add Employee</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
