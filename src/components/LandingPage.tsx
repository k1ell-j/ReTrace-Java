import React, { useEffect, useState } from 'react';
import {
  Search,
  ArrowRight,
  Menu,
  X,
  FilePlus2,
  PackageCheck,
  ShieldCheck,
  MapPin,
  Clock,
  Mail,
} from 'lucide-react';
import {
  ITEM_CATEGORIES,
  type SerializedItem,
  type SerializedRecoveryRecord,
  type SerializedUser,
} from '../models/ReTraceModels';
import { api, type OfficeSettings } from '../services/api';
import { FlamingHorseLogo } from './FlamingHorseLogo';
import { BrowseItemsView } from './BrowseItemsView';
import { ItemVisual, StatusBanner, formatDisplayDate } from './ItemVisual';
import { ThemeToggleButton } from './ThemeContext';

export type PublicSubView = 'home' | 'browse';

interface LandingPageProps {
  currentUser: SerializedUser | null;
  subView: PublicSubView;
  onChangeSubView: (view: PublicSubView) => void;
  onNavigateLogin: () => void;
  onNavigateRegister: () => void;
  onNavigatePortal: () => void;
  onQuickReport: (type: 'lost' | 'found') => void;
  onSelectItem: (item: SerializedItem) => void;
  refreshKey: number;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  currentUser,
  subView,
  onChangeSubView,
  onNavigateLogin,
  onNavigateRegister,
  onNavigatePortal,
  onQuickReport,
  onSelectItem,
  refreshKey,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroSearch, setHeroSearch] = useState('');
  const [browseQuery, setBrowseQuery] = useState('');
  const [browseCategory, setBrowseCategory] = useState('all');

  const [stats, setStats] = useState({
    totalLost: 0,
    totalFound: 0,
    recoveredCount: 0,
    recoveryRate: 0,
    registeredUsers: 0,
  });
  const [recentLost, setRecentLost] = useState<SerializedItem[]>([]);
  const [recentFound, setRecentFound] = useState<SerializedItem[]>([]);
  const [recoveredItems, setRecoveredItems] = useState<SerializedItem[]>([]);
  const [recoveryRecords, setRecoveryRecords] = useState<SerializedRecoveryRecord[]>([]);
  const [officeSettings, setOfficeSettings] = useState<OfficeSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPublicOverview()
      .then((res) => {
        if (!active) return;
        setStats(res.stats);
        setRecentLost(res.recentLost);
        setRecentFound(res.recentFound);
        setRecoveredItems(res.recoveredItems);
        setRecoveryRecords(res.recoveryRecords);
        setOfficeSettings(res.officeSettings);
      })
      .catch(() => {
        // Keep graceful defaults
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const openBrowseWith = (query: string, category = 'all') => {
    setBrowseQuery(query);
    setBrowseCategory(category);
    onChangeSubView('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openBrowseWith(heroSearch, 'all');
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    if (subView !== 'home') {
      onChangeSubView('home');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#0E0D0E] text-[#231F20] dark:text-neutral-100">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#171516]/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              onChangeSubView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C23] rounded-lg"
          >
            <FlamingHorseLogo size="sm" showText variant="dark" />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600 dark:text-neutral-300">
            <button
              type="button"
              onClick={() => {
                onChangeSubView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hover:text-[#B91C23] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0 ${
                subView === 'home' ? 'text-[#231F20] dark:text-white font-semibold' : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => openBrowseWith('', 'all')}
              className={`hover:text-[#B91C23] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0 ${
                subView === 'browse' ? 'text-[#231F20] dark:text-white font-semibold' : ''
              }`}
            >
              Browse Items
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-[#B91C23] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about-retrace')}
              className="hover:text-[#B91C23] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0"
            >
              About Us
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton />
            {currentUser ? (
              <button
                type="button"
                onClick={onNavigatePortal}
                className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                {currentUser.role === 'administrator' ? 'Admin Dashboard' : 'My Dashboard'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="px-4 py-2 border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-[#231F20] dark:text-neutral-100 whitespace-nowrap shrink-0"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={onNavigateRegister}
                  className="px-4 py-2 retrace-gradient text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Register
                </button>
              </>
            )}
          </div>

          <div className="md:hidden flex items-center gap-2">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="p-2 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171516] px-4 py-4 space-y-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onChangeSubView('home');
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#231F20] dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openBrowseWith('', 'all');
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#231F20] dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Browse Items
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#231F20] dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about-retrace')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#231F20] dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              About Us
            </button>
            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigatePortal();
                  }}
                  className="flex-1 py-2.5 rounded-lg retrace-gradient text-white text-sm font-semibold"
                >
                  Open Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateLogin();
                    }}
                    className="flex-1 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-sm font-semibold text-[#231F20] dark:text-neutral-100"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateRegister();
                    }}
                    className="flex-1 py-2.5 rounded-lg retrace-gradient text-white text-sm font-semibold"
                  >
                    Register
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {subView === 'browse' ? (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#B91C23] dark:text-[#F87171]">
                CICS Department · Batangas State University – TNEU, JPLPC-Malvar
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#231F20] dark:text-neutral-100 mt-1">
                Browse Lost &amp; Found Items
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1">
                Click any item card to view its details or submit an ownership claim.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onQuickReport('lost')}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#171516] text-xs font-semibold text-[#231F20] dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap"
              >
                Report Lost Item
              </button>
              <button
                type="button"
                onClick={() => onQuickReport('found')}
                className="px-4 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap"
              >
                Report Found Item
              </button>
            </div>
          </div>

          <BrowseItemsView
            initialQuery={browseQuery}
            initialCategory={browseCategory}
            onSelectItem={onSelectItem}
            refreshKey={refreshKey}
          />
        </main>
      ) : (
        <main className="flex-1">
          {/* Hero Section */}
          <section className="relative overflow-hidden retrace-gradient text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-28 -left-20 w-[420px] h-[420px] rounded-full bg-[#FFB347]/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 right-10 w-[480px] h-[480px] rounded-full bg-[#FF7028]/20 blur-3xl"
            />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <p className="text-xs sm:text-sm font-medium text-white/85 tracking-wide">
                    Batangas State University – TNEU · JPLPC-Malvar Campus · CICS Department
                  </p>

                  <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.1] text-balance">
                    Lost Something? Let&apos;s ReTrace It.
                  </h1>

                  <p className="text-base sm:text-lg text-white/90 max-w-2xl leading-relaxed">
                    A centralized lost and found platform that helps the CICS community report,
                    track, and recover personal belongings.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onQuickReport('lost')}
                      className="glass-hero-light px-5 py-3 text-[#69191C] text-sm font-semibold whitespace-nowrap"
                    >
                      Report Lost Item
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickReport('found')}
                      className="glass-hero-dark px-5 py-3 text-white text-sm font-semibold whitespace-nowrap"
                    >
                      Report Found Item
                    </button>
                    <button
                      type="button"
                      onClick={() => openBrowseWith('', 'all')}
                      className="glass-hero-clear inline-flex items-center gap-2 px-5 py-3 text-white text-sm font-semibold whitespace-nowrap"
                    >
                      Browse Items
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
                  <FlamingHorseLogo size="hero" showText={false} variant="light" subtle />
                </div>
              </div>
            </div>
          </section>

          {/* System Statistics Strip */}
          <section className="bg-white dark:bg-[#171516] border-b border-neutral-200 dark:border-neutral-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:divide-x lg:divide-neutral-200 dark:lg:divide-neutral-800">
                <div className="space-y-1 lg:pr-6">
                  <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Lost Items Reported
                  </p>
                  <p className="font-display text-3xl font-bold text-[#231F20] dark:text-neutral-100 tabular-nums">
                    {stats.totalLost}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Active student reports
                  </p>
                </div>
                <div className="space-y-1 lg:px-6">
                  <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Found Items Turned In
                  </p>
                  <p className="font-display text-3xl font-bold text-[#B91C23] dark:text-[#F87171] tabular-nums">
                    {stats.totalFound}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Safe at CICS custody desks
                  </p>
                </div>
                <div className="space-y-1 lg:px-6">
                  <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Successfully Recovered
                  </p>
                  <p className="font-display text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {stats.recoveredCount}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Returned to owners
                  </p>
                </div>
                <div className="space-y-1 lg:pl-6">
                  <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Recovery Rate
                  </p>
                  <p className="font-display text-3xl font-bold text-[#FF7028] dark:text-orange-400 tabular-nums">
                    {stats.recoveryRate}%
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {stats.registeredUsers} CICS community members
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Quick Search + 1-Click Category Shortcuts */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-6">
            <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 sm:p-8 shadow-xs space-y-5">
              <div className="max-w-3xl">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#231F20] dark:text-neutral-100">
                  Find Your Missing Item Fast
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1">
                  Search by item name, classroom, or tap a category below to jump straight to
                  matching reports.
                </p>
              </div>
              <form
                onSubmit={handleHeroSearchSubmit}
                className="flex flex-col sm:flex-row gap-3"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Try: student ID, wallet, laptop sleeve, earbuds, Room 302..."
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/25 focus:border-[#B91C23]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl retrace-gradient text-white text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                >
                  Search Items
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mr-1">
                  Quick browse:
                </span>
                {ITEM_CATEGORIES.slice(0, 6).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => openBrowseWith('', cat)}
                    className="px-3 py-1.5 rounded-lg bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-[#231F20] dark:text-neutral-200 hover:border-[#B91C23] hover:text-[#69191C] dark:hover:text-[#FCA5A5] transition-colors"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Recently Reported Lost Items */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#231F20] dark:text-neutral-100">
                  Recently Reported Lost Items
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1">
                  Seen any of these around campus? Click an item to view details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openBrowseWith('', 'all')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C23] dark:text-[#F87171] hover:text-[#69191C] dark:hover:text-[#FCA5A5] whitespace-nowrap shrink-0"
              >
                See All Items
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-72 rounded-xl bg-neutral-200 dark:bg-neutral-800 animate-pulse"
                  />
                ))}
              </div>
            ) : recentLost.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-white dark:bg-[#171516] px-6 py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                No lost items reported yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recentLost.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => onSelectItem(item)}
                    className="cursor-pointer bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col hover:border-[#B91C23]/50 dark:hover:border-[#F87171]/50 hover:shadow-md dark:hover:shadow-black/40 transition-all"
                  >
                    <div className="h-44 bg-neutral-100 dark:bg-neutral-800 relative">
                      <ItemVisual
                        src={item.imageUrl}
                        alt={item.title}
                        category={item.category}
                        className="w-full h-full"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/70 to-transparent flex items-end justify-between px-4 pb-2 text-white text-xs">
                        <span className="font-mono-code">{item.referenceNumber}</span>
                        <span className="font-semibold">Lost</span>
                      </div>
                    </div>
                    <StatusBanner status={item.status} rightLabel={item.category} />
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <h3 className="font-display text-base font-semibold text-[#231F20] dark:text-neutral-100 line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </p>
                      </div>
                      <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                        <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                          {formatDisplayDate(item.dateOccurred)}
                        </span>
                        <span className="text-xs font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                          View Details
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Recently Reported Found Items */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#231F20] dark:text-neutral-100">
                  Recently Found Items
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1">
                  Turned-in belongings waiting for their rightful owners. Click to view and claim.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openBrowseWith('', 'all')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C23] dark:text-[#F87171] hover:text-[#69191C] dark:hover:text-[#FCA5A5] whitespace-nowrap shrink-0"
              >
                Browse All Found Items
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {!loading && recentFound.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-white dark:bg-[#171516] px-6 py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                No found items listed yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recentFound.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => onSelectItem(item)}
                    className="cursor-pointer bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col hover:border-[#B91C23]/50 dark:hover:border-[#F87171]/50 hover:shadow-md dark:hover:shadow-black/40 transition-all"
                  >
                    <div className="h-44 bg-neutral-100 dark:bg-neutral-800 relative">
                      <ItemVisual
                        src={item.imageUrl}
                        alt={item.title}
                        category={item.category}
                        className="w-full h-full"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/70 to-transparent flex items-end justify-between px-4 pb-2 text-white text-xs">
                        <span className="font-mono-code">{item.referenceNumber}</span>
                        <span className="font-semibold">Found</span>
                      </div>
                    </div>
                    <StatusBanner status={item.status} rightLabel={item.category} />
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <h3 className="font-display text-base font-semibold text-[#231F20] dark:text-neutral-100 line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </p>
                      </div>
                      <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                        <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                          {formatDisplayDate(item.dateOccurred)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectItem(item);
                          }}
                          className="px-3.5 py-1.5 bg-[#231F20] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          View &amp; Claim
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Successfully Recovered Items */}
          <section className="bg-white dark:bg-[#171516] border-y border-neutral-200 dark:border-neutral-800 py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#231F20] dark:text-neutral-100">
                  Successfully Recovered Items
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1">
                  Items already verified and returned to CICS students.
                </p>
              </div>

              {!loading && recoveredItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#1E1B1D] px-6 py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                  No recovered items recorded yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recoveredItems.map((item) => {
                    const rec = recoveryRecords.find((r) => r.itemId === item.id);
                    return (
                      <article
                        key={item.id}
                        className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#1E1B1D] overflow-hidden flex flex-col"
                      >
                        <div className="h-40 bg-neutral-100 dark:bg-neutral-800 relative">
                          <ItemVisual
                            src={item.imageUrl}
                            alt={item.title}
                            category={item.category}
                            className="w-full h-full"
                          />
                        </div>
                        <StatusBanner status="Recovered" rightLabel={item.referenceNumber} />
                        <div className="p-5 space-y-2">
                          <h3 className="font-display text-base font-semibold text-[#231F20] dark:text-neutral-100">
                            {item.title}
                          </h3>
                          <p className="text-xs text-neutral-600 dark:text-neutral-300">
                            {item.category} · Returned {formatDisplayDate(rec?.recoveredAt || item.updatedAt)}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* How ReTrace Works */}
          <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold text-[#B91C23] dark:text-[#F87171]">
                Simple 3-Step Process
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231F20] dark:text-neutral-100 mt-1">
                How ReTrace Works
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-2">
                Whether you lost a belonging or found one on campus, getting it back is easy.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-7 space-y-4">
                <div className="w-10 h-10 rounded-lg retrace-gradient text-white flex items-center justify-center">
                  <FilePlus2 className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#231F20] dark:text-neutral-100">
                  01. Report
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Fill out a quick form with the item name, where and when it was lost or found, and
                  a photo if you have one.
                </p>
              </div>

              <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-7 space-y-4">
                <div className="w-10 h-10 rounded-lg retrace-gradient text-white flex items-center justify-center">
                  <PackageCheck className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#231F20] dark:text-neutral-100">
                  02. Track
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Watch your dashboard and notifications as CICS staff verify listings, spot
                  matches, and review ownership claims.
                </p>
              </div>

              <div className="bg-white dark:bg-[#171516] rounded-xl border border-neutral-200 dark:border-neutral-800 p-7 space-y-4">
                <div className="w-10 h-10 rounded-lg retrace-gradient text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#231F20] dark:text-neutral-100">
                  03. Recover
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Once approved, bring your Student ID or proof of ownership to the CICS Desk to
                  pick up your item safely.
                </p>
              </div>
            </div>
          </section>

          {/* About the System & University Info */}
          <section
            id="about-retrace"
            className="bg-white dark:bg-[#171516] border-t border-neutral-200 dark:border-neutral-800 py-16"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-semibold text-[#B91C23] dark:text-[#F87171]">
                  About ReTrace
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231F20] dark:text-neutral-100">
                  Built for the BSU JPLPC-Malvar CICS Community
                </h2>
                <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  ReTrace serves the College of Informatics and Computing Sciences (CICS) at
                  Batangas State University – The National Engineering University, JPLPC-Malvar
                  Campus.
                </p>
                <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Instead of asking around group chats or checking paper logbooks, students can
                  search verified items, submit reports in seconds, and claim belongings safely
                  through CICS staff verification.
                </p>
              </div>

              <div className="lg:col-span-5 bg-[#FAFAFA] dark:bg-[#1E1B1D] rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 sm:p-7 space-y-4">
                <h3 className="font-display text-base font-bold text-[#231F20] dark:text-neutral-100">
                  Where to Pick Up &amp; Turn In Items
                </h3>
                <div className="space-y-3 text-sm text-neutral-700 dark:text-neutral-300">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] mt-0.5 shrink-0" />
                    <span>
                      {officeSettings?.officeLocation ||
                        'CICS Faculty & Student Services Office, 2nd Floor, BSU JPLPC-Malvar'}
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] mt-0.5 shrink-0" />
                    <span>
                      {officeSettings?.officeHours || 'Monday – Friday, 8:00 AM – 5:00 PM'}
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] mt-0.5 shrink-0" />
                    <span>
                      {officeSettings?.contactEmail || 'cics.retrace@g.batstate-u.edu.ph'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Footer */}
      <footer className="bg-[#231F20] text-white/90 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-5 space-y-3">
              <FlamingHorseLogo size="md" showText variant="light" />
              <p className="text-xs font-semibold tracking-wider text-[#FFB347] uppercase">
                Report. Track. Recover.
              </p>
              <p className="text-xs text-white/70 max-w-sm leading-relaxed">
                ReTrace: A Web-Based Resource Recovery and Asset Optimization System for Batangas
                State University – TNEU, JPLPC-Malvar Campus for CICS Department.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-xs">
              <p className="font-display font-semibold text-white">Navigation</p>
              <ul className="space-y-2 text-white/70">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeSubView('home');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hover:text-white transition-colors"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openBrowseWith('', 'all')}
                    className="hover:text-white transition-colors"
                  >
                    Browse Items
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('how-it-works')}
                    className="hover:text-white transition-colors"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('about-retrace')}
                    className="hover:text-white transition-colors"
                  >
                    About Us
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-xs">
              <p className="font-display font-semibold text-white">University Information</p>
              <p className="text-white/70 leading-relaxed">
                Batangas State University – The National Engineering University
                <br />
                JPLPC-Malvar Campus · General Malvar Avenue, Poblacion, Malvar, Batangas
                <br />
                College of Informatics and Computing Sciences (CICS)
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
            <span>© 2026 ReTrace · CICS Department, BSU JPLPC-Malvar</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
