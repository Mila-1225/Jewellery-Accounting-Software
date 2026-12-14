import { useEffect, useState } from 'react';
import Header from '../components/layout/Header';
import toast from 'react-hot-toast';
import { Camera, Circle, AlertTriangle, CheckCircle, XCircle, Eye, Wifi, WifiOff, Bell, Plus } from 'lucide-react';

export default function CamerasPage() {
  const [cameras, setCameras] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('cameras');
  const [selectedCamera, setSelectedCamera] = useState<any>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [cRes, aRes, sRes] = await Promise.all([
        fetch('/api/cameras', { headers }).then(r => r.json()),
        fetch('/api/cameras/alerts?resolved=false', { headers }).then(r => r.json()),
        fetch('/api/cameras/stats/overview', { headers }).then(r => r.json()),
      ]);
      setCameras(cRes);
      setAlerts(aRes);
      setStats(sRes);
    } catch { toast.error('Failed to load'); }
  };

  const toggleRecording = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/cameras/${id}/toggle-recording`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
      load();
    } catch { toast.error('Failed'); }
  };

  const simulateAlert = async (cameraId: string) => {
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/cameras/alerts/simulate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ cameraId, type: 'MOTION', message: 'Motion detected at ' + cameras.find(c => c.id === cameraId)?.location, severity: 'WARNING' }),
      });
      toast.success('Alert simulated');
      load();
    } catch { toast.error('Failed'); }
  };

  const resolveAlert = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/cameras/alerts/${id}/resolve`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
      load();
    } catch { toast.error('Failed'); }
  };

  return (
    <div>
      <Header title="Camera Management" subtitle="CCTV monitoring and alerts" />

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <div className="card flex items-center gap-3 py-3"><Camera size={20} className="text-surface-400" /><div><p className="text-[10px] text-surface-400 uppercase">Total</p><p className="text-xl font-bold text-surface-900">{stats.total}</p></div></div>
          <div className="card flex items-center gap-3 py-3"><Wifi size={20} className="text-emerald-500" /><div><p className="text-[10px] text-emerald-400 uppercase">Active</p><p className="text-xl font-bold text-emerald-700">{stats.active}</p></div></div>
          <div className="card flex items-center gap-3 py-3"><Circle size={20} className="text-red-500 fill-red-500" /><div><p className="text-[10px] text-red-400 uppercase">Recording</p><p className="text-xl font-bold text-red-700">{stats.recording}</p></div></div>
          <div className="card flex items-center gap-3 py-3"><Bell size={20} className="text-amber-500" /><div><p className="text-[10px] text-amber-400 uppercase">Alerts</p><p className="text-xl font-bold text-amber-700">{stats.unresolvedAlerts}</p></div></div>
          <div className="card flex items-center gap-3 py-3"><AlertTriangle size={20} className="text-red-600" /><div><p className="text-[10px] text-red-400 uppercase">Critical</p><p className="text-xl font-bold text-red-700">{stats.criticalAlerts}</p></div></div>
        </div>
      )}

      <div className="flex gap-2 mb-6">
        {[{ key: 'cameras', label: 'Camera Feed' }, { key: 'alerts', label: `Alerts (${alerts.length})` }].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === t.key ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-surface-600 hover:bg-surface-50 border border-surface-200'}`}>{t.label}</button>
        ))}
      </div>

      {activeTab === 'cameras' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cameras.map(cam => (
            <div key={cam.id} className="card p-0 overflow-hidden group cursor-pointer" onClick={() => setSelectedCamera(selectedCamera?.id === cam.id ? null : cam)}>
              {/* Simulated Feed */}
              <div className="relative h-48 bg-surface-950 flex items-center justify-center overflow-hidden">
                {/* Animated "feed" overlay */}
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute inset-0" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)' }} />
                </div>
                <div className="text-center z-10">
                  <Camera size={32} className="text-surface-600 mx-auto mb-2" />
                  <p className="text-xs text-surface-500">{cam.resolution || 'HD'}</p>
                </div>
                {/* Recording indicator */}
                {cam.isRecording && (
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-red-500/90 px-2 py-1 rounded-lg">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span className="text-[10px] text-white font-bold">REC</span>
                  </div>
                )}
                {/* Camera name */}
                <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-lg">
                  <span className="text-xs text-white font-medium">{cam.name}</span>
                </div>
                {/* Status */}
                <div className="absolute top-3 right-3">
                  {cam.isActive ? <Wifi size={16} className="text-emerald-400" /> : <WifiOff size={16} className="text-red-400" />}
                </div>
                {/* Motion indicator */}
                {cam.lastMotionAt && (Date.now() - new Date(cam.lastMotionAt).getTime()) < 300000 && (
                  <div className="absolute bottom-3 right-3 bg-amber-500/90 px-2 py-1 rounded-lg flex items-center gap-1">
                    <Eye size={12} className="text-white" />
                    <span className="text-[10px] text-white font-bold">MOTION</span>
                  </div>
                )}
              </div>
              {/* Info */}
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-surface-800">{cam.location}</p>
                    <p className="text-xs text-surface-400">{cam.brand} {cam.model} &middot; {cam.branch?.name}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={(e) => { e.stopPropagation(); simulateAlert(cam.id); }} className="w-8 h-8 flex items-center justify-center rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors" title="Simulate Alert">
                      <Bell size={14} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); toggleRecording(cam.id); }} className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${cam.isRecording ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-surface-50 text-surface-400 hover:bg-surface-100'}`} title="Toggle Recording">
                      <Circle size={14} className={cam.isRecording ? 'fill-red-500' : ''} />
                    </button>
                  </div>
                </div>
                {cam.alerts?.length > 0 && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-600">
                    <AlertTriangle size={12} /> {cam.alerts.length} unresolved alert{cam.alerts.length > 1 ? 's' : ''}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="table-header"><th className="px-4 py-3">Time</th><th className="px-4 py-3">Camera</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Severity</th><th className="px-4 py-3">Message</th><th className="px-4 py-3">Action</th></tr></thead>
              <tbody className="divide-y divide-surface-100">
                {alerts.map(a => (
                  <tr key={a.id} className="hover:bg-surface-50/50">
                    <td className="px-4 py-3 text-xs text-surface-500">{new Date(a.createdAt).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-surface-800">{a.camera?.name}</td>
                    <td className="px-4 py-3"><span className="px-2 py-0.5 bg-surface-100 rounded text-xs font-medium">{a.type}</span></td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs font-semibold ${a.severity === 'CRITICAL' ? 'bg-red-50 text-red-600' : a.severity === 'WARNING' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>{a.severity}</span></td>
                    <td className="px-4 py-3 text-surface-600">{a.message}</td>
                    <td className="px-4 py-3"><button onClick={() => resolveAlert(a.id)} className="text-xs text-brand-600 hover:text-brand-800 font-medium">Resolve</button></td>
                  </tr>
                ))}
                {alerts.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-surface-400">No unresolved alerts</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Camera Detail Modal */}
      {selectedCamera && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedCamera(null)}>
          <div className="bg-white rounded-2xl shadow-elevated w-full max-w-2xl" onClick={e => e.stopPropagation()}>
            <div className="h-64 bg-surface-950 rounded-t-2xl flex items-center justify-center relative">
              <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.05) 3px, rgba(255,255,255,0.05) 6px)' }} />
              <Camera size={48} className="text-surface-600 z-10" />
              {selectedCamera.isRecording && <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-red-500 px-3 py-1.5 rounded-lg"><div className="w-2 h-2 bg-white rounded-full animate-pulse" /><span className="text-xs text-white font-bold">LIVE - {selectedCamera.name}</span></div>}
            </div>
            <div className="p-6">
              <h3 className="font-bold text-lg text-surface-900">{selectedCamera.name}</h3>
              <p className="text-surface-500 text-sm">{selectedCamera.location} &middot; {selectedCamera.branch?.name}</p>
              <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                <div><span className="text-surface-400">Brand:</span> <span className="font-medium">{selectedCamera.brand}</span></div>
                <div><span className="text-surface-400">Model:</span> <span className="font-medium">{selectedCamera.model}</span></div>
                <div><span className="text-surface-400">Resolution:</span> <span className="font-medium">{selectedCamera.resolution}</span></div>
                <div><span className="text-surface-400">Storage:</span> <span className="font-medium">{selectedCamera.storageDays} days</span></div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setSelectedCamera(null)} className="btn-secondary flex-1">Close</button>
                <button onClick={() => { toggleRecording(selectedCamera.id); setSelectedCamera({ ...selectedCamera, isRecording: !selectedCamera.isRecording }); }} className={`flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${selectedCamera.isRecording ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-emerald-500 text-white hover:bg-emerald-600'}`}>
                  {selectedCamera.isRecording ? 'Stop Recording' : 'Start Recording'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
