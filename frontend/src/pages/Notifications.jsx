import React, { useState, useEffect } from 'react';
import { useSettings } from '../context/SettingsContext';
import { notificationService } from '../services/notification.service';
import { Card } from '../components/ui/Card';
import { 
  Bell, 
  CheckCircle2, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  Plane, 
  CreditCard, 
  CalendarX, 
  AlertCircle, 
  RotateCcw, 
  Sparkles, 
  Check, 
  ExternalLink,
  Clock,
  Inbox
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Notifications() {
  const { t } = useSettings();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchNotifications();
  }, [unreadOnly]);

  const fetchNotifications = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [res, unreadRes] = await Promise.all([
        notificationService.getUserNotifications({ unreadOnly, page: 1, pageSize: 50 }),
        notificationService.getUnreadCount(),
      ]);

      const items = res.data?.data?.notifications || [];
      setNotifications(items);
      setTotalCount(res.data?.data?.total || items.length);
      setUnreadCount(unreadRes.data?.data?.unreadCount || 0);
    } catch (err) {
      console.error('[Notifications] Fetch failed:', err);
      setError('Unable to load notifications. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleMarkAsRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await notificationService.markAsRead(id);
      if (unreadOnly) {
        setNotifications(prev => prev.filter(n => n.id !== id));
      } else {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
      setUnreadCount(count => Math.max(0, count - 1));
    } catch (err) {
      console.error('[Notifications] Mark as read failed:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      if (unreadOnly) {
        setNotifications([]);
      } else {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      }
      setUnreadCount(0);
    } catch (err) {
      console.error('[Notifications] Mark all as read failed:', err);
    }
  };

  const getNotificationIcon = (type, category) => {
    switch (type) {
      case 'BOOKING_CREATED':
        return {
          icon: Plane,
          bg: 'bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/60 dark:border-brand-800/40',
        };
      case 'BOOKING_CANCELLED':
        return {
          icon: CalendarX,
          bg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40',
        };
      case 'PAYMENT_COMPLETED':
        return {
          icon: CreditCard,
          bg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40',
        };
      case 'PAYMENT_FAILED':
        return {
          icon: AlertCircle,
          bg: 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200/60 dark:border-red-800/40',
        };
      case 'REFUND_COMPLETED':
        return {
          icon: RotateCcw,
          bg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200/60 dark:border-sky-800/40',
        };
      case 'TRIP_SAVED':
      case 'TRIP_UPDATED':
        return {
          icon: Sparkles,
          bg: 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200/60 dark:border-purple-800/40',
        };
      default:
        return {
          icon: Bell,
          bg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
        };
    }
  };

  const formatTimestamp = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-primary tracking-tight">
              {t('nav.notifications') || 'Notifications'}
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-600 text-white shadow-xs animate-pulse">
                {unreadCount} new
              </span>
            )}
          </div>
          <p className="text-sm text-secondary mt-1">
            Stay updated on your flights, hotel reservations, and transaction receipts.
          </p>
        </div>

        {/* Global Header Actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button 
            onClick={() => fetchNotifications(true)} 
            disabled={refreshing || loading}
            className="p-2 rounded-xl border border-theme-border bg-surface text-secondary hover:text-primary hover:bg-elevated transition-all disabled:opacity-50"
            title="Refresh notifications"
            aria-label="Refresh notifications"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-brand-600' : ''}`} />
          </button>

          {unreadCount > 0 && (
            <button 
              onClick={handleMarkAllAsRead} 
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/60 hover:bg-brand-100 transition-colors shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-theme-border pb-3">
        <button
          onClick={() => setUnreadOnly(false)}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
            !unreadOnly 
              ? 'bg-brand-600 text-white shadow-xs' 
              : 'text-secondary hover:bg-elevated hover:text-primary'
          }`}
        >
          <span>All Notifications</span>
          {!unreadOnly && totalCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-md bg-white/20 text-white text-[11px]">
              {totalCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setUnreadOnly(true)}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
            unreadOnly 
              ? 'bg-brand-600 text-white shadow-xs' 
              : 'text-secondary hover:bg-elevated hover:text-primary'
          }`}
        >
          <span>Unread</span>
          {unreadCount > 0 && (
            <span className={`px-1.5 py-0.2 rounded-md text-[11px] font-bold ${
              unreadOnly 
                ? 'bg-white/20 text-white' 
                : 'bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
            }`}>
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl flex items-center justify-between text-sm text-red-700 dark:text-red-300 font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button 
            onClick={() => fetchNotifications(true)}
            className="text-xs font-bold underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-secondary">
          <RefreshCw className="h-6 w-6 animate-spin text-brand-600" />
          <span className="text-sm font-medium">Loading your alerts...</span>
        </div>
      ) : notifications.length === 0 ? (
        /* Empty State */
        <div className="py-16 px-4 bg-surface rounded-2xl border border-dashed border-theme-border text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto shadow-xs">
            {unreadOnly ? <EyeOff className="w-6 h-6" /> : <Inbox className="w-6 h-6" />}
          </div>
          <h3 className="font-extrabold text-primary text-base sm:text-lg">
            {unreadOnly ? 'No unread notifications' : 'You are all caught up!'}
          </h3>
          <p className="text-xs sm:text-sm text-secondary max-w-sm mx-auto">
            {unreadOnly 
              ? 'Great job! You have reviewed all your pending alerts.' 
              : 'When you book flights, hotels, or modify itineraries, updates will appear here.'}
          </p>
          {unreadOnly && (
            <button
              onClick={() => setUnreadOnly(false)}
              className="mt-2 text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline"
            >
              View all notifications &rarr;
            </button>
          )}
        </div>
      ) : (
        /* Notification List */
        <div className="space-y-3">
          {notifications.map((notification) => {
            const { icon: TypeIcon, bg: iconBg } = getNotificationIcon(notification.type, notification.category);
            const isUnread = !notification.isRead;
            const hasAction = Boolean(notification.actionUrl);

            return (
              <div
                key={notification.id}
                className={`relative rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 gap-4 ${
                  isUnread
                    ? 'bg-surface border-l-4 border-l-brand-600 border-theme-border shadow-xs hover:shadow-md'
                    : 'bg-surface/60 hover:bg-surface border-theme-border/70 opacity-90'
                }`}
              >
                {/* Left side: Icon + Content */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  {/* Category / Type Icon */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                    <TypeIcon className="w-5 h-5" />
                  </div>

                  {/* Notification Details */}
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className={`text-sm tracking-tight ${
                        isUnread ? 'font-bold text-primary' : 'font-semibold text-secondary'
                      }`}>
                        {notification.title}
                      </h4>

                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-brand-600 inline-block animate-pulse shrink-0" />
                      )}

                      <span className="text-[11px] text-muted font-medium flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatTimestamp(notification.createdAt)}
                      </span>
                    </div>

                    <p className={`text-xs sm:text-sm leading-relaxed ${
                      isUnread ? 'text-secondary font-medium' : 'text-muted'
                    }`}>
                      {notification.message}
                    </p>

                    {/* Action link if present */}
                    {hasAction && (
                      <div className="pt-1.5">
                        <Link
                          to={notification.actionUrl}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline transition-colors"
                        >
                          <span>View Details</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right side: Mark as read button */}
                {isUnread && (
                  <div className="self-end sm:self-center shrink-0">
                    <button
                      onClick={(e) => handleMarkAsRead(notification.id, e)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400 bg-page border border-theme-border hover:border-brand-300 transition-all shadow-2xs"
                      title="Mark as read"
                    >
                      <Check className="w-3.5 h-3.5 text-brand-600" />
                      <span>Mark read</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
