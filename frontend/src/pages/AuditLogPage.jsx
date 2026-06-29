import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import Layout from '../components/layout/Layout';
import { Card, DataTable, StatusBadge, Pagination, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/ToastProvider';
import { getAuditLogs } from '../api/endpoints';

const ACTION_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'LOGIN_SUCCESS', label: 'LOGIN_SUCCESS' },
  { value: 'LOGIN_FAILURE', label: 'LOGIN_FAILURE' },
  { value: 'USER_CREATED', label: 'USER_CREATED' },
  { value: 'USER_UPDATED', label: 'USER_UPDATED' },
  { value: 'USER_DELETED', label: 'USER_DELETED' },
  { value: 'PROFILE_UPDATED', label: 'PROFILE_UPDATED' },
  { value: 'PASSWORD_CHANGED', label: 'PASSWORD_CHANGED' },
];

const FAILURE_ACTIONS = new Set(['LOGIN_FAILURE']);

/**
 * Format an ISO timestamp to a readable date/time string.
 * @param {string} iso
 * @returns {string}
 */
function formatTimestamp(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

/**
 * Truncate a string to a max length with ellipsis.
 * @param {string} text
 * @param {number} max
 * @returns {string}
 */
function truncateText(text, max = 60) {
  if (!text) return '—';
  const str = typeof text === 'object' ? JSON.stringify(text) : String(text);
  if (str.length <= max) return str;
  return str.slice(0, max) + '…';
}

/**
 * DetailsCell — shows truncated text with expand/collapse toggle.
 */
function DetailsCell({ value }) {
  const [expanded, setExpanded] = useState(false);
  const str = !value
    ? '—'
    : typeof value === 'object'
      ? JSON.stringify(value, null, 2)
      : String(value);

  if (str.length <= 60) {
    return <span className="text-sm text-foreground">{str}</span>;
  }

  return (
    <div className="max-w-xs">
      <span className="text-sm text-foreground whitespace-pre-wrap break-words">
        {expanded ? str : truncateText(str)}
      </span>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="ml-1 text-xs text-primary-600 hover:text-primary-700 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded"
      >
        {expanded ? 'Show less' : 'Show more'}
      </button>
    </div>
  );
}

DetailsCell.propTypes = {
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
};

const DEFAULT_PAGE_SIZE = 10;

function AuditLogPage() {
  const { addToast } = useToast();

  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(true);

  // Filters
  const [actionFilter, setActionFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        page_size: pageSize,
      };
      if (actionFilter) params.action = actionFilter;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const data = await getAuditLogs(params);
      setLogs(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      addToast('error', err?.response?.data?.detail || 'Failed to load audit logs');
      setLogs([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, actionFilter, startDate, endDate, addToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Reset to page 1 when filters change
  const handleActionChange = (e) => {
    setActionFilter(e.target.value);
    setPage(1);
  };

  const handleStartDateChange = (e) => {
    setStartDate(e.target.value);
    setPage(1);
  };

  const handleEndDateChange = (e) => {
    setEndDate(e.target.value);
    setPage(1);
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const columns = [
    {
      key: 'user_id',
      label: 'User',
    },
    {
      key: 'action',
      label: 'Action',
    },
    {
      key: 'status',
      label: 'Status',
    },
    {
      key: 'timestamp',
      label: 'Timestamp',
    },
    {
      key: 'details',
      label: 'Details',
    },
  ];

  // Build table data with custom rendering
  const tableData = logs.map((log) => ({
    id: log.id || log._id || `${log.user_id}-${log.timestamp}`,
    user_id: log.username || log.user_id || '—',
    action: log.action || '—',
    status: (
      <StatusBadge
        status={FAILURE_ACTIONS.has(log.action) ? 'error' : 'success'}
      >
        {FAILURE_ACTIONS.has(log.action) ? 'Failure' : 'Success'}
      </StatusBadge>
    ),
    timestamp: formatTimestamp(log.timestamp || log.created_at),
    details: <DetailsCell value={log.details} />,
  }));

  const inputClasses =
    'w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted/60 focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring transition-colors duration-150 ease-out';

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-foreground">Audit Logs</h1>

        {/* Filters */}
        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Action filter */}
            <div className="space-y-1.5">
              <label
                htmlFor="audit-action-filter"
                className="block text-sm font-medium text-foreground"
              >
                Action Type
              </label>
              <select
                id="audit-action-filter"
                value={actionFilter}
                onChange={handleActionChange}
                className={inputClasses}
              >
                {ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Start date */}
            <div className="space-y-1.5">
              <label
                htmlFor="audit-start-date"
                className="block text-sm font-medium text-foreground"
              >
                Start Date
              </label>
              <input
                id="audit-start-date"
                type="date"
                value={startDate}
                onChange={handleStartDateChange}
                className={inputClasses}
              />
            </div>

            {/* End date */}
            <div className="space-y-1.5">
              <label
                htmlFor="audit-end-date"
                className="block text-sm font-medium text-foreground"
              >
                End Date
              </label>
              <input
                id="audit-end-date"
                type="date"
                value={endDate}
                onChange={handleEndDateChange}
                className={inputClasses}
              />
            </div>
          </div>
        </Card>

        {/* Data Table */}
        <Card>
          <DataTable
            columns={columns}
            data={tableData}
            loading={loading}
            emptyMessage="No audit logs found"
            emptyIcon={
              <svg
                className="w-12 h-12"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.231 13.481L15 17.25m-4.5-15H5.625c-.621 0-1.125.504-1.125 1.125v16.5c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9zm3.75 11.625a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
                />
              </svg>
            }
          />
        </Card>

        {/* Pagination */}
        {!loading && total > 0 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={total}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>
    </Layout>
  );
}

export default AuditLogPage;
