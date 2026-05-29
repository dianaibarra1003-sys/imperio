import React from 'react';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string | null;
};

export const Input: React.FC<InputProps> = ({ label, hint, error, className, id, ...props }) => {
  const inputId = id || props.name || undefined;
  return (
    <div className="space-y-2">
      {label ? (
        <label htmlFor={inputId} className="block text-sm font-semibold text-[var(--gi-navy)]">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        className={`gi-input ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15' : ''} ${className || ''}`}
        {...props}
      />
      {error ? <div className="text-xs text-red-600 font-medium">{error}</div> : null}
      {!error && hint ? <div className="text-xs text-[var(--gi-muted)]">{hint}</div> : null}
    </div>
  );
};

