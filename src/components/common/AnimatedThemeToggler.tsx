import { memo, useCallback, useRef } from 'react';
import { Moon, Sun } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useTheme } from '@/context/ThemeContext';

type AnimatedThemeTogglerProps = {
  className?: string;
};

export const AnimatedThemeToggler = memo(({ className }: AnimatedThemeTogglerProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { theme, toggleTheme } = useTheme();
  const darkMode = theme === 'dark';

  const onToggle = useCallback(() => {
    if (!buttonRef.current) {
      toggleTheme();
      return;
    }

    const { left, top, width, height } = buttonRef.current.getBoundingClientRect();
    toggleTheme({
      clientX: left + width / 2,
      clientY: top + height / 2,
      duration: 700,
      easing: 'ease-in-out',
    });
  }, [toggleTheme]);

  return (
    <button
      ref={buttonRef}
      onClick={onToggle}
      aria-label="Switch theme"
      aria-pressed={darkMode}
      className={cn(
        'flex items-center justify-center p-2 rounded-full outline-none focus:outline-none active:outline-none focus:ring-0 cursor-pointer',
        className
      )}
      type="button"
    >
      <AnimatePresence mode="wait" initial={false}>
        {darkMode ? (
          <motion.span
            key="sun-icon"
            initial={{ opacity: 0, scale: 0.55, rotate: 25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.33 }}
            className="text-white"
          >
            <Sun className="w-4 h-4" />
          </motion.span>
        ) : (
          <motion.span
            key="moon-icon"
            initial={{ opacity: 0, scale: 0.55, rotate: -25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.33 }}
            className="text-black"
          >
            <Moon className="w-4 h-4" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
});

AnimatedThemeToggler.displayName = 'AnimatedThemeToggler';
