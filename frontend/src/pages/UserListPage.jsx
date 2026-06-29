import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import {
  Button,
  SearchBar,
  FormField,
  StatusBadge,
  ConfirmDialog,
  EmptyState,
  Pagination,
} from '../components/ui';
import { useToast } from '../components/ui/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { getUsers, deleteUser } from '../api/endpoints';

/* ── Constants ── */
const EDUCATION_OPTIONS = [
  { value: '', label: 'All Education' },
  { value: 'Bachelors', label: 'Bachelors' },
  { value: 'Masters', label: 'Masters' },
  { value: 'PhD', label: 'PhD' },
  { value: 'Other', label: 'Other' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const COUNTRY_OPTIONS = [
  { value: '', label: 'All Countries' },
  { value: 'United States', label: 'United States' },
  { value: 'United Kingdom', label: 'United Kingdom' },
  { value: 'Canada', label: 'Canada' },
  { value: 'Australia', label: 'Australia' },
  { value: 'Germany', label: 'Germany' },
  { value: 'France', label: 'France' },
  { value: 'India', label: 'India' },
  { value: 'Japan', label: 'Japan' },
  { value: 'Brazil', label: 'Brazil' },
  { value: 'Other', label: 'Other' },
];

const COLUMNS = [
  { key: 'username', label: 'Username', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'country', label: 'Country', sortable: true },
  { key: 'education', label: 'Education', sortable: true },
  { key: 'is_active', label: 'Status', sortable: false },
];

const DEFAULT_PAGE_SIZE = 10;

/* ── Skeleton row for loading state ── */
function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 7 }, (_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 w-3/4 rounded bg-surface-raised animate-pulse" />
        </td>
      ))}
    </tr>
  );
}

/* ── Sort indicator icon ── */
function SortIcon({ direction }) {
  if (!direction) {
    return (
      <svg
        className="inline-block ml-1 w-3.5 h-3.5 text-foreground-muted/40"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 9l4-4 4 4" />
        <path d="M8 15l4 4 4-4" />
      </svg>
    );
  }

  return (
    <svg
      className="inline-block ml-1 w-3.5 h-3.5 text-foreground"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === 'asc' ? (
        <path d="M8 15l4-4 4 4" />
      ) : (
        <path d="M8 9l4 4 4-4" />
      )}
    </svg>
  );
}

/* ── UserListPage ── */
function UserListPage() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { addToast } = useToast();

  /* ── Filter / sort / pagination state ── */
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('username');
  const [sortOrder, setSortOrder] = useState('asc');
  const [country, setCountry] = useState('');
  const [education, setEducation] = useState('');
  const [isActive, setIsActive] = useState('');

  /* ── Data state ── */
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /* ── Delete confirmation state ── */
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  /* Track whether any filter is active (for empty-state messaging) */
  const hasActiveFilters = search || country || education || isActive;

  /* ── Fetch users ── */
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        sort_order: sortOrder,
      };
      if (search) params.search = search;
      if (country) params.country = country;
      if (education) params.education = education;
      if (isActive !== '') params.is_active = isActive === 'true';

      const data = await getUsers(params);
      setUsers(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch (err) {
      setError(err?.message || 'Failed to load users');
      addToast('error', err?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, sortBy, sortOrder, country, education, isActive, addToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  /* ── Sort handler ── */
  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortOrder('asc');
    }
    setPage(1);
  };

  /* ── Filter handlers ── */
  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleCountryChange = (e) => {
    setCountry(e.target.value);
    setPage(1);
  };

  const handleEducationChange = (e) => {
    setEducation(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e) => {
    setIsActive(e.target.value);
    setPage(1);
  };

  /* ── Pagination handlers ── */
  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setPage(1);
  };

  /* ── Delete flow ── */
  const openDeleteConfirm = (user) => {
    setDeleteTarget(user);
    setConfirmOpen(true);
  };

  const closeDeleteConfirm = () => {
    setConfirmOpen(false);
    setDeleteTarget(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget.id);
      addToast('success', `User "${deleteTarget.username}" has been deactivated.`);
      closeDeleteConfirm();
      fetchUsers();
    } catch (err) {
      addToast('error', err?.message || 'Failed to deactivate user');
    } finally {
      setDeleting(false);
    }
  };

  /* ── Derived values ── */
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const adminAccess = isAdmin();

  /* ── Aria-sort helper ── */
  const getAriaSortValue = (col) => {
    if (!col.sortable || sortBy !== col.key) return undefined;
    return sortOrder === 'asc' ? 'ascending' : 'descending';
  };

  /* ── Render cell content ── */
  const renderCell = (row, col) => {
    if (col.key === 'is_active') {
      return (
        <StatusBadge status={row.is_active ? 'active' : 'error'}>
          {row.is_active ? 'Active' : 'Inactive'}
        </StatusBadge>
      );
    }
    return row[col.key] != null ? String(row[col.key]) : '—';
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* ── Page header ── */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-semibold text-foreground">Users</h1>
          {adminAccess && (
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/users/new')}
            >
              <svg
                className="h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add User
            </Button>
          )}
        </div>

        {/* ── Search & Filters ── */}
        <div className="rounded-md border border-border bg-surface p-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SearchBar
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by username…"
              className="sm:col-span-2 lg:col-span-1"
            />
            <FormField
              name="country-filter"
              type="select"
              value={country}
              onChange={handleCountryChange}
              options={COUNTRY_OPTIONS}
              placeholder="All Countries"
            />
            <FormField
              name="education-filter"
              type="select"
              value={education}
              onChange={handleEducationChange}
              options={EDUCATION_OPTIONS}
              placeholder="All Education"
            />
            <FormField
              name="status-filter"
              type="select"
              value={isActive}
              onChange={handleStatusChange}
              options={STATUS_OPTIONS}
              placeholder="All Status"
            />
          </div>
        </div>

        {/* ── Table ── */}
        <div className="rounded-md border border-border bg-surface">
          {loading ? (
            /* Loading skeleton */
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border">
                    {COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        scope="col"
                        className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted"
                      >
                        {col.label}
                      </th>
                    ))}
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted text-right"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 5 }, (_, i) => (
                    <SkeletonRow key={i} />
                  ))}
                </tbody>
              </table>
            </div>
          ) : error ? (
            /* Error state */
            <EmptyState
              title="Failed to load users"
              description={error}
              action={
                <Button variant="secondary" size="sm" onClick={fetchUsers}>
                  Retry
                </Button>
              }
            />
          ) : users.length === 0 ? (
            /* Empty state */
            <EmptyState
              icon={
                <svg
                  className="h-10 w-10"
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
                    d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
                  />
                </svg>
              }
              title={hasActiveFilters ? 'No matching users' : 'No users found'}
              description={
                hasActiveFilters
                  ? 'Try adjusting your search or filters.'
                  : 'Get started by adding your first user.'
              }
              action={
                !hasActiveFilters && adminAccess ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate('/users/new')}
                  >
                    Add User
                  </Button>
                ) : undefined
              }
            />
          ) : (
            /* Data table */
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border">
                    {COLUMNS.map((col) => {
                      const ariaSortVal = getAriaSortValue(col);
                      return (
                        <th
                          key={col.key}
                          scope="col"
                          aria-sort={ariaSortVal}
                          className={[
                            'px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted',
                            col.sortable
                              ? 'cursor-pointer select-none hover:text-foreground transition-colors duration-150'
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          onClick={() => col.sortable && handleSort(col.key)}
                        >
                          <span className="inline-flex items-center">
                            {col.label}
                            {col.sortable && (
                              <SortIcon
                                direction={sortBy === col.key ? sortOrder : undefined}
                              />
                            )}
                          </span>
                        </th>
                      );
                    })}
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted text-right"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, rowIndex) => (
                    <tr
                      key={user.id ?? rowIndex}
                      className="border-b border-border last:border-b-0 hover:bg-surface-raised transition-colors duration-100"
                    >
                      {COLUMNS.map((col) => (
                        <td key={col.key} className="px-4 py-3 text-foreground">
                          {renderCell(user, col)}
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/users/${user.id}/edit`)}
                            aria-label={`Edit ${user.username}`}
                          >
                            <svg
                              className="h-4 w-4"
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
                                d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                              />
                            </svg>
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => openDeleteConfirm(user)}
                            aria-label={`Delete ${user.username}`}
                          >
                            <svg
                              className="h-4 w-4"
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
                                d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                              />
                            </svg>
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Pagination ── */}
        {!loading && !error && users.length > 0 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={total}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>

      {/* ── Delete confirmation dialog ── */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={closeDeleteConfirm}
        onConfirm={handleDeleteConfirm}
        title="Deactivate User"
        message={`Are you sure you want to deactivate this user?${
          deleteTarget ? ` (${deleteTarget.username})` : ''
        }`}
        confirmText={deleting ? 'Deactivating…' : 'Deactivate'}
        cancelText="Cancel"
        variant="danger"
      />
    </Layout>
  );
}

export default UserListPage;
