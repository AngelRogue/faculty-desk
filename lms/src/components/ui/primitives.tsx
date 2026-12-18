import React from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
        variant === 'primary' &&
          'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)]',
        variant === 'secondary' &&
          'border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]',
        variant === 'ghost' &&
          'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]',
        variant === 'danger' &&
          'bg-[var(--accent-danger)] text-white hover:opacity-90',
        size === 'sm' && 'px-3 py-1.5 text-xs',
        size === 'md' && 'px-4 py-2 text-sm',
        size === 'lg' && 'px-5 py-2.5 text-sm',
        className
      )}
      {...props}
    />
  );
}

type BadgeTone = 'neutral' | 'primary' | 'success' | 'amber' | 'danger';

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        tone === 'neutral' &&
          'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border border-[var(--border-subtle)]',
        tone === 'primary' &&
          'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]',
        tone === 'success' &&
          'bg-[var(--accent-success-soft)] text-[var(--accent-success)]',
        tone === 'amber' &&
          'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]',
        tone === 'danger' &&
          'bg-[var(--accent-danger-soft)] text-[var(--accent-danger)]',
        className
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--ink-secondary)]">{label}</span>
          <span className="font-mono font-semibold text-[var(--ink-primary)]">
            {clamped}%
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Course progress'}
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]"
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${clamped}%`,
            backgroundColor:
              clamped >= 100
                ? 'var(--accent-success)'
                : 'var(--accent-primary)',
          }}
        />
      </div>
    </div>
  );
}
