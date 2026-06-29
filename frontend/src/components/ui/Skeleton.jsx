import PropTypes from 'prop-types';

const variantClasses = {
  rectangular: 'rounded-md',
  circular: 'rounded-full',
};

/**
 * Skeleton placeholder with pulse animation.
 * Neutral background, rectangular or circular variant.
 */
function Skeleton({ variant = 'rectangular', width, height, className = '' }) {
  const style = {};
  if (width) {
    style.width = typeof width === 'number' ? `${width}px` : width;
  }
  if (height) {
    style.height = typeof height === 'number' ? `${height}px` : height;
  }

  return (
    <div
      className={`animate-pulse bg-surface-raised ${variantClasses[variant] || variantClasses.rectangular} ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}

Skeleton.propTypes = {
  variant: PropTypes.oneOf(['rectangular', 'circular']),
  width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  height: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  className: PropTypes.string,
};

export default Skeleton;
