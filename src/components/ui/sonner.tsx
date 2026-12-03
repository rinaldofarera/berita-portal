import { Toaster as SonnerToaster } from 'sonner';

export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      richColors
      toastOptions={{
        style: {
          fontFamily: 'var(--font-bookman)',
          borderRadius: '1rem',
          borderColor: 'rgba(244, 114, 182, 0.35)'
        }
      }}
    />
  );
}
