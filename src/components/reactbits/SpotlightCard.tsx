import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function SpotlightCard({
  children,
  className = '',
  delay = 0
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const [pos, setPos] = React.useState({ x: 0, y: 0, active: false });

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: 'easeOut' }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
      }}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={cn('surface-container relative overflow-hidden transition-shadow hover:shadow-lg hover:shadow-pink-500/10', className)}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${pos.x}px ${pos.y}px, rgba(236, 72, 153, 0.11), transparent 60%)`
        }}
      />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
