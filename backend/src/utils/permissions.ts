// All available permissions grouped by module
export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard:view',

  RATES_VIEW: 'rates:view',
  RATES_MANAGE: 'rates:manage',

  INVENTORY_VIEW: 'inventory:view',
  INVENTORY_MANAGE: 'inventory:manage',

  BILLING_VIEW: 'billing:view',
  BILLING_MANAGE: 'billing:manage',

  CUSTOMERS_VIEW: 'customers:view',
  CUSTOMERS_MANAGE: 'customers:manage',

  ACCOUNTING_VIEW: 'accounting:view',
  ACCOUNTING_MANAGE: 'accounting:manage',

  EMPLOYEES_VIEW: 'employees:view',
  EMPLOYEES_MANAGE: 'employees:manage',

  CAMERAS_VIEW: 'cameras:view',
  CAMERAS_MANAGE: 'cameras:manage',

  PAYMENTS_VIEW: 'payments:view',
  PAYMENTS_MANAGE: 'payments:manage',

  REPORTS_VIEW: 'reports:view',

  ADMIN_ACCESS: 'admin:access',
  ADMIN_MANAGE: 'admin:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// All permissions that exist
export const ALL_PERMISSIONS: Permission[] = Object.values(PERMISSIONS);

// Default permissions for each role (when creating a user)
export const DEFAULT_ROLE_PERMISSIONS: Record<string, Permission[]> = {
  ADMIN: ALL_PERMISSIONS,
  MANAGER: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.RATES_VIEW,
    PERMISSIONS.INVENTORY_VIEW,
    PERMISSIONS.INVENTORY_MANAGE,
    PERMISSIONS.BILLING_VIEW,
    PERMISSIONS.BILLING_MANAGE,
    PERMISSIONS.CUSTOMERS_VIEW,
    PERMISSIONS.CUSTOMERS_MANAGE,
    PERMISSIONS.ACCOUNTING_VIEW,
    PERMISSIONS.EMPLOYEES_VIEW,
    PERMISSIONS.EMPLOYEES_MANAGE,
    PERMISSIONS.PAYMENTS_VIEW,
    PERMISSIONS.PAYMENTS_MANAGE,
    PERMISSIONS.REPORTS_VIEW,
  ],
  CASHIER: [
    PERMISSIONS.RATES_VIEW,
    PERMISSIONS.INVENTORY_VIEW,
    PERMISSIONS.BILLING_VIEW,
    PERMISSIONS.BILLING_MANAGE,
    PERMISSIONS.CUSTOMERS_VIEW,
    PERMISSIONS.CUSTOMERS_MANAGE,
    PERMISSIONS.PAYMENTS_VIEW,
    PERMISSIONS.PAYMENTS_MANAGE,
  ],
  ACCOUNTANT: [
    PERMISSIONS.RATES_VIEW,
    PERMISSIONS.INVENTORY_VIEW,
    PERMISSIONS.BILLING_VIEW,
    PERMISSIONS.CUSTOMERS_VIEW,
    PERMISSIONS.ACCOUNTING_VIEW,
    PERMISSIONS.ACCOUNTING_MANAGE,
  ],
};

// Permission groups for the UI (category labels)
export const PERMISSION_GROUPS = [
  {
    label: 'Dashboard',
    permissions: [{ key: PERMISSIONS.DASHBOARD_VIEW, label: 'View Dashboard' }],
  },
  {
    label: 'Rates',
    permissions: [
      { key: PERMISSIONS.RATES_VIEW, label: 'View Rates' },
      { key: PERMISSIONS.RATES_MANAGE, label: 'Manage Rates' },
    ],
  },
  {
    label: 'Inventory',
    permissions: [
      { key: PERMISSIONS.INVENTORY_VIEW, label: 'View Inventory' },
      { key: PERMISSIONS.INVENTORY_MANAGE, label: 'Manage Inventory' },
    ],
  },
  {
    label: 'Billing',
    permissions: [
      { key: PERMISSIONS.BILLING_VIEW, label: 'View Invoices' },
      { key: PERMISSIONS.BILLING_MANAGE, label: 'Create / Edit Invoices' },
    ],
  },
  {
    label: 'Customers',
    permissions: [
      { key: PERMISSIONS.CUSTOMERS_VIEW, label: 'View Customers' },
      { key: PERMISSIONS.CUSTOMERS_MANAGE, label: 'Manage Customers' },
    ],
  },
  {
    label: 'Accounting',
    permissions: [
      { key: PERMISSIONS.ACCOUNTING_VIEW, label: 'View Accounting' },
      { key: PERMISSIONS.ACCOUNTING_MANAGE, label: 'Manage Expenses' },
    ],
  },
  {
    label: 'Employees',
    permissions: [
      { key: PERMISSIONS.EMPLOYEES_VIEW, label: 'View Employees' },
      { key: PERMISSIONS.EMPLOYEES_MANAGE, label: 'Manage Employees' },
    ],
  },
  {
    label: 'Cameras',
    permissions: [
      { key: PERMISSIONS.CAMERAS_VIEW, label: 'View Cameras' },
      { key: PERMISSIONS.CAMERAS_MANAGE, label: 'Manage Cameras' },
    ],
  },
  {
    label: 'Payments',
    permissions: [
      { key: PERMISSIONS.PAYMENTS_VIEW, label: 'View Payments' },
      { key: PERMISSIONS.PAYMENTS_MANAGE, label: 'Process Payments' },
    ],
  },
  {
    label: 'Reports',
    permissions: [{ key: PERMISSIONS.REPORTS_VIEW, label: 'View Reports' }],
  },
  {
    label: 'Admin',
    permissions: [
      { key: PERMISSIONS.ADMIN_ACCESS, label: 'Access Settings' },
      { key: PERMISSIONS.ADMIN_MANAGE, label: 'Manage Company & Users' },
    ],
  },
];

export function parsePermissions(permissionsJson: string): Permission[] {
  try {
    return JSON.parse(permissionsJson);
  } catch {
    return [];
  }
}

export function hasPermission(userPermissions: Permission[], permission: Permission): boolean {
  return userPermissions.includes(permission);
}
