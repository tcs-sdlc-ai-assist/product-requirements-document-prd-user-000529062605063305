import PropTypes from 'prop-types';

const sizeMap = {
  sm: 'h-4 w-4',
  md: 'h-8 w-8',
  lg: 'h-12 w-12',
};

/**
 * Centered animated spinner with optional label text below.
 */
function LoadingSpinner({ size = 'md', label }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3" role="status">
      <svg
        className={`animate-spin text-primary-500 ${sizeMap[size] || sizeMap.md}`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      {label && (
        <span className="text-sm text-foreground-muted">{label}</span>
      )}
      <span className="sr-only">{label || 'Loading…'}</span>
    </div>
  );
}

LoadingSpinner.propTypes = {
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  label: PropTypes.string,
};

export default LoadingSpinner;
