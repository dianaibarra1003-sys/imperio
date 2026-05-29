import React from 'react';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string | null;
};

export const Input: React.FC<InputProps> = ({ label, hint, error, className, id, ...props }) => {
  const inputId = id || props.name || undefined;
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="block text-sm font-semibold text-imperio-azul-oscuro">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        className={`gi-input ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15' : ''} ${className || ''}`}
        {...props}
      />
      {error ? <div className="text-sm text-red-600">{error}</div> : null}
      {!error && hint ? <div className="text-xs text-black/60">{hint}</div> : null}
    </div>
  );
};

