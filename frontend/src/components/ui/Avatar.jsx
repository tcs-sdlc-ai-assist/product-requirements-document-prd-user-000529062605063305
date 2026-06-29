import PropTypes from 'prop-types';

const sizeMap = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
};

/**
 * Extract initials from a name (first letter of first two words).
 * @param {string} name
 * @returns {string}
 */
function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] || '';
  const second = parts[1]?.[0] || '';
  return (first + second).toUpperCase();
}

/**
 * Avatar component — shows image if src provided, otherwise initials from name.
 * Rounded-full, size-mapped dimensions.
 */
function Avatar({ name = '', src, size = 'md', className = '' }) {
  const sizeClasses = sizeMap[size] || sizeMap.md;

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar'}
        className={`inline-block rounded-full object-cover ${sizeClasses} ${className}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-primary-100 text-primary-700 font-medium dark:bg-primary-900 dark:text-primary-200 ${sizeClasses} ${className}`}
      aria-label={name || 'Avatar'}
      role="img"
    >
      {getInitials(name)}
    </span>
  );
}

Avatar.propTypes = {
  name: PropTypes.string,
  src: PropTypes.string,
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  className: PropTypes.string,
};

export default Avatar;
