import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { LoaderCircle, type LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading = false, disabled, children, type = 'button', ...props }, ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn('button', `button-${variant}`, `button-${size}`, className)} {...props}>
      {loading && <LoaderCircle size={16} className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
});

interface IconButtonProps extends Omit<ButtonProps, 'children'> {
  icon: LucideIcon;
  label: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, label, className, variant = 'ghost', ...props }, ref,
) {
  return <Button ref={ref} aria-label={label} variant={variant} className={cn('icon-button', className)} {...props}>
    <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
  </Button>;
});