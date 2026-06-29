import PropTypes from 'prop-types';

function Card({ children, className = '', header, footer }) {
  return (
    <div
      className={[
        'border border-border rounded-lg bg-surface',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {header && (
        <div className="px-6 py-4 border-b border-border">
          {typeof header === 'string' ? (
            <h3 className="text-base font-medium text-foreground">{header}</h3>
          ) : (
            header
          )}
        </div>
      )}

      <div className="px-6 py-5">{children}</div>

      {footer && (
        <div className="px-6 py-4 border-t border-border">{footer}</div>
      )}
    </div>
  );
}

Card.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  header: PropTypes.node,
  footer: PropTypes.node,
};

export default Card;
