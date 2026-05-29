import React from 'react';

export const Card: React.FC<React.PropsWithChildren<{ className?: string }>> = ({
  className,
  children
}) => {
  return <div className={`gi-card ${className || ''}`}>{children}</div>;
};

export const CardHeader: React.FC<React.PropsWithChildren<{ className?: string }>> = ({
  className,
  children
}) => {
  return <div className={`gi-card-header ${className || ''}`}>{children}</div>;
};

export const CardBody: React.FC<React.PropsWithChildren<{ className?: string }>> = ({
  className,
  children
}) => {
  return <div className={`gi-card-body ${className || ''}`}>{children}</div>;
};

