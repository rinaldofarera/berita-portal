import * as React from 'react';
import { cn } from '@/lib/utils';

const TONES: Record<string, string> = {
  default: 'bg-pink-100 text-pink-900 border-pink-200',
  solid: 'bg-pink-700 text-white border-pink-700',
  outline: 'bg-white text-pink-800 border-pink-300',
  role: 'bg-rose-50 text-rose-900 border-rose-200'
};

export function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof TONES }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide',
        TONES[variant] || TONES.default,
        className
      )}
      {...props}
    />
  );
}
