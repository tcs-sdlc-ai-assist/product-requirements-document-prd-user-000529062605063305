import { forwardRef, useId } from 'react';
import PropTypes from 'prop-types';

const FormField = forwardRef(function FormField(
  {
    label,
    name,
    type = 'text',
    value,
    onChange,
    error,
    required = false,
    placeholder,
    options = [],
    disabled = false,
    className = '',
  },
  ref,
) {
  const generatedId = useId();
  const inputId = `field-${name || generatedId}`;
  const errorId = `${inputId}-error`;

  const baseInputClasses = [
    'w-full rounded-md border bg-surface px-3 py-2 text-sm text-foreground',
    'placeholder:text-foreground-muted/60',
    'focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring',
    'transition-colors duration-150 ease-out',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    error ? 'border-error' : 'border-border',
  ].join(' ');

  const sharedProps = {
    id: inputId,
    name,
    value,
    onChange,
    disabled,
    placeholder,
    'aria-required': required || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  const renderInput = () => {
    if (type === 'select') {
      return (
        <select ref={ref} className={baseInputClasses} {...sharedProps}>
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => {
            const optValue = typeof opt === 'string' ? opt : opt.value;
            const optLabel = typeof opt === 'string' ? opt : opt.label;
            return (
              <option key={optValue} value={optValue}>
                {optLabel}
              </option>
            );
          })}
        </select>
      );
    }

    if (type === 'textarea') {
      return (
        <textarea
          ref={ref}
          className={`${baseInputClasses} min-h-[80px] resize-y`}
          rows={3}
          {...sharedProps}
        />
      );
    }

    return (
      <input
        ref={ref}
        type={type}
        className={baseInputClasses}
        {...sharedProps}
      />
    );
  };

  return (
    <div className={['space-y-1.5', className].filter(Boolean).join(' ')}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-foreground"
        >
          {label}
          {required && (
            <span className="text-error ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {renderInput()}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs text-error mt-1"
        >
          {error}
        </p>
      )}
    </div>
  );
});

FormField.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string.isRequired,
  type: PropTypes.oneOf(['text', 'password', 'email', 'select', 'textarea']),
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func,
  error: PropTypes.string,
  required: PropTypes.bool,
  placeholder: PropTypes.string,
  options: PropTypes.arrayOf(
    PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
      }),
    ]),
  ),
  disabled: PropTypes.bool,
  className: PropTypes.string,
};

export default FormField;
