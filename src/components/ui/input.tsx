import * as React from 'react';
import { cn } from '@/lib/utils';

const fieldClass =
  'w-full rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm text-pink-950 placeholder:text-pink-400 focus:border-pink-600 focus:outline-none focus:ring-2 focus:ring-pink-500/20 disabled:opacity-50';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(fieldClass, className)} {...props} />
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(fieldClass, 'min-h-[110px] resize-y', className)} {...props} />
  )
);
Textarea.displayName = 'Textarea';
