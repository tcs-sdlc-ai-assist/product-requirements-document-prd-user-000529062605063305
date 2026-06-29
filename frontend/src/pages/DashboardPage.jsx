import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { Card, Button, StatusBadge, EmptyState, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getUsers, getAuditLogs } from '../api/endpoints';

/**
 * Format an ISO timestamp into a human-readable string.
 * @param {string} iso
 * @returns {string}
 */
function formatTimestamp(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ── SVG icons (outline, 1.5px stroke, currentColor) ── */

function UsersIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
      />
    </svg>
  );
}

function ActiveIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function InactiveIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
      />
    </svg>
  );
}

function LogsIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
      />
    </svg>
  );
}

function ActivityIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

/* ── Stat card accent colors (subtle, semantic) ── */

const statCardAccents = {
  total: 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950',
  active: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950',
  inactive: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950',
  logs: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950',
};

/* ── Skeleton loaders ── */

function StatCardSkeleton() {
  return (
    <Card>
      <div className="flex items-center gap-4">
        <Skeleton variant="circular" width={40} height={40} />
        <div className="flex-1 space-y-2">
          <Skeleton height={12} width="40%" />
          <Skeleton height={28} width="30%" />
        </div>
      </div>
    </Card>
  );
}

function ActivityListSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton variant="circular" width={32} height={32} />
          <div className="flex-1 space-y-1.5">
            <Skeleton height={12} width="60%" />
            <Skeleton height={10} width="30%" />
          </div>
          <Skeleton height={20} width={60} />
        </div>
      ))}
    </div>
  );
}

/* ── Stat card component ── */

function StatCard({ icon, label, value, accent }) {
  return (
    <Card>
      <div className="flex items-center gap-4">
        <div
          className={[
            'flex items-center justify-center w-10 h-10 rounded-md',
            accent,
          ].join(' ')}
        >
          {icon}
        </div>
        <div>
          <p className="text-sm text-foreground-muted">{label}</p>
          <p className="text-3xl font-bold text-foreground">{value}</p>
        </div>
      </div>
    </Card>
  );
}

/* ── Map audit-log action to StatusBadge status ── */

function mapActionToStatus(action) {
  if (!action) return 'info';
  const lower = action.toLowerCase();
  if (lower.includes('create') || lower.includes('add')) return 'success';
  if (lower.includes('delete') || lower.includes('remove')) return 'error';
  if (lower.includes('update') || lower.includes('edit')) return 'warning';
  if (lower.includes('login') || lower.includes('auth')) return 'info';
  return 'info';
}

/* ── Main page ── */

function DashboardPage() {
  const { user, isAdmin } = useAuth();

  const [stats, setStats] = useState({
    totalUsers: null,
    activeUsers: null,
    inactiveUsers: null,
    totalLogs: null,
  });
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [totalRes, activeRes, inactiveRes, logsCountRes, recentRes] =
        await Promise.all([
          getUsers({ page_size: 1 }),
          getUsers({ is_active: true, page_size: 1 }),
          getUsers({ is_active: false, page_size: 1 }),
          getAuditLogs({ page_size: 1 }),
          getAuditLogs({ page_size: 5, page: 1 }),
        ]);

      setStats({
        totalUsers: totalRes.total ?? 0,
        activeUsers: activeRes.total ?? 0,
        inactiveUsers: inactiveRes.total ?? 0,
        totalLogs: logsCountRes.total ?? 0,
      });
      setRecentLogs(recentRes.items ?? []);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          'Failed to load dashboard data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <Layout>
      <div className="space-y-8">
        {/* ── Page header ── */}
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Welcome back, {user?.username ?? 'User'}
          </p>
        </div>

        {/* ── Error state ── */}
        {error && (
          <div
            className="flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
            role="alert"
          >
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={fetchData}>
              Retry
            </Button>
          </div>
        )}

        {/* ── KPI stat cards ── */}
        <section aria-label="Key metrics">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              <>
                <StatCardSkeleton />
                <StatCardSkeleton />
                <StatCardSkeleton />
                <StatCardSkeleton />
              </>
            ) : (
              <>
                <StatCard
                  icon={<UsersIcon />}
                  label="Total Users"
                  value={stats.totalUsers}
                  accent={statCardAccents.total}
                />
                <StatCard
                  icon={<ActiveIcon />}
                  label="Active Users"
                  value={stats.activeUsers}
                  accent={statCardAccents.active}
                />
                <StatCard
                  icon={<InactiveIcon />}
                  label="Inactive Users"
                  value={stats.inactiveUsers}
                  accent={statCardAccents.inactive}
                />
                <StatCard
                  icon={<LogsIcon />}
                  label="Total Audit Logs"
                  value={stats.totalLogs}
                  accent={statCardAccents.logs}
                />
              </>
            )}
          </div>
        </section>

        {/* ── Recent Activity + Quick Actions ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <section className="lg:col-span-2" aria-label="Recent activity">
            <Card header="Recent Activity">
              {loading ? (
                <ActivityListSkeleton />
              ) : recentLogs.length === 0 ? (
                <EmptyState
                  icon={<ActivityIcon />}
                  title="No recent activity"
                  description="Audit log entries will appear here once actions are performed."
                />
              ) : (
                <ul className="divide-y divide-border -my-1">
                  {recentLogs.map((log, idx) => (
                    <li
                      key={log.id ?? idx}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-surface-raised text-foreground-muted shrink-0">
                          <ActivityIcon />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {log.action ?? 'Unknown action'}
                          </p>
                          <p className="text-xs text-foreground-muted truncate">
                            {log.user?.username ?? log.user_id ?? '—'} ·{' '}
                            {formatTimestamp(log.timestamp ?? log.created_at)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={mapActionToStatus(log.action)}>
                        {log.status ?? log.action ?? '—'}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          {/* Quick Actions */}
          <section aria-label="Quick actions">
            <Card header="Quick Actions">
              <div className="space-y-3">
                {isAdmin() && (
                  <Link to="/users/new" className="block">
                    <Button variant="primary" className="w-full">
                      Add New User
                    </Button>
                  </Link>
                )}
                <Link to="/profile" className="block">
                  <Button variant="secondary" className="w-full">
                    View Profile
                  </Button>
                </Link>
              </div>
            </Card>
          </section>
        </div>
      </div>
    </Layout>
  );
}

export default DashboardPage;
