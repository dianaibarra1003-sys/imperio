import React from 'react';

type Variant = 'primary' | 'secondary' | 'accent';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

const variantClass: Record<Variant, string> = {
  primary: 'gi-btn-primary',
  secondary: 'gi-btn-secondary',
  accent: 'gi-btn-accent'
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  className,
  disabled,
  children,
  ...props
}) => {
  return (
    <button
      disabled={disabled}
      className={`${variantClass[variant]} ${disabled ? 'opacity-60 cursor-not-allowed' : ''} ${className || ''}`}
      {...props}
    >
      {children}
    </button>
  );
};

