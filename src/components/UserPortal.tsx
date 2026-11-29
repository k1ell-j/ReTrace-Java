import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Search,
  FilePlus2,
  PackagePlus,
  ClipboardList,
  ShieldCheck,
  Bell,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Ban,
  ArrowRight,
  Home,
  PackageCheck,
  Receipt,
} from 'lucide-react';
import {
  CICS_LOCATIONS,
  CICS_PROGRAMS,
  ITEM_CATEGORIES,
  YEAR_LEVELS,
  type ClaimStatus,
  type ItemCategory,
  type SerializedClaim,
  type SerializedItem,
  type SerializedNotification,
  type SerializedRecoveryRecord,
  type SerializedReport,
  type SerializedUser,
} from '../models/ReTraceModels';
import { api } from '../services/api';
import { FlamingHorseLogo } from './FlamingHorseLogo';
import { BrowseItemsView } from './BrowseItemsView';
import { RecoveryReceiptModal } from './RecoveryReceiptModal';
import { ThemeToggleButton } from './ThemeContext';
import {
  ItemVisual,
  StatusLabel,
  formatDisplayDate,
  formatDisplayDateTime,
  readFileAsDataUrl,
} from './ItemVisual';

export type UserTab =
  | 'dashboard'
  | 'browse'
  | 'report-lost'
  | 'report-found'
  | 'my-reports'
  | 'my-claims'
  | 'notifications'
  | 'profile';

interface UserPortalProps {
  user: SerializedUser;
  initialTab?: UserTab;
  onUserUpdated: (user: SerializedUser) => void;
  onSelectItem: (item: SerializedItem) => void;
  onLogout: () => void;
  onBackPublic: () => void;
  refreshKey: number;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getClaimStepIndex(status: ClaimStatus): number {
  switch (status) {
    case 'Pending':
      return 1;
    case 'Under Verification':
    case 'Approved':
      return 2;
    case 'Ready for Pickup':
      return 3;
    case 'Recovered':
      return 4;
    case 'Rejected':
    default:
      return 0;
  }
}

export const UserPortal: React.FC<UserPortalProps> = ({
  user,
  initialTab = 'dashboard',
  onUserUpdated,
  onSelectItem,
  onLogout,
  onBackPublic,
  refreshKey,
}) => {
  const [activeTab, setActiveTab] = useState<UserTab>(initialTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [summary, setSummary] = useState({
    myReports: 0,
    lostItems: 0,
    foundItems: 0,
    pendingClaims: 0,
    recoveredItems: 0,
  });
  const [recentReports, setRecentReports] = useState<SerializedReport[]>([]);
  const [recentClaims, setRecentClaims] = useState<SerializedClaim[]>([]);
  const [notifications, setNotifications] = useState<SerializedNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [allReports, setAllReports] = useState<
    Array<SerializedReport & { item: SerializedItem | null }>
  >([]);
  const [allClaims, setAllClaims] = useState<SerializedClaim[]>([]);
  const [recoveries, setRecoveries] = useState<SerializedRecoveryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Confirm Item Received UI state
  const [confirmingClaim, setConfirmingClaim] = useState<SerializedClaim | null>(null);
  const [confirmNotes, setConfirmNotes] = useState('');
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<{
    record: SerializedRecoveryRecord;
    imageUrl?: string;
  } | null>(null);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, reps, clms, notifs, recs] = await Promise.all([
        api.getUserDashboard(),
        api.getUserReports(),
        api.getUserClaims(),
        api.getUserNotifications(),
        api.getUserRecoveries(),
      ]);
      setSummary(dash.summary);
      setRecentReports(dash.recentReports);
      setRecentClaims(dash.recentClaims);
      setUnreadCount(dash.unreadNotifications);
      setAllReports(reps.reports);
      setAllClaims(clms.claims);
      setNotifications(notifs.notifications);
      setRecoveries(recs.recoveries);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData, refreshKey]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

 useEffect(() => {
  if (activeTab === 'report-lost' || activeTab === 'report-found') {
    setRepLocation('');
  }
}, [activeTab]);

  // Report Lost / Found form state
  const [repTitle, setRepTitle] = useState('');
  const [repCategory, setRepCategory] = useState<ItemCategory>('Electronic devices');
  const [repDesc, setRepDesc] = useState('');
  const [repDate, setRepDate] = useState(getTodayDateString());
  const [repTime, setRepTime] = useState('09:30');
  const [repLocation, setRepLocation] = useState<string>('');
  const [repTurnover, setRepTurnover] = useState('CICS Faculty & Dean Office (3rd Floor Desk)');
  const [repImage, setRepImage] = useState('');
  const [repImageName, setRepImageName] = useState('');
  const [repSubmitting, setRepSubmitting] = useState(false);
  const [repError, setRepError] = useState('');
  const [repSuccess, setRepSuccess] = useState('');

  // Edit Pending Report modal state
  const [editingReport, setEditingReport] = useState<
    (SerializedReport & { item: SerializedItem | null }) | null
  >(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<ItemCategory>('Other items');
  const [editDesc, setEditDesc] = useState('');
  const [editLoc, setEditLoc] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  // Profile & Password state
  const [profName, setProfName] = useState(user.fullName);
  const [profProgram, setProfProgram] = useState(user.program || CICS_PROGRAMS[0]);
  const [profYear, setProfYear] = useState(user.yearLevel || YEAR_LEVELS[0]);
  const [profMsg, setProfMsg] = useState('');
  const [profErr, setProfErr] = useState('');

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRepError('');
    try {
      const url = await readFileAsDataUrl(file);
      setRepImage(url);
      setRepImageName(file.name);
    } catch (err) {
      setRepError((err as Error).message);
    }
  };

  const resetReportForm = () => {
    setRepTitle('');
    setRepDesc('');
    setRepLocation('');
    setRepImage('');
    setRepImageName('');
    setRepError('');
  };

  const handleSubmitReport = async (itemType: 'lost' | 'found', e: React.FormEvent) => {
    e.preventDefault();
    setRepError('');
    setRepSuccess('');
    setRepSubmitting(true);
    try {
      const res = await api.submitReport({
        itemType,
        title: repTitle,
        category: repCategory,
        description: repDesc,
        dateOccurred: repDate,
        timeOccurred: repTime,
        location: repLocation,
        turnoverLocation: itemType === 'found' ? repTurnover : undefined,
        imageUrl: repImage || undefined,
      });
      setRepSuccess(res.message);
      resetReportForm();
      await loadDashboardData();
    } catch (err) {
      setRepError((err as Error).message);
    } finally {
      setRepSubmitting(false);
    }
  };

  const openEditReport = (rep: SerializedReport & { item: SerializedItem | null }) => {
    setEditingReport(rep);
    setEditTitle(rep.item?.title || rep.itemName);
    setEditCategory(rep.category);
    setEditDesc(rep.item?.description || '');
    const currentLoc = rep.item?.location || '';
    setEditLoc(
      rep.itemType === 'lost'
        ? currentLoc
        : CICS_LOCATIONS.includes(currentLoc)
          ? currentLoc
          : CICS_LOCATIONS[0],
    );
    setEditDate(rep.item?.dateOccurred || getTodayDateString());
    setEditTime(rep.item?.timeOccurred || '09:00');
  };

  const handleSaveEditReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;
    setEditSaving(true);
    try {
      await api.updateUserReport(editingReport.id, {
        title: editTitle,
        category: editCategory,
        description: editDesc,
        location: editLoc,
        dateOccurred: editDate,
        timeOccurred: editTime,
      });
      setEditingReport(null);
      await loadDashboardData();
    } finally {
      setEditSaving(false);
    }
  };

  const handleCancelReport = async (reportId: string) => {
    await api.cancelUserReport(reportId);
    await loadDashboardData();
  };

  const handleMarkNotifRead = async (id: string) => {
    await api.markNotificationRead(id);
    await loadDashboardData();
  };

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    await loadDashboardData();
  };

  const handleConfirmReceived = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmingClaim) return;
    setConfirmError('');
    setConfirmLoading(true);
    try {
      const res = await api.confirmClaimReceived(confirmingClaim.id, {
        handoverNotes: confirmNotes,
      });
      const img = confirmingClaim.itemImageUrl;
      setConfirmingClaim(null);
      setConfirmNotes('');
      setActiveReceipt({ record: res.recoveryRecord, imageUrl: img });
      await loadDashboardData();
    } catch (err) {
      setConfirmError((err as Error).message);
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfMsg('');
    setProfErr('');
    try {
      const res = await api.updateProfile({
        fullName: profName,
        program: profProgram,
        yearLevel: profYear,
      });
      onUserUpdated(res.user);
      setProfMsg('Your profile has been updated!');
    } catch (err) {
      setProfErr((err as Error).message);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    try {
      const res = await api.changePassword({
        currentPassword: currPass,
        newPassword: newPass,
        confirmNewPassword: confirmPass,
      });
      setPassMsg(res.message);
      setCurrPass('');
      setNewPass('');
      setConfirmPass('');
    } catch (err) {
      setPassErr((err as Error).message);
    }
  };

  const navItems: Array<{
    id: UserTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'browse', label: 'Browse Items', icon: <Search className="w-4 h-4" /> },
    { id: 'report-lost', label: 'Report Lost Item', icon: <FilePlus2 className="w-4 h-4" /> },
    { id: 'report-found', label: 'Report Found Item', icon: <PackagePlus className="w-4 h-4" /> },
    { id: 'my-reports', label: 'My Reports', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'my-claims', label: 'My Claims', icon: <ShieldCheck className="w-4 h-4" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
  ];

  const tabTitles: Record<UserTab, string> = {
    dashboard: 'Home Dashboard',
    browse: 'Browse Lost & Found Items',
    'report-lost': 'Report a Lost Item',
    'report-found': 'Report a Found Item',
    'my-reports': 'My Submitted Reports',
    'my-claims': 'My Ownership Claims',
    notifications: 'Notifications',
    profile: 'My Profile & Settings',
  };

  const firstName = user.fullName.split(' ')[0] || user.fullName;

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#0E0D0E] text-[#231F20] dark:text-neutral-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* User Portal Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 retrace-gradient-vertical text-white flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <FlamingHorseLogo size="sm" showText variant="light" />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-white/80 hover:bg-white/10"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-xl bg-black/25 border border-white/10 p-3.5 text-xs space-y-1">
            <p className="font-semibold text-white truncate">{user.fullName}</p>
            <p className="font-mono-code text-white/80">{user.srCode}</p>
            <p className="text-white/70 truncate">
              {user.program} · {user.yearLevel}
            </p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setRepSuccess('');
                  setRepError('');
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  activeTab === item.id
                    ? 'bg-white dark:bg-[#171516] text-[#69191C] dark:text-white shadow-xs'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono-code ${
                      activeTab === item.id
                        ? 'bg-[#B91C23] text-white'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-5 border-t border-white/15 space-y-1.5">
          <button
            type="button"
            onClick={onBackPublic}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-white/85 hover:bg-white/10 transition-colors"
          >
            <Home className="w-4 h-4" />
            Public Home Page
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-white/90 hover:bg-black/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white dark:bg-[#171516] border-b border-neutral-200 dark:border-neutral-800 px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                ReTrace Student Portal · CICS Department
              </p>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#231F20] dark:text-neutral-100 truncate">
                {tabTitles[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={() => setActiveTab('report-lost')}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap"
            >
              Report Lost
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('report-found')}
              className="px-3.5 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap"
            >
              Report Found
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* TAB: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Warm Greeting + 3 Simple Action Cards */}
              <div className="retrace-gradient rounded-2xl p-6 sm:p-7 text-white space-y-5">
                <div className="space-y-1">
                  <h2 className="font-display text-xl sm:text-2xl font-bold">
                    Hi, {firstName}! What would you like to do today?
                  </h2>
                  <p className="text-xs sm:text-sm text-white/85">
                    Pick an option below to report a missing item, turn in something you found, or
                    search campus records.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('report-lost')}
                    className="glass-hero-light text-left text-[#231F20] p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-[#69191C]">
                        I Lost Something
                      </span>
                      <FilePlus2 className="w-4 h-4 text-[#B91C23]" />
                    </div>
                    <p className="text-xs text-neutral-600">
                      Submit a quick report so others can help find it.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('report-found')}
                    className="glass-hero-dark text-left text-white p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold">I Found Something</span>
                      <PackagePlus className="w-4 h-4 text-[#FFB347]" />
                    </div>
                    <p className="text-xs text-white/80">
                      Log an item you found and where you turned it in.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('browse')}
                    className="glass-hero-clear text-left text-white p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold">Look for My Item</span>
                      <Search className="w-4 h-4 text-white" />
                    </div>
                    <p className="text-xs text-white/85">
                      Browse turned-in items and submit a claim.
                    </p>
                  </button>
                </div>
              </div>

              {/* 5 Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { label: 'My Reports', value: summary.myReports, accent: 'text-[#231F20] dark:text-neutral-100' },
                  { label: 'Lost Items', value: summary.lostItems, accent: 'text-[#B91C23] dark:text-[#F87171]' },
                  { label: 'Found Items', value: summary.foundItems, accent: 'text-[#FF7028] dark:text-orange-400' },
                  { label: 'Pending Claims', value: summary.pendingClaims, accent: 'text-amber-700 dark:text-amber-400' },
                  {
                    label: 'Recovered Items',
                    value: summary.recoveredItems,
                    accent: 'text-emerald-700 dark:text-emerald-400',
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-1"
                  >
                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{card.label}</p>
                    <p className={`font-display text-2xl font-bold tabular-nums ${card.accent}`}>
                      {loading ? '—' : card.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Recent Activities & Notifications */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                      Your Recent Reports &amp; Claims
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('my-reports')}
                      className="text-xs font-semibold text-[#B91C23] dark:text-[#F87171] inline-flex items-center gap-1"
                    >
                      See All <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {recentReports.length === 0 && recentClaims.length === 0 ? (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4">
                      You haven&apos;t submitted any reports or claims yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {recentReports.slice(0, 3).map((rep) => (
                        <div key={rep.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#231F20] dark:text-neutral-100 truncate">
                              {rep.itemName}
                            </p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                              <span className="font-mono-code">{rep.itemReferenceNumber}</span> ·{' '}
                              {rep.itemType === 'lost' ? 'Lost' : 'Found'} ·{' '}
                              {formatDisplayDate(rep.submittedAt)}
                            </p>
                          </div>
                          <StatusLabel status={rep.status} />
                        </div>
                      ))}
                      {recentClaims.slice(0, 2).map((clm) => (
                        <div key={clm.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#231F20] dark:text-neutral-100 truncate">
                              Claim: {clm.itemName}
                            </p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                              <span className="font-mono-code">{clm.itemReferenceNumber}</span> ·{' '}
                              {formatDisplayDate(clm.submittedAt)}
                            </p>
                          </div>
                          <StatusLabel status={clm.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                      Updates &amp; Alerts
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notifications')}
                      className="text-xs font-semibold text-[#B91C23] dark:text-[#F87171] inline-flex items-center gap-1"
                    >
                      View All <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4">No notifications right now.</p>
                  ) : (
                    <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {notifications.slice(0, 4).map((n) => (
                        <div key={n.id} className="py-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`text-xs font-semibold ${
                                n.isRead ? 'text-neutral-700 dark:text-neutral-200' : 'text-[#B91C23] dark:text-[#F87171]'
                              }`}
                            >
                              {n.title}
                            </p>
                            <span className="text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums shrink-0">
                              {formatDisplayDate(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: BROWSE ITEMS */}
          {activeTab === 'browse' && (
            <BrowseItemsView onSelectItem={onSelectItem} refreshKey={refreshKey} />
          )}

          {/* TAB: REPORT LOST / REPORT FOUND */}
          {(activeTab === 'report-lost' || activeTab === 'report-found') && (
            <div className="max-w-2xl bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 sm:p-8 space-y-6">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-[#231F20] dark:text-neutral-100">
                  {activeTab === 'report-lost'
                    ? 'Tell Us About Your Lost Item'
                    : 'Tell Us About the Item You Found'}
                </h2>
                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                  Fill in the details below. A CICS Administrator will quickly check your report
                  before posting it publicly.
                </p>
              </div>

              {repError && (
                <div className="flex items-start gap-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-4 py-3 text-xs text-red-800 dark:text-red-200">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{repError}</span>
                </div>
              )}

              {repSuccess && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 p-4 space-y-3 text-xs text-emerald-900 dark:text-emerald-200">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <span className="font-medium">{repSuccess}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pl-6">
                    <button
                      type="button"
                      onClick={() => setActiveTab('my-reports')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-800"
                    >
                      Track in My Reports
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('browse')}
                      className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                    >
                      Browse Items
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) =>
                  handleSubmitReport(activeTab === 'report-lost' ? 'lost' : 'found', e)
                }
                className="space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      What is the item? <span className="text-[#ED1C24] dark:text-[#F87171]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={repTitle}
                      onChange={(e) => setRepTitle(e.target.value)}
                      placeholder="e.g., Black Leather Wallet, Silver Laptop Charger, BSU ID"
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      Category <span className="text-[#ED1C24] dark:text-[#F87171]">*</span>
                    </label>
                    <select
                      value={repCategory}
                      onChange={(e) => setRepCategory(e.target.value as ItemCategory)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2.5 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 focus:outline-none focus:border-[#B91C23]"
                    >
                      {ITEM_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      {activeTab === 'report-lost' ? 'Where did you last see it?' : 'Where did you find it?'}{' '}
                      <span className="text-[#ED1C24] dark:text-[#F87171]">*</span>
                    </label>
                   <input
  type="text"
  required
  value={repLocation}
  onChange={(e) => setRepLocation(e.target.value)}
  placeholder="Enter the specific location"
  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2.5 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-white"
/>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      {activeTab === 'report-lost' ? 'Date Lost' : 'Date Found'}{' '}
                      <span className="text-[#ED1C24] dark:text-[#F87171]">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={repDate}
                      onChange={(e) => setRepDate(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B91C23]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      Approximate Time <span className="text-[#ED1C24] dark:text-[#F87171]">*</span>
                    </label>
                    <input
                      type="time"
                      required
                      value={repTime}
                      onChange={(e) => setRepTime(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B91C23]"
                    />
                  </div>

                  {activeTab === 'report-found' && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                        Where is the item kept right now? <span className="text-[#ED1C24] dark:text-[#F87171]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={repTurnover}
                        onChange={(e) => setRepTurnover(e.target.value)}
                        placeholder="e.g., CICS Faculty & Dean Office (3rd Floor Desk)"
                        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      Short Description <span className="text-[#ED1C24] dark:text-[#F87171]">*</span>
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={repDesc}
                      onChange={(e) => setRepDesc(e.target.value)}
                      placeholder="Color, brand, size, or helpful clues (please skip sensitive ID numbers or passwords)"
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      Add a Photo (Optional, helpful for matching)
                    </label>
                    <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 px-4 py-4 text-sm text-neutral-600 dark:text-neutral-300 hover:border-[#B91C23] dark:hover:border-[#F87171] cursor-pointer transition-colors">
                      <span className="flex items-center gap-2.5 truncate">
                        <Upload className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                        <span className="truncate text-xs">
                          {repImageName || 'Click to upload a photo (PNG, JPG, WebP · max 3 MB)'}
                        </span>
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                      />
                    </label>
                    {repImage && (
                      <div className="mt-3 flex items-center gap-3">
                        <img
                          src={repImage}
                          alt="Uploaded preview"
                          className="w-20 h-16 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setRepImage('');
                            setRepImageName('');
                          }}
                          className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                        >
                          Remove Photo
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetReportForm}
                    className="px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  >
                    Clear Form
                  </button>
                  <button
                    type="submit"
                    disabled={repSubmitting}
                    className="px-5 py-2.5 rounded-lg retrace-gradient text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60"
                  >
                    {repSubmitting ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB: MY REPORTS */}
          {activeTab === 'my-reports' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                  Check approval status, edit reports waiting for review, or cancel a report if you
                  already found it.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('report-lost')}
                  className="px-3.5 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold"
                >
                  New Report
                </button>
              </div>

              {allReports.length === 0 ? (
                <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-10 text-center space-y-2">
                  <p className="font-display font-semibold text-[#231F20] dark:text-neutral-100">
                    You haven&apos;t submitted any reports yet
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Click &ldquo;New Report&rdquo; above whenever you need to report a lost or found
                    item.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {allReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-20 h-16 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 shrink-0">
                          <ItemVisual
                            src={rep.item?.imageUrl}
                            alt={rep.itemName}
                            category={rep.category}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono-code font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                              {rep.itemReferenceNumber}
                            </span>
                            <span className="text-neutral-300 dark:text-neutral-600">·</span>
                            <span className="capitalize font-medium text-neutral-600 dark:text-neutral-300">
                              {rep.itemType}
                            </span>
                            <span className="text-neutral-300 dark:text-neutral-600">·</span>
                            <StatusLabel status={rep.status} />
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#231F20] dark:text-neutral-100">
                            {rep.itemName}
                          </h3>
                          <p className="text-xs text-neutral-600 dark:text-neutral-300">
                            {rep.category} · {rep.item?.location || 'CICS Campus'} ·{' '}
                            {formatDisplayDate(rep.submittedAt)}
                          </p>
                          {rep.adminRemarks && (
                            <p className="text-xs text-neutral-700 dark:text-neutral-200 bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-1.5 mt-1">
                              <strong>Officer Note:</strong> {rep.adminRemarks}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {rep.item && (
                          <button
                            type="button"
                            onClick={() => onSelectItem(rep.item!)}
                            className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                          >
                            View
                          </button>
                        )}
                        {rep.status === 'Pending Review' && (
                          <button
                            type="button"
                            onClick={() => openEditReport(rep)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                        )}
                        {(rep.status === 'Pending Review' || rep.status === 'Approved') && (
                          <button
                            type="button"
                            onClick={() => handleCancelReport(rep.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: MY CLAIMS with Visual Step Tracker */}
          {activeTab === 'my-claims' && (
            <div className="space-y-4">
              <p className="text-xs text-neutral-600 dark:text-neutral-300">
                Follow each claim step by step from submission to pickup at the CICS Office.
              </p>

              {allClaims.length === 0 ? (
                <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-10 text-center space-y-3">
                  <p className="font-display font-semibold text-[#231F20] dark:text-neutral-100">
                    No ownership claims yet
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                    Browse turned-in found items and click &ldquo;Is This Yours? Claim It&rdquo; if
                    you see your belonging.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('browse')}
                    className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold"
                  >
                    Browse Found Items
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                      {allClaims.map((clm) => {
                    const stepIdx = getClaimStepIndex(clm.status);
                    const rec = recoveries.find((r) => r.claimId === clm.id);
                    const canConfirmGotItem =
                      clm.status === 'Ready for Pickup' || clm.status === 'Approved';
                    return (
                      <div
                        key={clm.id}
                        className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-16 h-14 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 shrink-0">
                              <ItemVisual
                                src={clm.itemImageUrl}
                                alt={clm.itemName}
                                category="Claimed Item"
                                className="w-full h-full"
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="font-mono-code text-xs font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                                {clm.itemReferenceNumber}
                              </span>
                              <h3 className="font-display text-sm font-bold text-[#231F20] dark:text-neutral-100 truncate">
                                {clm.itemName}
                              </h3>
                              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                Submitted {formatDisplayDate(clm.submittedAt)} · Proof:{' '}
                                {clm.proofOfOwnership}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <StatusLabel status={clm.status} />
                            {canConfirmGotItem && (
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmingClaim(clm);
                                  setConfirmNotes('');
                                  setConfirmError('');
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap"
                              >
                                <PackageCheck className="w-3.5 h-3.5" />
                                I Got My Item Back
                              </button>
                            )}
                            {clm.status === 'Recovered' && rec && (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveReceipt({ record: rec, imageUrl: clm.itemImageUrl })
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                                View Recovery Receipt
                              </button>
                            )}
                          </div>
                        </div>

                        {clm.status !== 'Rejected' && (
                          <div className="grid grid-cols-4 gap-2 pt-1">
                            {[
                              { step: 1, label: 'Submitted' },
                              { step: 2, label: 'Verifying' },
                              { step: 3, label: 'Ready for Pickup' },
                              { step: 4, label: 'Recovered' },
                            ].map((s) => (
                              <div key={s.step} className="space-y-1">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    stepIdx >= s.step ? 'retrace-gradient' : 'bg-neutral-200 dark:bg-neutral-700'
                                  }`}
                                />
                                <p
                                  className={`text-[11px] font-medium ${
                                    stepIdx >= s.step ? 'text-[#69191C] dark:text-[#FCA5A5]' : 'text-neutral-400 dark:text-neutral-500'
                                  }`}
                                >
                                  {s.label}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {canConfirmGotItem && (
                          <div className="rounded-xl bg-[#B91C23]/[0.04] dark:bg-[#B91C23]/15 border border-[#B91C23]/20 dark:border-[#F87171]/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="space-y-0.5">
                              <p className="font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                                Your item is approved for pickup!
                              </p>
                              <p className="text-neutral-700 dark:text-neutral-200">
                                {clm.pickupInstructions ||
                                  'Pick it up at the CICS Faculty & Student Services Desk, then click "I Got My Item Back".'}
                              </p>
                            </div>
                          </div>
                        )}

                        {(clm.verificationRemarks || clm.pickupInstructions) && (
                          <div className="rounded-lg bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-3 text-xs space-y-1 text-neutral-700 dark:text-neutral-200">
                            {clm.verificationRemarks && (
                              <p>
                                <strong>Officer Note:</strong> {clm.verificationRemarks}
                              </p>
                            )}
                            {clm.pickupInstructions && (
                              <p>
                                <strong>Pickup Info:</strong> {clm.pickupInstructions}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-neutral-600 dark:text-neutral-300 tabular-nums">
                  {unreadCount} unread update{unreadCount === 1 ? '' : 's'}
                </p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="px-3.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  >
                    Mark All Read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                  You&apos;re all caught up—no notifications right now.
                </div>
              ) : (
                <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        n.isRead ? 'bg-white dark:bg-[#171516]' : 'bg-[#B91C23]/[0.03] dark:bg-[#B91C23]/15'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#231F20] dark:text-neutral-100">{n.title}</h3>
                          {!n.isRead && (
                            <span className="text-[11px] font-semibold text-[#B91C23] dark:text-[#F87171]">· New</span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">{n.message}</p>
                        <p className="text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums">
                          {formatDisplayDateTime(n.createdAt)}
                        </p>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkNotifRead(n.id)}
                          className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 shrink-0"
                        >
                          Mark Read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: PROFILE */}
          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleSaveProfile}
                className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-4"
              >
                <h2 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                  Personal Information
                </h2>

                {profMsg && (
                  <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
                    {profMsg}
                  </div>
                )}
                {profErr && (
                  <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs text-red-800 dark:text-red-200">
                    {profErr}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
                    SR Code
                  </label>
                  <input
                    type="text"
                    disabled
                    value={user.srCode || ''}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800/70 px-3.5 py-2 text-sm font-mono-code text-neutral-600 dark:text-neutral-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
                    University Email
                  </label>
                  <input
                    type="text"
                    disabled
                    value={user.email}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800/70 px-3.5 py-2 text-sm text-neutral-600 dark:text-neutral-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm focus:outline-none focus:border-[#B91C23]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      Program
                    </label>
                    <select
                      value={profProgram}
                      onChange={(e) => setProfProgram(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                    >
                      {CICS_PROGRAMS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      Year Level
                    </label>
                    <select
                      value={profYear}
                      onChange={(e) => setProfYear(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                    >
                      {YEAR_LEVELS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold"
                >
                  Save Profile
                </button>
              </form>

              <div className="space-y-6">
                <form
                  onSubmit={handleChangePassword}
                  className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-4"
                >
                  <h2 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                    Change Password
                  </h2>

                  {passMsg && (
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
                      {passMsg}
                    </div>
                  )}
                  {passErr && (
                    <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs text-red-800 dark:text-red-200">
                      {passErr}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={currPass}
                      onChange={(e) => setCurrPass(e.target.value)}
                      placeholder="Leave blank if using the demo student account"
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3.5 py-2 text-sm focus:outline-none focus:border-[#B91C23]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm focus:outline-none focus:border-[#B91C23]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm focus:outline-none focus:border-[#B91C23]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#231F20] text-white text-xs font-semibold hover:bg-[#69191C]"
                  >
                    Update Password
                  </button>
                </form>

                <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#231F20] dark:text-neutral-100">Account Summary</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                      {allReports.length} report(s) · {allClaims.length} claim(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Edit Pending Report Modal */}
      {editingReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                Edit Report ({editingReport.itemReferenceNumber})
              </h3>
              <button
                type="button"
                onClick={() => setEditingReport(null)}
                className="p-1.5 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditReport} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as ItemCategory)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                    {editingReport.itemType === 'lost' ? 'Where did you last see it?' : 'Location'}
                  </label>
                  {editingReport.itemType === 'lost' ? (
                    <input
                      type="text"
                      required
                      value={editLoc}
                      onChange={(e) => setEditLoc(e.target.value)}
                      placeholder="e.g., CICS Room 302, Student Lounge, or near Main Gate"
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3 py-2 text-sm"
                    />
                  ) : (
                    <select
                      value={editLoc}
                      onChange={(e) => setEditLoc(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                    >
                      {CICS_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Date</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Time</label>
                  <input
                    type="time"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReport(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold"
                >
                  {editSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Confirm You Got Your Item Modal */}
      {confirmingClaim && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                Confirm You Got Your Item
              </h3>
              <button
                type="button"
                onClick={() => setConfirmingClaim(null)}
                className="p-1.5 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-3.5">
              <div className="w-14 h-12 rounded-lg overflow-hidden shrink-0">
                <ItemVisual
                  src={confirmingClaim.itemImageUrl}
                  alt={confirmingClaim.itemName}
                  category="Recovered Item"
                  className="w-full h-full"
                />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-mono-code font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                  {confirmingClaim.itemReferenceNumber}
                </p>
                <p className="font-bold text-[#231F20] dark:text-neutral-100 truncate">{confirmingClaim.itemName}</p>
              </div>
            </div>

            {confirmError && (
              <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs text-red-800 dark:text-red-200">
                {confirmError}
              </div>
            )}

            <form onSubmit={handleConfirmReceived} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                  Quick Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={confirmNotes}
                  onChange={(e) => setConfirmNotes(e.target.value)}
                  placeholder="e.g., Picked up at CICS Faculty Desk, everything intact!"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3 py-2 text-sm focus:outline-none focus:border-[#B91C23]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmingClaim(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Not Yet
                </button>
                <button
                  type="submit"
                  disabled={confirmLoading}
                  className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold disabled:opacity-60"
                >
                  {confirmLoading ? 'Saving...' : 'Yes, I Got My Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <RecoveryReceiptModal
        record={activeReceipt?.record || null}
        imageUrl={activeReceipt?.imageUrl}
        onClose={() => setActiveReceipt(null)}
      />
    </div>
  );
};
