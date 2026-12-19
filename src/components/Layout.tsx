import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  FileText,
  CreditCard,
  User,
  Activity,
  Settings,
  Bell,
  BellOff,
  Plus,
} from 'lucide-react';
import { limsApi } from '../api/client';
import { useActiveProfile } from '../context/ProfileContext';
import { REALTIME_POLL_MS } from '../shared/config';
import { useRecords } from '../hooks/useApi';
import { getNotificationsLastSeenAt, markNotificationsSeenNow } from '../utils/notifications';
import { DEFAULT_SETTINGS, SETTINGS_CHANGED_EVENT, SETTINGS_STORAGE_KEY, loadAppSettings } from '../utils/settings';

const getInitials = (name?: string | null) => {
  if (!name) return 'V';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const isRouteActive = (pathname: string, to: string) =>
  pathname === to || (to !== '/' && pathname.startsWith(to));

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [lastSeenAt, setLastSeenAt] = useState(0);
  const { profiles, activeProfile, activeProfileId } = useActiveProfile();
  const realtimePollMs = REALTIME_POLL_MS;

  const validActiveProfileId =
    activeProfileId && profiles.some((profile) => profile.id === activeProfileId) ? activeProfileId : '';

  const recordsQuery = useRecords(
    validActiveProfileId,
    { page: 1, page_size: 20, sort_by: 'date', sort_order: 'desc' },
    { refetchIntervalMs: realtimePollMs }
  );

  const billsQuery = useQuery({
    queryKey: ['notifications', 'bills', validActiveProfileId],
    queryFn: async () => {
      const res = await limsApi.getLinkedBills(validActiveProfileId);
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: Boolean(validActiveProfileId),
    refetchInterval: realtimePollMs,
  });

  const sidebarItems = [
    { to: '/', icon: LayoutDashboard, label: 'Home' },
    { to: '/records', icon: FileText, label: 'Records' },
    { to: '/smart-track', icon: Activity, label: 'Track' },
    { to: '/billing', icon: CreditCard, label: 'Billing' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  // Mobile floating pill bar: Home, Records, + Scan, Track, Billing (Profile via top-bar avatar)
  const mobileItems = [
    { to: '/', icon: LayoutDashboard, label: 'Home' },
    { to: '/records', icon: FileText, label: 'Records' },
    null,
    { to: '/smart-track', icon: Activity, label: 'Track' },
    { to: '/billing', icon: CreditCard, label: 'Billing' },
  ];

  useEffect(() => {
    const syncSettings = () => setSettings(loadAppSettings());
    syncSettings();
    setLastSeenAt(getNotificationsLastSeenAt());

    const handleStorage = (event: StorageEvent) => {
      if (event.key === SETTINGS_STORAGE_KEY) syncSettings();
      if (event.key === 'phr_notifications_last_seen_at') setLastSeenAt(getNotificationsLastSeenAt());
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(SETTINGS_CHANGED_EVENT, syncSettings);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(SETTINGS_CHANGED_EVENT, syncSettings);
    };
  }, []);

  useEffect(() => {
    let backButtonListener: any;
    const setupBackButton = async () => {
      const { Capacitor } = await import('@capacitor/core');
      if (!Capacitor.isNativePlatform()) return;
      const { App } = await import('@capacitor/app');
      backButtonListener = await App.addListener('backButton', (data) => {
        if (data.canGoBack) window.history.back();
        else App.exitApp();
      });
    };
    setupBackButton();
    return () => {
      if (backButtonListener) backButtonListener.remove();
    };
  }, []);

  useEffect(() => {
    if (location.pathname === '/notifications') {
      markNotificationsSeenNow();
      setLastSeenAt(getNotificationsLastSeenAt());
    }
  }, [location.pathname]);

  const unreadCount = (() => {
    const recordItems = (recordsQuery.data?.items || []).filter((record: any) => {
      if (!settings.pushNotifications) return false;
      const ts = new Date(record.date).getTime();
      return Number.isFinite(ts) && ts > lastSeenAt;
    });
    const billItems = (billsQuery.data || []).filter((bill: any) => {
      if (!settings.smsAlerts) return false;
      const ts = new Date(bill.invoiceDate || Date.now()).getTime();
      return Number.isFinite(ts) && ts > lastSeenAt;
    });
    return Math.min(recordItems.length + billItems.length, 99);
  })();

  const initials = getInitials(activeProfile?.full_name);

  return (
    <div
      className="flex min-h-dvh font-inter"
      style={{ backgroundColor: 'var(--phr-canvas)', backgroundImage: 'var(--phr-canvas-accent)', color: 'var(--phr-text)' }}
    >
      {/* Desktop Left Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-40 px-4 py-6 border-r"
        style={{ backgroundColor: 'var(--phr-surface)', borderColor: 'var(--phr-border)' }}
      >
        <Link to="/" className="flex items-center gap-2.5 px-2 mb-6 active:scale-95 transition-transform">
          <img src="/logo.png" alt="VaidyaOne" className="w-9 h-9 object-contain rounded-xl" />
          <div className="min-w-0">
            <div className="font-lexend font-bold text-base leading-tight truncate" style={{ color: 'var(--phr-text)' }}>
              VaidyaOne
            </div>
            <div className="text-[10px] font-medium truncate" style={{ color: 'var(--phr-text-muted)' }}>
              Personal Health Record
            </div>
          </div>
        </Link>

        <nav className="flex flex-col gap-1">
          {sidebarItems.map((item) => {
            const active = isRouteActive(location.pathname, item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all"
                style={
                  active
                    ? { backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }
                    : { color: 'var(--phr-text-secondary)' }
                }
              >
                <Icon size={18} strokeWidth={active ? 2.4 : 2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] font-medium"
            style={{ backgroundColor: 'var(--phr-surface-subtle)', color: 'var(--phr-text-secondary)' }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--phr-normal)', boxShadow: '0 0 0 3px var(--phr-normal-soft)' }}
            />
            <span className="truncate">Connected Health Vault</span>
          </div>
          <Link
            to="/upload"
            className="phr-brand-btn w-full py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Plus size={16} strokeWidth={2.6} />
            Scan / Upload Report
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60">
        {/* Sticky Glass Top Bar */}
        <header
          className="sticky top-0 z-30 h-14 sm:h-16 phr-glass border-b flex items-center justify-between px-3 sm:px-6 pt-[env(safe-area-inset-top)]"
          style={{ borderColor: 'var(--phr-border)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Link to="/" className="flex lg:hidden items-center gap-2 min-w-0 active:scale-95 transition-transform">
              <img src="/logo.png" alt="VaidyaOne" className="w-8 h-8 object-contain rounded-lg" />
              <div className="flex flex-col min-w-0">
                <span className="text-base font-lexend font-bold tracking-tight truncate" style={{ color: 'var(--phr-text)' }}>
                  VaidyaOne
                </span>
                <span className="hidden min-[401px]:block text-[10px] font-medium truncate" style={{ color: 'var(--phr-text-muted)' }}>
                  Personal Health Record
                </span>
              </div>
            </Link>
            {activeProfile && (
              <div className="hidden lg:flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--phr-text-muted)' }}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--phr-normal)' }} />
                <span>
                  Viewing <strong style={{ color: 'var(--phr-text)' }}>{activeProfile.full_name}</strong>
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => navigate('/notifications')}
              className="relative w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-95"
              style={
                location.pathname === '/notifications'
                  ? { backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }
                  : { backgroundColor: 'var(--phr-surface-subtle)', color: 'var(--phr-text-secondary)' }
              }
              title={settings.pushNotifications ? 'Notifications' : 'Notifications are off'}
            >
              {settings.pushNotifications ? <Bell size={17} strokeWidth={2.2} /> : <BellOff size={17} strokeWidth={2.2} />}
              {unreadCount > 0 && location.pathname !== '/notifications' && (
                <span
                  className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full text-white text-[9px] font-bold flex items-center justify-center"
                  style={{ backgroundColor: 'var(--phr-danger)' }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => navigate('/settings')}
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-95"
              style={
                location.pathname === '/settings'
                  ? { backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }
                  : { backgroundColor: 'var(--phr-surface-subtle)', color: 'var(--phr-text-secondary)' }
              }
              title="Settings"
            >
              <Settings size={17} strokeWidth={2.2} />
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold transition-all active:scale-95"
              style={{
                backgroundColor: 'var(--phr-brand)',
                color: 'var(--phr-brand-on)',
                boxShadow: '0 2px 10px var(--phr-brand-glow)',
              }}
              title="Profile"
            >
              {initials}
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 screen-container pt-3 pb-24 lg:pb-10 overflow-x-hidden">
          <motion.div
            key={location.pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.14, ease: 'easeOut' }}
            className="w-full h-full"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile Floating Pill Bottom Navigation */}
      <div className="lg:hidden fixed bottom-3 left-3 right-3 z-50 flex justify-center pointer-events-none pb-[env(safe-area-inset-bottom)]">
        <nav
          className="pointer-events-auto w-full max-w-md phr-glass border rounded-[26px] px-2 py-1.5 grid grid-cols-[1fr_1fr_auto_1fr_1fr] items-center gap-0.5 shadow-[0_14px_34px_rgba(15,23,42,0.16)]"
          style={{ borderColor: 'var(--phr-border-strong)' }}
        >
          {mobileItems.map((item) => {
            if (!item) {
              return (
                <Link
                  key="scan-fab"
                  to="/upload"
                  aria-label="Scan or upload report"
                  className="phr-brand-btn w-12 h-12 -mt-6 mx-1 rounded-full flex items-center justify-center active:scale-95"
                  style={{ borderWidth: 4, borderStyle: 'solid', borderColor: 'var(--phr-canvas)' }}
                >
                  <Plus size={22} strokeWidth={2.6} />
                </Link>
              );
            }
            const active = isRouteActive(location.pathname, item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all"
                style={
                  active
                    ? { backgroundColor: 'var(--phr-brand-soft)', color: 'var(--phr-brand-ink)' }
                    : { color: 'var(--phr-text-muted)' }
                }
              >
                <Icon size={18} strokeWidth={active ? 2.5 : 2} />
                <span className="text-[10px] font-semibold mt-0.5 truncate max-w-full max-[350px]:hidden">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
