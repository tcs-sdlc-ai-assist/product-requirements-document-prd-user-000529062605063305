import PropTypes from 'prop-types';
import EmptyState from './EmptyState';

/* ── Skeleton row placeholder ── */
function SkeletonRow({ colCount }) {
  return (
    <tr>
      {Array.from({ length: colCount }, (_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 w-3/4 rounded bg-surface-raised animate-pulse" />
        </td>
      ))}
    </tr>
  );
}

SkeletonRow.propTypes = {
  colCount: PropTypes.number.isRequired,
};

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

SortIcon.propTypes = {
  direction: PropTypes.oneOf(['asc', 'desc']),
};

/* ── DataTable ── */
function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyMessage = 'No data found',
  emptyIcon,
  onSort,
  sortBy,
  sortOrder,
  renderActions,
}) {
  const getAriaSortValue = (col) => {
    if (!col.sortable || sortBy !== col.key) return undefined;
    return sortOrder === 'asc' ? 'ascending' : 'descending';
  };

  const handleSort = (col) => {
    if (!col.sortable || !onSort) return;
    onSort(col.key);
  };

  const colCount = renderActions ? columns.length + 1 : columns.length;

  /* Loading state */
  if (loading) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-border">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted"
                >
                  {col.label}
                </th>
              ))}
              {renderActions && (
                <th
                  scope="col"
                  className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted text-right"
                >
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }, (_, i) => (
              <SkeletonRow key={i} colCount={colCount} />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  /* Empty state */
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyMessage}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead>
          <tr className="border-b border-border">
            {columns.map((col) => {
              const ariaSortVal = getAriaSortValue(col);
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={ariaSortVal}
                  className={[
                    'px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted',
                    col.sortable ? 'cursor-pointer select-none hover:text-foreground transition-colors duration-150' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => handleSort(col)}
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
            {renderActions && (
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted text-right"
              >
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr
              key={row.id ?? rowIndex}
              className="border-b border-border last:border-b-0 hover:bg-surface-raised transition-colors duration-100"
            >
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 text-foreground">
                  {row[col.key] != null ? String(row[col.key]) : '—'}
                </td>
              ))}
              {renderActions && (
                <td className="px-4 py-3 text-right">
                  {renderActions(row)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

DataTable.propTypes = {
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      sortable: PropTypes.bool,
    }),
  ).isRequired,
  data: PropTypes.arrayOf(PropTypes.object),
  loading: PropTypes.bool,
  emptyMessage: PropTypes.string,
  emptyIcon: PropTypes.node,
  onSort: PropTypes.func,
  sortBy: PropTypes.string,
  sortOrder: PropTypes.oneOf(['asc', 'desc']),
  renderActions: PropTypes.func,
};

export default DataTable;
