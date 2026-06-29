import PropTypes from 'prop-types';

function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {icon && (
        <div className="mb-4 text-foreground-muted" aria-hidden="true">
          {icon}
        </div>
      )}

      {title && (
        <h3 className="text-base font-medium text-foreground mb-1">{title}</h3>
      )}

      {description && (
        <p className="text-sm text-foreground-muted max-w-sm mb-6">
          {description}
        </p>
      )}

      {action && <div>{action}</div>}
    </div>
  );
}

EmptyState.propTypes = {
  icon: PropTypes.node,
  title: PropTypes.string,
  description: PropTypes.string,
  action: PropTypes.node,
};

export default EmptyState;
