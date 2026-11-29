import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
}

const Button: React.FC<ButtonProps> = ({ children, onClick, className, disabled, type }) => {
  return <button type={type} className={`btn select-none ${className ?? ''}`} onClick={onClick} disabled={disabled}>{children}</button>;
};

export default Button;
