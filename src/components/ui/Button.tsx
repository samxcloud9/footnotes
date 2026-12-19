import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'quiet' | 'danger' | 'onDark';
  size?: 'sm' | 'md' | 'lg';
  /** Shows the circled arrow used on primary calls to action. */
  arrow?: boolean;
  icon?: ReactNode;
  loading?: boolean;
}

const base = 'group inline-flex items-center justify-center gap-3 font-display font-semibold rounded-slip transition-[background,color,box-shadow,transform] duration-quick ease-fn disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-px select-none';
const variants = {
  primary: 'bg-ember text-ink hover:bg-ember-light shadow-[inset_0_-2px_0_rgba(27,26,34,.18)]',
  ghost: 'bg-transparent text-current border-b-[1.5px] border-current rounded-none px-1 hover:text-ember-deep',
  quiet: 'bg-ink/[.06] text-ink hover:bg-ink/[.1]',
  danger: 'bg-transparent text-[#9F2E12] border border-[#9F2E12]/50 hover:bg-[#9F2E12] hover:text-cream',
  onDark: 'bg-cream text-ink hover:bg-white',
};
const sizes = { sm: 'text-sm px-3.5 py-2 min-h-[36px]', md: 'text-base px-5 py-3 min-h-[44px]', lg: 'text-lg px-7 py-4 min-h-[56px]' };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', arrow, icon, loading, children, className = '', disabled, ...rest }, ref,
) {
  return (
    <button ref={ref} className={`${base} ${variants[variant]} ${variant === 'ghost' ? 'py-2 min-h-[44px]' : sizes[size]} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {icon}
      <span>{children}</span>
      {arrow && (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-current transition-transform duration-quick ease-fn group-hover:translate-x-1">
          <ArrowRight size={15} aria-hidden />
        </span>
      )}
    </button>
  );
});
