import React, { useCallback, useEffect, useState, useMemo } from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  Package,
  ShieldCheck,
  Users,
  History,
  Settings,
  LogOut,
  Menu,
  X,
  Download,
  Link2,
  CheckCircle2,
  AlertCircle,
  Search,
  ChevronLeft,
  ChevronRight,
  Home,
  ArrowRight,
  Sparkles,
  PackageCheck,
  Receipt,
  UserCheck,
} from 'lucide-react';
import type {
  ClaimStatus,
  ItemStatus,
  SerializedActivityLog,
  SerializedClaim,
  SerializedItem,
  SerializedRecoveryRecord,
  SerializedReport,
  SerializedUser,
} from '../models/ReTraceModels';
import { api, type OfficeSettings } from '../services/api';
import { FlamingHorseLogo } from './FlamingHorseLogo';
import { RecoveryReceiptModal } from './RecoveryReceiptModal';
import { ThemeToggleButton } from './ThemeContext';
import {
  ItemVisual,
  StatusLabel,
  formatDisplayDate,
  formatDisplayDateTime,
} from './ItemVisual';

type AdminTab =
  | 'dashboard'
  | 'reports'
  | 'items'
  | 'claims'
  | 'users'
  | 'logs'
  | 'settings';

interface AdminPortalProps {
  admin: SerializedUser;
  onLogout: () => void;
  onBackPublic: () => void;
  onDataMutated: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  admin,
  onLogout,
  onBackPublic,
  onDataMutated,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalLostItems: 0,
    totalFoundItems: 0,
    pendingReports: 0,
    pendingClaims: 0,
    unclaimedItems: 0,
    recoveredItems: 0,
    recoveryRate: 0,
  });
  const [monthlySeries, setMonthlySeries] = useState<
    Array<{ month: string; lost: number; found: number; recovered: number }>
  >([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<
    Array<{ category: string; count: number }>
  >([]);
  const [recentLogs, setRecentLogs] = useState<SerializedActivityLog[]>([]);

  const [reports, setReports] = useState<
    Array<SerializedReport & { item: SerializedItem | null }>
  >([]);
  const [items, setItems] = useState<SerializedItem[]>([]);
  const [claims, setClaims] = useState<
    Array<SerializedClaim & { item: SerializedItem | null }>
  >([]);
  const [users, setUsers] = useState<
    Array<SerializedUser & { reportCount: number; claimCount: number }>
  >([]);
  const [recoveryRecords, setRecoveryRecords] = useState<SerializedRecoveryRecord[]>([]);
  const [logs, setLogs] = useState<SerializedActivityLog[]>([]);
  const [officeSettings, setOfficeSettings] = useState<OfficeSettings | null>(null);

  const [reportFilter, setReportFilter] = useState('all');
  const [itemSearch, setItemSearch] = useState('');
  const [itemTypeFilter, setItemTypeFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');

  const [reviewingReport, setReviewingReport] = useState<
    (SerializedReport & { item: SerializedItem | null }) | null
  >(null);
  const [repTitle, setRepTitle] = useState('');
  const [repDesc, setRepDesc] = useState('');
  const [repStorage, setRepStorage] = useState('');
  const [repRemarks, setRepRemarks] = useState('');

  const [editingItem, setEditingItem] = useState<SerializedItem | null>(null);
  const [itmRef, setItmRef] = useState('');
  const [itmStorage, setItmStorage] = useState('');
  const [itmStatus, setItmStatus] = useState<ItemStatus>('Published');
  const [itmNotes, setItmNotes] = useState('');

  const [matchLostId, setMatchLostId] = useState('');
  const [matchFoundId, setMatchFoundId] = useState('');

  const [reviewingClaim, setReviewingClaim] = useState<
    (SerializedClaim & { item: SerializedItem | null }) | null
  >(null);
  const [clmStatus, setClmStatus] = useState<ClaimStatus>('Under Verification');
  const [clmRemarks, setClmRemarks] = useState('');
  const [clmPickup, setClmPickup] = useState('');

  const [handoverClaim, setHandoverClaim] = useState<
    (SerializedClaim & { item: SerializedItem | null }) | null
  >(null);
  const [handoverRecipient, setHandoverRecipient] = useState('');
  const [handoverIdChecked, setHandoverIdChecked] = useState(true);
  const [handoverNotes, setHandoverNotes] = useState('');
  const [handoverSubmitting, setHandoverSubmitting] = useState(false);

  const [activeReceipt, setActiveReceipt] = useState<{
    record: SerializedRecoveryRecord;
    imageUrl?: string;
  } | null>(null);

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, rep, itm, clm, usr, anl, lg, stg] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminReports(),
        api.getAdminItems(),
        api.getAdminClaims(),
        api.getAdminUsers(),
        api.getAdminAnalytics(),
        api.getAdminLogs(),
        api.getAdminSettings(),
      ]);
      setStats(ov.stats);
      setMonthlySeries(ov.monthlySeries);
      setCategoryBreakdown(ov.categoryBreakdown);
      setRecentLogs(ov.recentLogs);
      setReports(rep.reports);
      setItems(itm.items);
      setClaims(clm.claims);
      setUsers(usr.users);
      setRecoveryRecords(anl.recoveryRecords);
      setLogs(lg.logs);
      setOfficeSettings(stg.settings);
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openReportModal = (r: SerializedReport & { item: SerializedItem | null }) => {
    setReviewingReport(r);
    setRepTitle(r.item?.title || r.itemName);
    setRepDesc(r.item?.description || '');
    setRepStorage(r.item?.storageLocation || '');
    setRepRemarks(r.adminRemarks || '');
  };

  const handleReviewReport = async (decision: 'Approved' | 'Rejected' | 'Archived') => {
    if (!reviewingReport) return;
    try {
      await api.reviewAdminReport(reviewingReport.id, {
        decision,
        adminRemarks: repRemarks,
        storageLocation: repStorage,
        title: repTitle,
        description: repDesc,
      });
      setReviewingReport(null);
      showToast('success', `Report ${reviewingReport.itemReferenceNumber} marked as ${decision}.`);
      onDataMutated();
      await loadAll();
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handleQuickApprove = async (rep: SerializedReport & { item: SerializedItem | null }) => {
    try {
      await api.reviewAdminReport(rep.id, {
        decision: 'Approved',
        adminRemarks: 'Approved and published to Browse Items.',
      });
      showToast('success', `Published ${rep.itemReferenceNumber}!`);
      onDataMutated();
      await loadAll();
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const openEditItem = (item: SerializedItem) => {
    setEditingItem(item);
    setItmRef(item.referenceNumber);
    setItmStorage(item.storageLocation || '');
    setItmStatus(item.status);
    setItmNotes(item.confidentialNotes || '');
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    try {
      await api.updateAdminItem(editingItem.id, {
        referenceNumber: itmRef,
        storageLocation: itmStorage,
        status: itmStatus,
        confidentialNotes: itmNotes,
      });
      setEditingItem(null);
      showToast('success', `Updated item ${itmRef}.`);
      onDataMutated();
      await loadAll();
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const linkMatchPair = async (lostId: string, foundId: string) => {
    try {
      await api.matchAdminItems({ lostItemId: lostId, foundItemId: foundId });
      setMatchLostId('');
      setMatchFoundId('');
      showToast('success', 'Items matched and student notified!');
      onDataMutated();
      await loadAll();
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handleMatchItems = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchLostId || !matchFoundId) return;
    await linkMatchPair(matchLostId, matchFoundId);
  };

  const openClaimModal = (c: SerializedClaim & { item: SerializedItem | null }) => {
    setReviewingClaim(c);
    setClmStatus(c.status);
    setClmRemarks(c.verificationRemarks || '');
    setClmPickup(
      c.pickupInstructions ||
        officeSettings?.officeLocation ||
        'CICS Faculty & Student Services Office, 3rd Floor',
    );
  };

  const handleReviewClaim = async (overrideStatus?: ClaimStatus) => {
    if (!reviewingClaim) return;
    const targetStatus = overrideStatus || clmStatus;
    try {
      const res = await api.reviewAdminClaim(reviewingClaim.id, {
        status: targetStatus,
        verificationRemarks: clmRemarks,
        pickupInstructions: clmPickup,
      });
      const prevImage = reviewingClaim.itemImageUrl;
      setReviewingClaim(null);
      showToast('success', `Claim for ${reviewingClaim.itemReferenceNumber} updated to ${targetStatus}.`);
      onDataMutated();
      await loadAll();
      if (res.recoveryRecord) {
        setActiveReceipt({
          record: res.recoveryRecord,
          imageUrl: res.item?.imageUrl || prevImage,
        });
      }
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const openHandoverModal = (c: SerializedClaim & { item: SerializedItem | null }) => {
    setHandoverClaim(c);
    setHandoverRecipient(c.claimantName);
    setHandoverIdChecked(true);
    setHandoverNotes('');
  };

  const handleConfirmHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverClaim || !handoverIdChecked) return;
    setHandoverSubmitting(true);
    try {
      const res = await api.reviewAdminClaim(handoverClaim.id, {
        status: 'Recovered',
        recipientName: handoverRecipient.trim() || handoverClaim.claimantName,
        idVerified: handoverIdChecked,
        handoverNotes: handoverNotes.trim() || undefined,
        pickupInstructions:
          handoverClaim.pickupInstructions ||
          officeSettings?.officeLocation ||
          'CICS Faculty & Student Services Office, 3rd Floor',
      });
      const fallbackImg = handoverClaim.itemImageUrl;
      setHandoverClaim(null);
      showToast('success', `Handover recorded! ${res.claim.itemReferenceNumber} marked as Recovered.`);
      onDataMutated();
      await loadAll();
      if (res.recoveryRecord) {
        setActiveReceipt({
          record: res.recoveryRecord,
          imageUrl: res.item?.imageUrl || fallbackImg,
        });
      }
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setHandoverSubmitting(false);
    }
  };

  const openReceiptForClaim = (clm: SerializedClaim & { item: SerializedItem | null }) => {
    const rec =
      recoveryRecords.find((r) => r.claimId === clm.id) ||
      recoveryRecords.find((r) => r.itemId === clm.itemId);
    if (rec) {
      setActiveReceipt({ record: rec, imageUrl: clm.item?.imageUrl || clm.itemImageUrl });
    } else {
      showToast('error', 'Recovery receipt details are not available for this claim yet.');
    }
  };

  const handleToggleUser = async (userId: string, nextActive: boolean) => {
    try {
      await api.toggleAdminUserStatus(userId, nextActive);
      showToast('success', `User account ${nextActive ? 'activated' : 'deactivated'}.`);
      await loadAll();
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handleExportCsv = async () => {
    try {
      await api.downloadAdminCsv();
      showToast('success', 'CSV summary report downloaded.');
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!officeSettings) return;
    try {
      await api.updateAdminSettings(officeSettings);
      showToast('success', 'Office settings saved.');
      onDataMutated();
      await loadAll();
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const handleAdminPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.changePassword({
        currentPassword: currPass,
        newPassword: newPass,
        confirmNewPassword: confirmPass,
      });
      setCurrPass('');
      setNewPass('');
      setConfirmPass('');
      showToast('success', res.message);
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    {
      id: 'reports',
      label: 'Manage Reports',
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
      badge: stats.pendingReports > 0 ? stats.pendingReports : undefined,
    },
    { id: 'items', label: 'Manage Items', icon: <Package className="w-4 h-4 shrink-0" /> },
    {
      id: 'claims',
      label: 'Manage Claims',
      icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
      badge: stats.pendingClaims > 0 ? stats.pendingClaims : undefined,
    },
    { id: 'users', label: 'Manage Users', icon: <Users className="w-4 h-4 shrink-0" /> },
    { id: 'logs', label: 'Activity Logs', icon: <History className="w-4 h-4 shrink-0" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const tabHeading: Record<AdminTab, string> = {
    dashboard: 'Administrator Dashboard',
    reports: 'Review & Approve Reports',
    items: 'Manage & Match Items',
    claims: 'Verify Claims & Confirm Releases',
    users: 'Manage Student Accounts',
    logs: 'Activity Logs',
    settings: 'Office & System Settings',
  };

  const filteredReports = reports.filter((r) =>
    reportFilter === 'all' ? true : r.status === reportFilter,
  );
  const filteredItems = items.filter((i) => {
    if (itemTypeFilter !== 'all' && i.itemType !== itemTypeFilter) return false;
    if (!itemSearch.trim()) return true;
    const q = itemSearch.toLowerCase();
    return `${i.referenceNumber} ${i.title} ${i.location} ${i.category} ${i.status}`
      .toLowerCase()
      .includes(q);
  });
  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return `${u.fullName} ${u.srCode || ''} ${u.email} ${u.program || ''}`
      .toLowerCase()
      .includes(q);
  });

  const lostCandidates = items.filter(
    (i) => i.itemType === 'lost' && i.status !== 'Recovered' && i.status !== 'Rejected',
  );
  const foundCandidates = items.filter(
    (i) => i.itemType === 'found' && i.status !== 'Recovered' && i.status !== 'Rejected',
  );

  // Suggest possible lost/found matches automatically by shared category or keyword
  const suggestedPairs = useMemo(() => {
    const pairs: Array<{ lost: SerializedItem; found: SerializedItem }> = [];
    for (const lost of lostCandidates) {
      if (lost.matchedItemId) continue;
      for (const found of foundCandidates) {
        if (found.matchedItemId) continue;
        const lostWords = lost.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
        const foundText = `${found.title} ${found.description}`.toLowerCase();
        const keywordHit = lostWords.some((w) => foundText.includes(w));
        if (lost.category === found.category || keywordHit) {
          pairs.push({ lost, found });
        }
      }
    }
    return pairs.slice(0, 3);
  }, [lostCandidates, foundCandidates]);

  const maxMonthlyVal = Math.max(
    1,
    ...monthlySeries.flatMap((m) => [m.lost, m.found, m.recovered]),
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#0E0D0E] text-[#231F20] dark:text-neutral-100">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Collapsible Administrator Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-50 retrace-gradient-vertical text-white flex flex-col justify-between transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="p-4 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <FlamingHorseLogo size="sm" showText={!collapsed} variant="light" />
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-white/80 hover:bg-white/10"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-white/80 hover:bg-white/10"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {!collapsed && (
            <div className="rounded-xl bg-black/25 border border-white/10 p-3 text-xs space-y-0.5">
              <p className="font-semibold text-white truncate">{admin.fullName}</p>
              <p className="text-white/75 truncate">{admin.title || 'CICS Administrator'}</p>
            </div>
          )}

          <nav className="space-y-1">
            {navItems.map((nav) => (
              <button
                key={nav.id}
                type="button"
                title={collapsed ? nav.label : undefined}
                onClick={() => {
                  setActiveTab(nav.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center' : 'justify-between'
                } px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  activeTab === nav.id
                    ? 'bg-white dark:bg-[#171516] text-[#69191C] dark:text-white shadow-xs'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  {nav.icon}
                  {!collapsed && nav.label}
                </span>
                {!collapsed && nav.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono-code ${
                      activeTab === nav.id ? 'bg-[#B91C23] text-white' : 'bg-white/20 text-white'
                    }`}
                  >
                    {nav.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/15 space-y-1">
          <button
            type="button"
            onClick={onBackPublic}
            title={collapsed ? 'Public Home' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center' : 'gap-3'
            } px-3 py-2 rounded-xl text-xs font-medium text-white/85 hover:bg-white/10`}
          >
            <Home className="w-4 h-4 shrink-0" />
            {!collapsed && 'Public Landing'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center' : 'gap-3'
            } px-3 py-2 rounded-xl text-xs font-semibold text-white/90 hover:bg-black/30`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && 'Logout'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white dark:bg-[#171516] border-b border-neutral-200 dark:border-neutral-800 px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                ReTrace Admin Portal · BSU JPLPC-Malvar CICS
              </p>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#231F20] dark:text-neutral-100 truncate">
                {tabHeading[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={handleExportCsv}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('claims')}
              className="px-3.5 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap tabular-nums"
            >
              Pending Claims ({stats.pendingClaims})
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {toast && (
            <div
              className={`no-print flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold border ${
                toast.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{toast.text}</span>
            </div>
          )}

          {/* TAB: ADMIN DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Needs Your Attention Quick Action Strip */}
              <div className="retrace-gradient rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold">
                    Needs Your Attention Today
                  </h2>
                  <p className="text-xs text-white/85 tabular-nums">
                    {stats.pendingReports} new report(s) waiting for approval ·{' '}
                    {stats.pendingClaims} claim(s) waiting for verification.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setReportFilter('Pending Review');
                      setActiveTab('reports');
                    }}
                    className="glass-hero-light inline-flex items-center gap-1.5 px-4 py-2 text-[#69191C] text-xs font-semibold whitespace-nowrap"
                  >
                    Review Reports ({stats.pendingReports})
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('claims')}
                    className="glass-hero-dark inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Verify Claims ({stats.pendingClaims})
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 8 KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Users', value: stats.totalUsers, tone: 'text-[#231F20] dark:text-neutral-100' },
                  { label: 'Total Lost Items', value: stats.totalLostItems, tone: 'text-[#B91C23] dark:text-[#F87171]' },
                  { label: 'Total Found Items', value: stats.totalFoundItems, tone: 'text-[#FF7028] dark:text-orange-400' },
                  { label: 'Pending Reports', value: stats.pendingReports, tone: 'text-amber-700 dark:text-amber-400' },
                  { label: 'Pending Claims', value: stats.pendingClaims, tone: 'text-[#ED1C24] dark:text-[#F87171]' },
                  { label: 'Unclaimed Items', value: stats.unclaimedItems, tone: 'text-neutral-700 dark:text-neutral-200' },
                  { label: 'Recovered Items', value: stats.recoveredItems, tone: 'text-emerald-700 dark:text-emerald-400' },
                  { label: 'Recovery Rate', value: `${stats.recoveryRate}%`, tone: 'text-[#69191C] dark:text-[#FCA5A5]' },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-1"
                  >
                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{kpi.label}</p>
                    <p className={`font-display text-2xl font-bold tabular-nums ${kpi.tone}`}>
                      {loading ? '—' : kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                        Monthly Reports &amp; Recoveries
                      </h2>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Lost, found, and recovered items by month
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-neutral-600 dark:text-neutral-300">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#231F20] dark:bg-neutral-300" /> Lost
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#B91C23]" /> Found
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#FF7028]" /> Recovered
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-4 pt-4 items-end h-52 border-b border-neutral-200 dark:border-neutral-800 pb-2">
                    {monthlySeries.map((m) => (
                      <div key={m.month} className="flex flex-col items-center gap-2 h-full justify-end">
                        <div className="flex items-end gap-1.5 h-36 w-full justify-center">
                          <div
                            title={`Lost: ${m.lost}`}
                            style={{ height: `${Math.max(10, (m.lost / maxMonthlyVal) * 100)}%` }}
                            className="w-3.5 sm:w-4 rounded-t bg-[#231F20] dark:bg-neutral-300 transition-all"
                          />
                          <div
                            title={`Found: ${m.found}`}
                            style={{ height: `${Math.max(10, (m.found / maxMonthlyVal) * 100)}%` }}
                            className="w-3.5 sm:w-4 rounded-t bg-[#B91C23] transition-all"
                          />
                          <div
                            title={`Recovered: ${m.recovered}`}
                            style={{
                              height: `${Math.max(10, (m.recovered / maxMonthlyVal) * 100)}%`,
                            }}
                            className="w-3.5 sm:w-4 rounded-t bg-[#FF7028] transition-all"
                          />
                        </div>
                        <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">{m.month}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                      Most Common Item Categories
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Breakdown across CICS reports</p>
                  </div>

                  <div className="space-y-3">
                    {categoryBreakdown.map((cat) => {
                      const pct = Math.round(
                        (cat.count / Math.max(1, stats.totalLostItems + stats.totalFoundItems)) *
                          100,
                      );
                      return (
                        <div key={cat.category} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#231F20] dark:text-neutral-200">{cat.category}</span>
                            <span className="font-mono-code text-neutral-600 dark:text-neutral-300 tabular-nums">
                              {cat.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full retrace-gradient rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recent Activity Logs */}
              <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                    Recent Activity
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="text-xs font-semibold text-[#B91C23] dark:text-[#F87171]"
                  >
                    See All Logs
                  </button>
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#231F20] dark:text-neutral-100">{log.action}</span>{' '}
                        <span className="text-neutral-600 dark:text-neutral-300">· {log.details}</span>
                      </div>
                      <span className="text-neutral-400 dark:text-neutral-500 tabular-nums shrink-0">
                        {formatDisplayDateTime(log.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: MANAGE REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700">
                  {['all', 'Pending Review', 'Approved', 'Rejected', 'Archived'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setReportFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        reportFilter === status
                          ? 'bg-white dark:bg-[#171516] text-[#69191C] dark:text-neutral-100 shadow-xs'
                          : 'text-neutral-600 dark:text-neutral-300 hover:text-[#231F20] dark:hover:text-white'
                      }`}
                    >
                      {status === 'all' ? 'All Reports' : status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFAFA] dark:bg-[#1E1B1D] border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Reference</th>
                      <th className="py-3 px-4 font-semibold">Item</th>
                      <th className="py-3 px-4 font-semibold">Type</th>
                      <th className="py-3 px-4 font-semibold">Reported By</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {filteredReports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40">
                        <td className="py-3 px-4 font-mono-code font-semibold text-[#69191C] dark:text-[#FCA5A5] whitespace-nowrap">
                          {rep.itemReferenceNumber}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#231F20] dark:text-neutral-100">{rep.itemName}</p>
                          <p className="text-neutral-500 dark:text-neutral-400">{rep.category}</p>
                        </td>
                        <td className="py-3 px-4 capitalize text-neutral-700 dark:text-neutral-200">{rep.itemType}</td>
                        <td className="py-3 px-4">
                          <p className="text-[#231F20] dark:text-neutral-100 font-medium">{rep.reporterName}</p>
                          <p className="font-mono-code text-neutral-500 dark:text-neutral-400">{rep.reporterSrCode}</p>
                        </td>
                        <td className="py-3 px-4">
                          <StatusLabel status={rep.status} />
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          {rep.status === 'Pending Review' && (
                            <button
                              type="button"
                              onClick={() => handleQuickApprove(rep)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                            >
                              Quick Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openReportModal(rep)}
                            className="px-3 py-1.5 rounded-lg bg-[#231F20] text-white text-xs font-semibold hover:bg-[#69191C]"
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: MANAGE ITEMS */}
          {activeTab === 'items' && (
            <div className="space-y-6">
              {/* Smart Suggested Matches */}
              {suggestedPairs.length > 0 && (
                <div className="bg-white dark:bg-[#171516] rounded-xl border border-[#B91C23]/25 dark:border-[#F87171]/30 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                    <Sparkles className="w-4 h-4" />
                    Suggested Possible Matches (1-Click Link)
                  </div>
                  <div className="space-y-2">
                    {suggestedPairs.map((pair) => (
                      <div
                        key={`${pair.lost.id}-${pair.found.id}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 px-3.5 py-2.5 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-medium text-[#231F20] dark:text-neutral-100">
                            Lost: <span className="font-mono-code">{pair.lost.referenceNumber}</span>{' '}
                            ({pair.lost.title})
                          </p>
                          <p className="text-neutral-600 dark:text-neutral-300">
                            Found:{' '}
                            <span className="font-mono-code">{pair.found.referenceNumber}</span> (
                            {pair.found.title})
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => linkMatchPair(pair.lost.id, pair.found.id)}
                          className="px-3.5 py-1.5 rounded-lg retrace-gradient text-white font-semibold whitespace-nowrap shrink-0"
                        >
                          Link Match &amp; Notify
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Manual Match Lost & Found Reports Box */}
              <form
                onSubmit={handleMatchItems}
                className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#B91C23] dark:text-[#F87171]" />
                  <h2 className="font-display text-sm font-bold text-[#231F20] dark:text-neutral-100">
                    Match Lost &amp; Found Reports Manually
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                      Lost Item
                    </label>
                    <select
                      value={matchLostId}
                      onChange={(e) => setMatchLostId(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                    >
                      <option value="">Choose a Lost Item...</option>
                      {lostCandidates.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.referenceNumber} · {i.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                      Found Item
                    </label>
                    <select
                      value={matchFoundId}
                      onChange={(e) => setMatchFoundId(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                    >
                      <option value="">Choose a Found Item...</option>
                      {foundCandidates.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.referenceNumber} · {i.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={!matchLostId || !matchFoundId}
                    className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold disabled:opacity-50"
                  >
                    Link Match &amp; Notify Student
                  </button>
                </div>
              </form>

              {/* Search & Filter Items */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder="Search items by reference number, name, location, or status..."
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 text-xs"
                  />
                </div>
                <select
                  value={itemTypeFilter}
                  onChange={(e) => setItemTypeFilter(e.target.value)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                >
                  <option value="all">All Types</option>
                  <option value="lost">Lost Only</option>
                  <option value="found">Found Only</option>
                </select>
              </div>

              <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFAFA] dark:bg-[#1E1B1D] border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Ref No.</th>
                      <th className="py-3 px-4 font-semibold">Item Name</th>
                      <th className="py-3 px-4 font-semibold">Type</th>
                      <th className="py-3 px-4 font-semibold">Location / Storage</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {filteredItems.map((item) => (
                      <tr key={item.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40">
                        <td className="py-3 px-4 font-mono-code font-semibold text-[#69191C] dark:text-[#FCA5A5] whitespace-nowrap">
                          {item.referenceNumber}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#231F20] dark:text-neutral-100">{item.title}</p>
                          <p className="text-neutral-500 dark:text-neutral-400">{item.category}</p>
                        </td>
                        <td className="py-3 px-4 capitalize text-neutral-700 dark:text-neutral-200">{item.itemType}</td>
                        <td className="py-3 px-4">
                          <p className="text-[#231F20] dark:text-neutral-100">{item.location}</p>
                          {item.storageLocation && (
                            <p className="text-neutral-500 dark:text-neutral-400">Stored: {item.storageLocation}</p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <StatusLabel status={item.status} />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openEditItem(item)}
                            className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: MANAGE CLAIMS */}
          {activeTab === 'claims' && (
            <div className="space-y-4">
              {claims.length === 0 ? (
                <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                  No ownership claims submitted yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {claims.map((clm) => (
                    <div
                      key={clm.id}
                      className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-20 h-16 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 shrink-0">
                          <ItemVisual
                            src={clm.itemImageUrl}
                            alt={clm.itemName}
                            category="Claim"
                            className="w-full h-full"
                          />
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono-code font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                              {clm.itemReferenceNumber}
                            </span>
                            <span className="text-neutral-300 dark:text-neutral-600">·</span>
                            <StatusLabel status={clm.status} />
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#231F20] dark:text-neutral-100">
                            {clm.itemName}
                          </h3>
                          <p className="text-xs text-neutral-600 dark:text-neutral-300">
                            Claimant: <strong>{clm.claimantName}</strong> (
                            <span className="font-mono-code">{clm.claimantSrCode}</span>) ·{' '}
                            {clm.claimantEmail}
                          </p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
                            Proof: {clm.proofOfOwnership}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {clm.status === 'Recovered' ? (
                          <button
                            type="button"
                            onClick={() => openReceiptForClaim(clm)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap shrink-0"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            View Receipt
                          </button>
                        ) : (
                          clm.status !== 'Rejected' && (
                            <button
                              type="button"
                              onClick={() => openHandoverModal(clm)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap shrink-0"
                            >
                              <PackageCheck className="w-3.5 h-3.5" />
                              Mark Person Got Item
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          onClick={() => openClaimModal(clm)}
                          className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          Check Proof &amp; Update
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: MANAGE USERS */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search students by name, SR Code, email, or program..."
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 text-xs"
                />
              </div>

              <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFAFA] dark:bg-[#1E1B1D] border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-3 px-4 font-semibold">SR Code</th>
                      <th className="py-3 px-4 font-semibold">Full Name &amp; Email</th>
                      <th className="py-3 px-4 font-semibold">Program &amp; Year</th>
                      <th className="py-3 px-4 font-semibold">Activity</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40">
                        <td className="py-3 px-4 font-mono-code font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                          {u.srCode}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#231F20] dark:text-neutral-100">{u.fullName}</p>
                          <p className="text-neutral-500 dark:text-neutral-400">{u.email}</p>
                        </td>
                        <td className="py-3 px-4 text-neutral-700 dark:text-neutral-200">
                          {u.program} · {u.yearLevel}
                        </td>
                        <td className="py-3 px-4 tabular-nums text-neutral-700 dark:text-neutral-200">
                          {u.reportCount} report(s) · {u.claimCount} claim(s)
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-semibold ${
                              u.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleUser(u.id, !u.isActive)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                              u.isActive
                                ? 'border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50'
                                : 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                            }`}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: ACTIVITY LOGS */}
          {activeTab === 'logs' && (
            <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAFAFA] dark:bg-[#1E1B1D] border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Timestamp</th>
                    <th className="py-3 px-4 font-semibold">Actor</th>
                    <th className="py-3 px-4 font-semibold">Action</th>
                    <th className="py-3 px-4 font-semibold">Target</th>
                    <th className="py-3 px-4 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40">
                      <td className="py-3 px-4 tabular-nums text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                        {formatDisplayDateTime(log.timestamp)}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#231F20] dark:text-neutral-100 whitespace-nowrap">
                        {log.actorName}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#69191C] dark:text-[#FCA5A5] whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="py-3 px-4 font-mono-code text-neutral-500 dark:text-neutral-400">{log.targetType}</td>
                      <td className="py-3 px-4 text-neutral-700 dark:text-neutral-200">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB: SETTINGS */}
          {activeTab === 'settings' && officeSettings && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleSaveSettings}
                className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-4"
              >
                <h2 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                  CICS Lost &amp; Found Office Details
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Office Name</label>
                  <input
                    type="text"
                    value={officeSettings.officeName}
                    onChange={(e) =>
                      setOfficeSettings({ ...officeSettings, officeName: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Office Location</label>
                  <input
                    type="text"
                    value={officeSettings.officeLocation}
                    onChange={(e) =>
                      setOfficeSettings({ ...officeSettings, officeLocation: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Office Hours</label>
                  <input
                    type="text"
                    value={officeSettings.officeHours}
                    onChange={(e) =>
                      setOfficeSettings({ ...officeSettings, officeHours: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={officeSettings.contactEmail}
                    onChange={(e) =>
                      setOfficeSettings({ ...officeSettings, contactEmail: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                    Default Turnover Desk
                  </label>
                  <input
                    type="text"
                    value={officeSettings.defaultTurnoverDesk}
                    onChange={(e) =>
                      setOfficeSettings({
                        ...officeSettings,
                        defaultTurnoverDesk: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold"
                >
                  Save Office Settings
                </button>
              </form>

              <form
                onSubmit={handleAdminPasswordUpdate}
                className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-6 space-y-4 h-fit"
              >
                <h2 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                  Update Admin Password
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Admin Account: <span className="font-mono-code">{admin.email}</span>
                </p>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#231F20] text-white text-xs font-semibold hover:bg-[#69191C]"
                >
                  Save New Password
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Modal: Review Report */}
      {reviewingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 max-w-xl w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                Review Report · {reviewingReport.itemReferenceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setReviewingReport(null)}
                className="p-1.5 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reviewingReport.item && (
              <div className="flex items-start gap-4 rounded-xl bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-3.5">
                <div className="w-24 h-20 rounded-lg overflow-hidden shrink-0">
                  <ItemVisual
                    src={reviewingReport.item.imageUrl}
                    alt={reviewingReport.itemName}
                    category={reviewingReport.category}
                    className="w-full h-full"
                  />
                </div>
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-[#231F20] dark:text-neutral-100">
                    Submitted by {reviewingReport.reporterName} ({reviewingReport.reporterSrCode})
                  </p>
                  <p className="text-neutral-600 dark:text-neutral-300">
                    {reviewingReport.item.location} ·{' '}
                    {formatDisplayDate(reviewingReport.item.dateOccurred)} at{' '}
                    {reviewingReport.item.timeOccurred}
                  </p>
                  {reviewingReport.item.turnoverLocation && (
                    <p className="text-neutral-600 dark:text-neutral-300">
                      Turned in at: {reviewingReport.item.turnoverLocation}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Item Title</label>
                <input
                  type="text"
                  value={repTitle}
                  onChange={(e) => setRepTitle(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Public Description</label>
                <textarea
                  rows={2}
                  value={repDesc}
                  onChange={(e) => setRepDesc(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                  Storage Shelf / Cabinet (For Found Items)
                </label>
                <input
                  type="text"
                  value={repStorage}
                  onChange={(e) => setRepStorage(e.target.value)}
                  placeholder="e.g., Cabinet A · Shelf 2"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Note for Student</label>
                <textarea
                  rows={2}
                  value={repRemarks}
                  onChange={(e) => setRepRemarks(e.target.value)}
                  placeholder="Optional note sent to the reporter"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => handleReviewReport('Archived')}
                className="px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
              >
                Archive
              </button>
              <button
                type="button"
                onClick={() => handleReviewReport('Rejected')}
                className="px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => handleReviewReport('Approved')}
                className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold"
              >
                Approve &amp; Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Item Record */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                Edit Item Record
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Reference Number</label>
                <input
                  type="text"
                  required
                  value={itmRef}
                  onChange={(e) => setItmRef(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm font-mono-code"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Storage Location</label>
                <input
                  type="text"
                  value={itmStorage}
                  onChange={(e) => setItmStorage(e.target.value)}
                  placeholder="e.g., Cabinet A · Shelf 2"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Status</label>
                <select
                  value={itmStatus}
                  onChange={(e) => setItmStatus(e.target.value as ItemStatus)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                >
                  {[
                    'Pending Review',
                    'Published',
                    'Matched',
                    'Under Claim',
                    'Ready for Pickup',
                    'Recovered',
                    'Rejected',
                    'Archived',
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                  Private Verification Notes (Admin Only)
                </label>
                <textarea
                  rows={2}
                  value={itmNotes}
                  onChange={(e) => setItmNotes(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Verify Claim & Confirm Release */}
      {reviewingClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 max-w-xl w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                Verify Ownership Claim · {reviewingClaim.itemReferenceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setReviewingClaim(null)}
                className="p-1.5 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-4 space-y-2 text-xs text-neutral-700 dark:text-neutral-200">
              <p>
                <strong>Student:</strong> {reviewingClaim.claimantName} (
                <span className="font-mono-code">{reviewingClaim.claimantSrCode}</span>) ·{' '}
                {reviewingClaim.claimantEmail}
              </p>
              <p>
                <strong>Proof Provided:</strong> {reviewingClaim.proofOfOwnership}
              </p>
              <p>
                <strong>Identifying Details:</strong> {reviewingClaim.identifyingDetails}
              </p>
              <p>
                <strong>Explanation:</strong> {reviewingClaim.explanation}
              </p>
              {reviewingClaim.item?.confidentialNotes && (
                <p className="text-[#69191C] dark:text-[#FCA5A5] pt-1 border-t border-neutral-200 dark:border-neutral-800">
                  <strong>Hidden Item Reference Note:</strong>{' '}
                  {reviewingClaim.item.confidentialNotes}
                </p>
              )}
              {reviewingClaim.supportingDocUrl && (
                <div className="pt-2">
                  <p className="font-semibold mb-1">Attached Proof Photo:</p>
                  <img
                    src={reviewingClaim.supportingDocUrl}
                    alt="Claimant supporting document"
                    className="max-h-40 rounded-lg border border-neutral-200 dark:border-neutral-700"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Update Claim Status</label>
                <select
                  value={clmStatus}
                  onChange={(e) => setClmStatus(e.target.value as ClaimStatus)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100"
                >
                  {[
                    'Pending',
                    'Under Verification',
                    'Approved',
                    'Rejected',
                    'Ready for Pickup',
                    'Recovered',
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Note for Student</label>
                <textarea
                  rows={2}
                  value={clmRemarks}
                  onChange={(e) => setClmRemarks(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">Pickup Instructions</label>
                <input
                  type="text"
                  value={clmPickup}
                  onChange={(e) => setClmPickup(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => handleReviewClaim('Rejected')}
                className="px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => handleReviewClaim('Ready for Pickup')}
                className="px-3.5 py-2 rounded-lg border border-[#B91C23] dark:border-[#F87171] text-xs font-semibold text-[#69191C] dark:text-[#FCA5A5] hover:bg-[#B91C23]/5 dark:hover:bg-[#B91C23]/15"
              >
                Mark Ready for Pickup
              </button>
              <button
                type="button"
                onClick={() => handleReviewClaim()}
                className="px-4 py-2 rounded-lg bg-[#231F20] text-white text-xs font-semibold hover:bg-[#69191C]"
              >
                Save Status
              </button>
              {reviewingClaim.status !== 'Recovered' && (
                <button
                  type="button"
                  onClick={() => {
                    const target = reviewingClaim;
                    setReviewingClaim(null);
                    openHandoverModal(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  Confirm Person Got Item
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Person Got Item (Handover) */}
      {handoverClaim && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-handover-title"
        >
          <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-2xl max-w-md w-full overflow-hidden my-8">
            <div className="retrace-gradient px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5" />
                <div>
                  <p className="text-[11px] text-white/80">
                    {handoverClaim.itemReferenceNumber}
                  </p>
                  <h3 id="admin-handover-title" className="font-display text-base font-bold">
                    Confirm Item Handover
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHandoverClaim(null)}
                className="p-1.5 rounded-lg text-white/80 hover:bg-white/15"
                aria-label="Close handover modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmHandover} className="p-6 space-y-4">
              <div className="flex items-center gap-3 rounded-xl bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-3">
                <div className="w-14 h-12 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 shrink-0">
                  <ItemVisual
                    src={handoverClaim.itemImageUrl}
                    alt={handoverClaim.itemName}
                    category="Handover"
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0 text-xs">
                  <p className="font-semibold text-[#231F20] dark:text-neutral-100 truncate">
                    {handoverClaim.itemName}
                  </p>
                  <p className="text-neutral-500 dark:text-neutral-400">
                    Claimant: {handoverClaim.claimantName} (
                    <span className="font-mono-code">{handoverClaim.claimantSrCode}</span>)
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                  Person Who Received the Item
                </label>
                <input
                  type="text"
                  required
                  value={handoverRecipient}
                  onChange={(e) => setHandoverRecipient(e.target.value)}
                  placeholder="Full name of student receiving item"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={handoverIdChecked}
                  onChange={(e) => setHandoverIdChecked(e.target.checked)}
                  className="mt-0.5 accent-emerald-700"
                />
                <span className="text-xs text-emerald-950 dark:text-emerald-200 font-medium leading-relaxed">
                  Verified Student ID / ownership proof at the CICS office desk before releasing
                  the item.
                </span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#231F20] dark:text-neutral-200 mb-1">
                  Handover Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={handoverNotes}
                  onChange={(e) => setHandoverNotes(e.target.value)}
                  placeholder="e.g., Claimed in person with BSU ID, item in good condition."
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 dark:placeholder:text-neutral-500 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setHandoverClaim(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={handoverSubmitting || !handoverIdChecked}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  {handoverSubmitting ? 'Recording...' : 'Confirm Person Got the Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Item Recovery Receipt Modal */}
      <RecoveryReceiptModal
        record={activeReceipt?.record ?? null}
        imageUrl={activeReceipt?.imageUrl}
        onClose={() => setActiveReceipt(null)}
      />
    </div>
  );
};
