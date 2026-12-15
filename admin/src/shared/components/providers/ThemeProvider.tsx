import { useTheme as useThemeHook } from '@/shared/lib/hooks/useTheme';
import { ThemeContext } from '@/shared/components/providers/themeContext';

interface ThemeProviderProps {
  children: React.ReactNode;
}

/** Read the theme with useThemeContext (themeContext.ts). */
export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const themeValue = useThemeHook();

  return (
    <ThemeContext.Provider value={themeValue}>{children}</ThemeContext.Provider>
  );
};
