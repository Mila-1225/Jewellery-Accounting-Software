export type Permission =
  | 'dashboard:view'
  | 'rates:view' | 'rates:manage'
  | 'inventory:view' | 'inventory:manage'
  | 'billing:view' | 'billing:manage'
  | 'customers:view' | 'customers:manage'
  | 'accounting:view' | 'accounting:manage'
  | 'employees:view' | 'employees:manage'
  | 'cameras:view' | 'cameras:manage'
  | 'payments:view' | 'payments:manage'
  | 'reports:view'
  | 'admin:access' | 'admin:manage';

export const ALL_PERMISSIONS: Permission[] = [
  'dashboard:view',
  'rates:view', 'rates:manage',
  'inventory:view', 'inventory:manage',
  'billing:view', 'billing:manage',
  'customers:view', 'customers:manage',
  'accounting:view', 'accounting:manage',
  'employees:view', 'employees:manage',
  'cameras:view', 'cameras:manage',
  'payments:view', 'payments:manage',
  'reports:view',
  'admin:access', 'admin:manage',
];

export const PERMISSION_GROUPS = [
  { label: 'Dashboard', permissions: [{ key: 'dashboard:view' as Permission, label: 'View Dashboard' }] },
  { label: 'Rates', permissions: [{ key: 'rates:view' as Permission, label: 'View Rates' }, { key: 'rates:manage' as Permission, label: 'Manage Rates' }] },
  { label: 'Inventory', permissions: [{ key: 'inventory:view' as Permission, label: 'View Inventory' }, { key: 'inventory:manage' as Permission, label: 'Manage Inventory' }] },
  { label: 'Billing', permissions: [{ key: 'billing:view' as Permission, label: 'View Invoices' }, { key: 'billing:manage' as Permission, label: 'Create / Edit Invoices' }] },
  { label: 'Customers', permissions: [{ key: 'customers:view' as Permission, label: 'View Customers' }, { key: 'customers:manage' as Permission, label: 'Manage Customers' }] },
  { label: 'Accounting', permissions: [{ key: 'accounting:view' as Permission, label: 'View Accounting' }, { key: 'accounting:manage' as Permission, label: 'Manage Expenses' }] },
  { label: 'Employees', permissions: [{ key: 'employees:view' as Permission, label: 'View Employees' }, { key: 'employees:manage' as Permission, label: 'Manage Employees' }] },
  { label: 'Cameras', permissions: [{ key: 'cameras:view' as Permission, label: 'View Cameras' }, { key: 'cameras:manage' as Permission, label: 'Manage Cameras' }] },
  { label: 'Payments', permissions: [{ key: 'payments:view' as Permission, label: 'View Payments' }, { key: 'payments:manage' as Permission, label: 'Process Payments' }] },
  { label: 'Reports', permissions: [{ key: 'reports:view' as Permission, label: 'View Reports' }] },
  { label: 'Admin', permissions: [{ key: 'admin:access' as Permission, label: 'Access Settings' }, { key: 'admin:manage' as Permission, label: 'Manage Company & Users' }] },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<string, Permission[]> = {
  ADMIN: ALL_PERMISSIONS,
  MANAGER: ['dashboard:view', 'rates:view', 'rates:manage', 'inventory:view', 'inventory:manage', 'billing:view', 'billing:manage', 'customers:view', 'customers:manage', 'accounting:view', 'employees:view', 'employees:manage', 'cameras:view', 'cameras:manage', 'payments:view', 'payments:manage', 'reports:view'],
  CASHIER: ['dashboard:view', 'rates:view', 'inventory:view', 'billing:view', 'billing:manage', 'customers:view', 'customers:manage', 'payments:view', 'payments:manage'],
  ACCOUNTANT: ['dashboard:view', 'rates:view', 'inventory:view', 'accounting:view', 'accounting:manage', 'reports:view', 'customers:view'],
};

export function hasPermission(userPermissions: Permission[] | undefined, permission: Permission): boolean {
  if (!userPermissions) return false;
  return userPermissions.includes(permission);
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'CASHIER' | 'ACCOUNTANT';
  permissions: Permission[];
  branchId?: string;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  address?: string;
  phone?: string;
  isActive: boolean;
}

export interface RateFixing {
  id: string;
  date: string;
  metalType: 'GOLD' | 'SILVER' | 'PLATINUM' | 'OTHER';
  baseRatePer10g: number;
  rate24KPerGram: number;
  rate22KPerGram: number;
  rate18KPerGram: number;
  rate14KPerGram: number;
  rateSilverPerKg?: number;
  isActive: boolean;
  branchId: string;
  createdBy?: { name: string };
}

export interface Category {
  id: string;
  name: string;
}

export interface InventoryItem {
  id: string;
  itemCode: string;
  barcode?: string;
  huid?: string;
  name: string;
  description?: string;
  stockType: 'PIECE' | 'BY_WEIGHT';
  metalType: 'GOLD' | 'SILVER' | 'PLATINUM' | 'OTHER';
  purity: string;
  purityValue: number;
  grossWeight: number;
  netWeight: number;
  stoneWeight: number;
  stoneType?: string;
  stonePrice: number;
  makingChargePerGram: number;
  makingChargeFixed: number;
  makingChargeType: string;
  makingChargePct: number;
  wastagePercent: number;
  hsnCode?: string;
  tagPrice: number;
  quantity: number;
  minStock: number;
  isActive: boolean;
  categoryId: string;
  branchId: string;
  category?: Category;
  branch?: Branch;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  status: 'DRAFT' | 'COMPLETED' | 'CANCELLED' | 'RETURNED' | 'PARTIAL_RETURN';
  subtotal: number;
  makingCharges: number;
  stoneCharges: number;
  discount: number;
  gstAmount: number;
  cgst: number;
  sgst: number;
  roundOff: number;
  totalAmount: number;
  exchangeWeight: number;
  exchangePurity?: string;
  exchangeRate: number;
  exchangeValue: number;
  netPayable: number;
  paymentMode: string;
  amountPaid: number;
  balanceDue: number;
  notes?: string;
  customerId?: string;
  customer?: Customer;
  items?: InvoiceItem[];
  createdBy?: { name: string };
}

export interface InvoiceItem {
  id: string;
  quantity: number;
  grossWeight: number;
  netWeight: number;
  stoneWeight: number;
  stonePrice: number;
  ratePerGram: number;
  metalValue: number;
  makingCharge: number;
  makingChargeType: string;
  itemTotal: number;
  huid?: string;
  inventory?: InventoryItem;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  isVip: boolean;
  invoices?: Invoice[];
  _count?: { invoices: number; schemes: number };
}

export interface DashboardData {
  today: { sales: number; revenue: number; gst: number };
  stock: {
    totalValue: number;
    goldValue: number;
    silverValue: number;
    itemCount: number;
    goldRate: number;
    silverRate: number;
  };
  lowStockItems: InventoryItem[];
  rateTrend: { date: string; baseRatePer10g: number }[];
  topSelling: { name: string; count: number; revenue: number; metal: string }[];
  pendingPayments: { count: number; total: number };
}
