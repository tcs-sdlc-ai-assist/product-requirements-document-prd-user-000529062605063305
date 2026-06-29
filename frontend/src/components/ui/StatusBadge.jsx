import PropTypes from 'prop-types';

const statusMap = {
  active: 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300',
  inactive: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  success: 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300',
  error: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  info: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
};

function StatusBadge({ status = 'info', children }) {
  return (
    <span
      role="status"
      className={[
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        statusMap[status] || statusMap.info,
      ].join(' ')}
    >
      {children}
    </span>
  );
}

StatusBadge.propTypes = {
  status: PropTypes.oneOf([
    'active',
    'inactive',
    'success',
    'error',
    'warning',
    'info',
  ]),
  children: PropTypes.node.isRequired,
};

export default StatusBadge;
