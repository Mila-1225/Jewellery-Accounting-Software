import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import PublicLandingPage from './pages/PublicLandingPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RatesPage from './pages/RatesPage';
import InventoryPage from './pages/InventoryPage';
import BillingPage from './pages/BillingPage';
import CustomersPage from './pages/CustomersPage';
import AccountingPage from './pages/AccountingPage';
import ReportsPage from './pages/ReportsPage';
import AdminPage from './pages/AdminPage';
import EmployeesPage from './pages/EmployeesPage';
import BalanceSheetPage from './pages/BalanceSheetPage';
import LedgerPage from './pages/LedgerPage';
import PaymentSimPage from './pages/PaymentSimPage';
import CamerasPage from './pages/CamerasPage';
import { Permission } from './types';

function ProtectedRoute({ children, requiredPermission }: { children: React.ReactNode; requiredPermission?: Permission }) {
  const { user, loading, hasPermission } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen bg-surface-50"><div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (requiredPermission && !hasPermission(requiredPermission)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/" element={<PublicLandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<ProtectedRoute requiredPermission="dashboard:view"><DashboardPage /></ProtectedRoute>} />
            <Route path="/rates" element={<ProtectedRoute requiredPermission="rates:view"><RatesPage /></ProtectedRoute>} />
            <Route path="/inventory" element={<ProtectedRoute requiredPermission="inventory:view"><InventoryPage /></ProtectedRoute>} />
            <Route path="/billing" element={<ProtectedRoute requiredPermission="billing:view"><BillingPage /></ProtectedRoute>} />
            <Route path="/customers" element={<ProtectedRoute requiredPermission="customers:view"><CustomersPage /></ProtectedRoute>} />
            <Route path="/accounting" element={<ProtectedRoute requiredPermission="accounting:view"><AccountingPage /></ProtectedRoute>} />
            <Route path="/ledger" element={<ProtectedRoute requiredPermission="accounting:view"><LedgerPage /></ProtectedRoute>} />
            <Route path="/balance-sheet" element={<ProtectedRoute requiredPermission="accounting:view"><BalanceSheetPage /></ProtectedRoute>} />
            <Route path="/employees" element={<ProtectedRoute requiredPermission="employees:view"><EmployeesPage /></ProtectedRoute>} />
            <Route path="/payments" element={<ProtectedRoute requiredPermission="payments:view"><PaymentSimPage /></ProtectedRoute>} />
            <Route path="/cameras" element={<ProtectedRoute requiredPermission="cameras:view"><CamerasPage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute requiredPermission="reports:view"><ReportsPage /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute requiredPermission="admin:access"><AdminPage /></ProtectedRoute>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
