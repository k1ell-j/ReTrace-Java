import type {
  ClaimStatus,
  ItemCategory,
  ItemStatus,
  ItemType,
  SerializedActivityLog,
  SerializedClaim,
  SerializedItem,
  SerializedNotification,
  SerializedRecoveryRecord,
  SerializedReport,
  SerializedUser,
} from '../models/ReTraceModels';

export interface OfficeSettings {
  officeName: string;
  officeLocation: string;
  officeHours: string;
  contactEmail: string;
  defaultTurnoverDesk: string;
  autoMatchEnabled: boolean;
}

// Keep session Bearer token strictly in memory (never in localStorage/sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: string }).error)
        : 'Request failed. Please try again.';
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  // Auth
  getAdminStatus: () =>
    apiFetch<{ needsSetup: boolean; envPasscodeActive: boolean }>('/api/auth/admin-status'),
  claimAdmin: (body: { email: string; password: string; confirmPassword: string }) =>
    apiFetch<{ token: string; user: SerializedUser }>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  register: (body: {
    fullName: string;
    srCode: string;
    email: string;
    program: string;
    yearLevel: string;
    password: string;
    confirmPassword: string;
  }) =>
    apiFetch<{ token: string; user: SerializedUser; message: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body: {
    loginType: 'normal_user' | 'administrator';
    identifier: string;
    password: string;
  }) =>
    apiFetch<{ token: string; user: SerializedUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  demoStudentLogin: () =>
    apiFetch<{ token: string; user: SerializedUser; isSimulatedDemo: boolean }>(
      '/api/auth/demo-student',
      { method: 'POST' },
    ),
  getMe: () => apiFetch<{ user: SerializedUser }>('/api/auth/me'),
  updateProfile: (body: { fullName: string; program?: string; yearLevel?: string }) =>
    apiFetch<{ user: SerializedUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  changePassword: (body: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) =>
    apiFetch<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Public
  getPublicOverview: () =>
    apiFetch<{
      stats: {
        totalLost: number;
        totalFound: number;
        recoveredCount: number;
        recoveryRate: number;
        registeredUsers: number;
      };
      recentLost: SerializedItem[];
      recentFound: SerializedItem[];
      recoveredItems: SerializedItem[];
      recoveryRecords: SerializedRecoveryRecord[];
      officeSettings: OfficeSettings;
    }>('/api/public/overview'),

  browseItems: (params: {
    q?: string;
    type?: string;
    category?: string;
    location?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    sort?: string;
  }) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'all') sp.set(k, v);
    });
    return apiFetch<{ items: SerializedItem[] }>(`/api/items?${sp.toString()}`);
  },

  getItemDetails: (id: string) =>
    apiFetch<{
      item: SerializedItem;
      eligibleForClaim: boolean;
      recoverySummary: { recoveredAt: string; pickupLocation: string } | null;
    }>(`/api/items/${id}`),

  // Normal User Portal
  getUserDashboard: () =>
    apiFetch<{
      summary: {
        myReports: number;
        lostItems: number;
        foundItems: number;
        pendingClaims: number;
        recoveredItems: number;
      };
      recentReports: SerializedReport[];
      recentClaims: SerializedClaim[];
      notifications: SerializedNotification[];
      unreadNotifications: number;
    }>('/api/user/dashboard'),

  submitReport: (body: {
    itemType: ItemType;
    title: string;
    category: ItemCategory;
    description: string;
    dateOccurred: string;
    timeOccurred: string;
    location: string;
    turnoverLocation?: string;
    imageUrl?: string;
  }) =>
    apiFetch<{ item: SerializedItem; report: SerializedReport; message: string }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getUserReports: () =>
    apiFetch<{ reports: Array<SerializedReport & { item: SerializedItem | null }> }>(
      '/api/user/reports',
    ),

  updateUserReport: (
    id: string,
    body: {
      title?: string;
      category?: ItemCategory;
      description?: string;
      location?: string;
      dateOccurred?: string;
      timeOccurred?: string;
      turnoverLocation?: string;
    },
  ) =>
    apiFetch<{ report: SerializedReport; item: SerializedItem }>(`/api/user/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  cancelUserReport: (id: string) =>
    apiFetch<{ report: SerializedReport }>(`/api/user/reports/${id}/cancel`, { method: 'POST' }),

  submitClaim: (body: {
    itemId: string;
    proofOfOwnership: string;
    identifyingDetails: string;
    supportingDocUrl?: string;
    explanation?: string;
  }) =>
    apiFetch<{ claim: SerializedClaim; message: string }>('/api/claims', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getUserClaims: () => apiFetch<{ claims: SerializedClaim[] }>('/api/user/claims'),

  getUserRecoveries: () =>
    apiFetch<{ recoveries: SerializedRecoveryRecord[] }>('/api/user/recoveries'),

  confirmClaimReceived: (id: string, body?: { handoverNotes?: string }) =>
    apiFetch<{
      claim: SerializedClaim;
      item: SerializedItem;
      recoveryRecord: SerializedRecoveryRecord;
    }>(`/api/user/claims/${id}/confirm-received`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    }),

  getUserNotifications: () =>
    apiFetch<{ notifications: SerializedNotification[] }>('/api/user/notifications'),

  markNotificationRead: (id: string) =>
    apiFetch<{ notification: SerializedNotification }>(`/api/user/notifications/${id}/read`, {
      method: 'POST',
    }),

  markAllNotificationsRead: () =>
    apiFetch<{ ok: boolean }>('/api/user/notifications/read-all', { method: 'POST' }),

  // Admin Portal
  getAdminOverview: () =>
    apiFetch<{
      stats: {
        totalUsers: number;
        totalLostItems: number;
        totalFoundItems: number;
        pendingReports: number;
        pendingClaims: number;
        unclaimedItems: number;
        recoveredItems: number;
        recoveryRate: number;
      };
      monthlySeries: Array<{ month: string; lost: number; found: number; recovered: number }>;
      categoryBreakdown: Array<{ category: string; count: number }>;
      topLocations: Array<{ location: string; count: number }>;
      recentLogs: SerializedActivityLog[];
    }>('/api/admin/overview'),

  getAdminReports: () =>
    apiFetch<{ reports: Array<SerializedReport & { item: SerializedItem | null }> }>(
      '/api/admin/reports',
    ),

  reviewAdminReport: (
    id: string,
    body: {
      decision: 'Approved' | 'Rejected' | 'Archived';
      adminRemarks?: string;
      storageLocation?: string;
      itemStatus?: ItemStatus;
      title?: string;
      description?: string;
    },
  ) =>
    apiFetch<{ report: SerializedReport; item: SerializedItem }>(
      `/api/admin/reports/${id}/review`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    ),

  getAdminItems: () => apiFetch<{ items: SerializedItem[] }>('/api/admin/items'),

  updateAdminItem: (
    id: string,
    body: {
      referenceNumber?: string;
      storageLocation?: string;
      status?: ItemStatus;
      confidentialNotes?: string;
      title?: string;
      location?: string;
    },
  ) =>
    apiFetch<{ item: SerializedItem }>(`/api/admin/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  matchAdminItems: (body: { lostItemId: string; foundItemId: string }) =>
    apiFetch<{ lostItem: SerializedItem; foundItem: SerializedItem }>('/api/admin/items/match', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getAdminClaims: () =>
    apiFetch<{ claims: Array<SerializedClaim & { item: SerializedItem | null }> }>(
      '/api/admin/claims',
    ),

  reviewAdminClaim: (
    id: string,
    body: {
      status: ClaimStatus;
      verificationRemarks?: string;
      pickupInstructions?: string;
      handoverNotes?: string;
      idVerified?: boolean;
      recipientName?: string;
    },
  ) =>
    apiFetch<{
      claim: SerializedClaim;
      item: SerializedItem;
      recoveryRecord: SerializedRecoveryRecord | null;
    }>(`/api/admin/claims/${id}/review`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getAdminUsers: () =>
    apiFetch<{
      users: Array<SerializedUser & { reportCount: number; claimCount: number }>;
    }>('/api/admin/users'),

  toggleAdminUserStatus: (id: string, isActive: boolean) =>
    apiFetch<{ user: SerializedUser }>(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  getAdminAnalytics: () =>
    apiFetch<{
      recoveryRecords: SerializedRecoveryRecord[];
      totalLost: number;
      totalFound: number;
      unclaimedFound: number;
      recoveredCount: number;
      items: SerializedItem[];
    }>('/api/admin/analytics'),

  downloadAdminCsv: async () => {
    const headers = new Headers();
    if (memoryToken) headers.set('Authorization', `Bearer ${memoryToken}`);
    const res = await fetch('/api/admin/analytics/csv', { headers });
    if (!res.ok) throw new Error('Failed to export CSV report.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'retrace-cics-report.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  getAdminLogs: () => apiFetch<{ logs: SerializedActivityLog[] }>('/api/admin/logs'),

  getAdminSettings: () => apiFetch<{ settings: OfficeSettings }>('/api/admin/settings'),

  updateAdminSettings: (body: Partial<OfficeSettings>) =>
    apiFetch<{ settings: OfficeSettings }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
};
