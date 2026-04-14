'use client';

import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppTheme } from '@/components/ThemeProvider';

type ThemeToggleProps = {
  collapsed?: boolean;
  className?: string;
};

export default function ThemeToggle({ collapsed, className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useAppTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'flex items-center gap-2 rounded-xl border border-[var(--color-border-subtle)]',
        'bg-[var(--color-control-bg)] px-3 py-2 text-sm font-medium',
        'text-[var(--color-text-secondary)] transition-colors',
        'hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)]',
        collapsed && 'justify-center px-2 py-2',
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-violet-600" />
      )}
      {!collapsed && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
